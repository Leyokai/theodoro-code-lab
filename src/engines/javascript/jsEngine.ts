import { getQuickJS, type QuickJSWASMModule } from 'quickjs-emscripten';
import type { Diagnostic } from '../../types/lab';
import {
  DEFAULT_ENGINE_LIMITS,
  type EngineCallbacks,
  type EngineExecutionResult,
  type EngineLimits,
} from '../types';

let cachedQuickJS: Promise<QuickJSWASMModule> | null = null;

function loadQuickJS(): Promise<QuickJSWASMModule> {
  if (!cachedQuickJS) {
    cachedQuickJS = getQuickJS();
  }
  return cachedQuickJS;
}

class NeedsInputSignal extends Error {
  prompt: string;
  constructor(prompt: string) {
    super('NEEDS_INPUT');
    this.prompt = prompt;
  }
}

function parseJsErrorLine(errText: string): number {
  const m = errText.match(/main\.js:(\d+)/) ?? errText.match(/:(\d+):(\d+)/) ?? errText.match(/line\s+(\d+)/i);
  return m ? Math.max(1, Number(m[1])) : 1;
}

export async function runJavaScriptCode(
  code: string,
  stdinLines: string[],
  callbacks: EngineCallbacks,
  limits: Partial<EngineLimits> = {},
  syncReadStdin?: (prompt: string) => string | null
): Promise<EngineExecutionResult> {
  const merged = { ...DEFAULT_ENGINE_LIMITS, ...limits };
  const startedAt = Date.now();
  let stdout = '';
  let stderr = '';
  let outBytes = 0;
  let outLines = 0;
  let truncated = false;
  let stdinIndex = 0;
  let pausedMs = 0;
  let pendingInputPrompt: string | null = null;

  const appendOut = (text: string, isErr = false) => {
    if (truncated) return;
    outBytes += text.length;
    if (text.includes('\n')) outLines += text.split('\n').length - 1;
    if (outBytes > merged.maxOutputBytes || outLines > merged.maxOutputLines) {
      truncated = true;
      const msg = '\n[AVISO] Saida truncada pelo limite de seguranca do console.\n';
      stdout += msg;
      callbacks.onStdout(msg);
      return;
    }
    if (isErr) {
      stderr += text;
      callbacks.onStderr(text);
    } else {
      stdout += text;
      callbacks.onStdout(text);
    }
  };

  const QuickJS = await loadQuickJS();
  const runtime = QuickJS.newRuntime();
  runtime.setMemoryLimit(merged.maxMemoryBytes);
  runtime.setMaxStackSize(512 * 1024);

  let timedOut = false;
  runtime.setInterruptHandler(() => {
    if (pendingInputPrompt !== null) return true;
    if (Date.now() - startedAt - pausedMs > merged.timeoutMs) {
      timedOut = true;
      return true;
    }
    return false;
  });

  const vm = runtime.newContext();
  const diagnostics: Diagnostic[] = [];

  try {
    const formatArg = (handle: Parameters<typeof vm.dump>[0]): string => {
      const val = vm.dump(handle);
      if (typeof val === 'string') return val;
      if (val === undefined) return 'undefined';
      if (val === null) return 'null';
      if (typeof val === 'object') {
        try {
          return JSON.stringify(val);
        } catch {
          return String(val);
        }
      }
      return String(val);
    };

    const consoleObj = vm.newObject();
    const logFn = vm.newFunction('log', (...args) => {
      appendOut(args.map(formatArg).join(' ') + '\n', false);
    });
    const warnFn = vm.newFunction('warn', (...args) => {
      appendOut('[WARN] ' + args.map(formatArg).join(' ') + '\n', true);
    });
    const errorFn = vm.newFunction('error', (...args) => {
      appendOut(args.map(formatArg).join(' ') + '\n', true);
    });
    vm.setProp(consoleObj, 'log', logFn);
    vm.setProp(consoleObj, 'info', logFn);
    vm.setProp(consoleObj, 'warn', warnFn);
    vm.setProp(consoleObj, 'error', errorFn);
    vm.setProp(vm.global, 'console', consoleObj);
    vm.setProp(vm.global, 'print', logFn);
    logFn.dispose();
    warnFn.dispose();
    errorFn.dispose();
    consoleObj.dispose();

    const inputFn = vm.newFunction('input', (promptHandle) => {
      const prompt = promptHandle ? String(vm.dump(promptHandle) ?? '') : '';
      if (prompt) appendOut(prompt, false);

      if (stdinIndex < stdinLines.length) {
        const line = stdinLines[stdinIndex++];
        return vm.newString(line);
      }
      if (syncReadStdin) {
        const pauseStart = Date.now();
        const line = syncReadStdin(prompt);
        pausedMs += Date.now() - pauseStart;
        if (line !== null) {
          return vm.newString(line);
        }
      }
      pendingInputPrompt = prompt || 'Digite a entrada solicitada:';
      throw new NeedsInputSignal(pendingInputPrompt);
    });
    vm.setProp(vm.global, 'input', inputFn);
    vm.setProp(vm.global, 'readline', inputFn);
    vm.setProp(vm.global, 'prompt', inputFn);
    inputFn.dispose();

    const result = vm.evalCode(code, 'main.js');
    if (pendingInputPrompt !== null) {
      if ('error' in result && result.error) result.error.dispose();
      if ('value' in result && result.value) result.value.dispose();
      return {
        status: 'ok',
        exitCode: 0,
        durationMs: Date.now() - startedAt - pausedMs,
        engineLabel: 'QuickJS WASM Sandbox (Local Offline)',
        stdout,
        stderr,
        diagnostics,
        needsMoreInput: { prompt: pendingInputPrompt },
      };
    }

    if (result.error) {
      const errObj = vm.dump(result.error);
      result.error.dispose();
      const errText =
        typeof errObj === 'object' && errObj !== null
          ? `${errObj.name || 'Error'}: ${errObj.message || JSON.stringify(errObj)}`
          : String(errObj);

      if (timedOut || errText.includes('interrupted')) {
        const msg = `Execucao JavaScript interrompida: tempo limite excedido (${merged.timeoutMs} ms).\n`;
        appendOut(msg, true);
        diagnostics.push({ line: 1, column: 1, message: msg.trim(), severity: 'error' });
        return {
          status: 'timeout',
          exitCode: 124,
          durationMs: Date.now() - startedAt - pausedMs,
          engineLabel: 'QuickJS WASM Sandbox (Local Offline)',
          stdout,
          stderr,
          diagnostics,
        };
      }

      const line = parseJsErrorLine(
        typeof errObj === 'object' && errObj !== null && 'stack' in errObj
          ? String(errObj.stack)
          : errText
      );
      appendOut(`${errText}\n`, true);
      diagnostics.push({ line, column: 1, message: errText, severity: 'error' });
      return {
        status: 'error',
        exitCode: 1,
        durationMs: Date.now() - startedAt - pausedMs,
        engineLabel: 'QuickJS WASM Sandbox (Local Offline)',
        stdout,
        stderr,
        diagnostics,
      };
    }

    result.value.dispose();
    return {
      status: 'ok',
      exitCode: 0,
      durationMs: Date.now() - startedAt - pausedMs,
      engineLabel: 'QuickJS WASM Sandbox (Local Offline)',
      stdout,
      stderr,
      diagnostics,
    };
  } finally {
    vm.dispose();
    runtime.dispose();
  }
}

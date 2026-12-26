import type { Diagnostic } from '../../types/lab';
import {
  DEFAULT_ENGINE_LIMITS,
  type EngineCallbacks,
  type EngineExecutionResult,
  type EngineLimits,
} from '../types';

interface MicroPythonInstance {
  runPython: (code: string) => unknown;
  runPythonAsync: (code: string) => Promise<unknown>;
  registerJsModule: (name: string, mod: Record<string, unknown>) => void;
}

type LoadMicroPythonFn = (options?: {
  url?: string;
  stdout?: (line: string) => void;
  stderr?: (line: string) => void;
  linebuffer?: boolean;
}) => Promise<MicroPythonInstance>;

let loaderPromise: Promise<LoadMicroPythonFn> | null = null;

async function getMicroPythonLoader(baseUrl?: string): Promise<LoadMicroPythonFn> {
  if (!loaderPromise) {
    loaderPromise = (async () => {
      const isNode =
        typeof process !== 'undefined' &&
        Boolean(process.versions?.node) &&
        typeof window === 'undefined';
      if (isNode) {
        const modPath = new URL('../../../public/runtimes/micropython/micropython.mjs', import.meta.url).href;
        const mod = (await import(/* @vite-ignore */ modPath)) as { loadMicroPython: LoadMicroPythonFn };
        return mod.loadMicroPython;
      }
      const root = baseUrl ?? new URL('./', globalThis.location.href).href;
      const runtimeUrl = new URL('runtimes/micropython/micropython.mjs', root).href;
      const mod = (await import(/* @vite-ignore */ runtimeUrl)) as { loadMicroPython: LoadMicroPythonFn };
      return mod.loadMicroPython;
    })();
  }
  return loaderPromise;
}

function getWasmUrl(baseUrl?: string): string | undefined {
  const isNode =
    typeof process !== 'undefined' &&
    Boolean(process.versions?.node) &&
    typeof window === 'undefined';
  if (isNode) return undefined;
  const root = baseUrl ?? new URL('./', globalThis.location.href).href;
  return new URL('runtimes/micropython/micropython.wasm', root).href;
}

function parsePythonLine(trace: string): number {
  const matches = [...trace.matchAll(/line\s+(\d+)/gi)];
  if (matches.length === 0) return 1;
  return Math.max(1, Number(matches[matches.length - 1][1]));
}

export async function runPythonCode(
  code: string,
  stdinLines: string[],
  callbacks: EngineCallbacks,
  limits: Partial<EngineLimits> = {},
  syncReadStdin?: (prompt: string) => string | null,
  baseUrl?: string
): Promise<EngineExecutionResult> {
  const merged = { ...DEFAULT_ENGINE_LIMITS, ...limits };
  const startedAt = Date.now();
  let stdout = '';
  let stderr = '';
  let outBytes = 0;
  let outLines = 0;
  let truncated = false;
  let stdinIdx = 0;
  let pausedMs = 0;
  let pendingPrompt: string | null = null;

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

  const loadMicroPython = await getMicroPythonLoader(baseUrl);
  const mp = await loadMicroPython({
    url: getWasmUrl(baseUrl),
    linebuffer: true,
    stdout: (line: string) => appendOut(`${line}\n`, false),
    stderr: (line: string) => appendOut(`${line}\n`, true),
  });

  mp.registerJsModule('_tclab_io', {
    read_input(prompt: string): string {
      const p = String(prompt ?? '');
      if (p) appendOut(p, false);
      if (stdinIdx < stdinLines.length) {
        return stdinLines[stdinIdx++];
      }
      if (syncReadStdin) {
        const pauseStart = Date.now();
        const value = syncReadStdin(p);
        pausedMs += Date.now() - pauseStart;
        if (value !== null) return value;
      }
      pendingPrompt = p || 'Digite a entrada solicitada (Python input):';
      return '__TCLAB_NEED_INPUT__';
    },
    check_timeout(): boolean {
      return Date.now() - startedAt - pausedMs > merged.timeoutMs;
    },
  });

  const bootstrap = `
import builtins, _tclab_io

class _TclabNeedInput(BaseException):
    pass

def _tclab_input(prompt=""):
    val = _tclab_io.read_input(str(prompt))
    if val == "__TCLAB_NEED_INPUT__":
        raise _TclabNeedInput()
    return val

builtins.input = _tclab_input
`;

  const diagnostics: Diagnostic[] = [];

  try {
    mp.runPython(bootstrap);
    await mp.runPythonAsync(code);

    if (pendingPrompt !== null) {
      return {
        status: 'ok',
        exitCode: 0,
        durationMs: Date.now() - startedAt - pausedMs,
        engineLabel: 'MicroPython WASM (Local Offline)',
        stdout,
        stderr,
        diagnostics,
        needsMoreInput: { prompt: pendingPrompt },
      };
    }

    return {
      status: 'ok',
      exitCode: 0,
      durationMs: Date.now() - startedAt - pausedMs,
      engineLabel: 'MicroPython WASM (Local Offline)',
      stdout,
      stderr,
      diagnostics,
    };
  } catch (err) {
    if (pendingPrompt !== null) {
      return {
        status: 'ok',
        exitCode: 0,
        durationMs: Date.now() - startedAt - pausedMs,
        engineLabel: 'MicroPython WASM (Local Offline)',
        stdout,
        stderr,
        diagnostics,
        needsMoreInput: { prompt: pendingPrompt },
      };
    }

    const errMsg = err instanceof Error ? err.message : String(err);
    const fullErr = stderr.trim() ? stderr : `${errMsg}\n`;
    if (!stderr.trim()) {
      appendOut(fullErr, true);
    }
    const line = parsePythonLine(fullErr);
    const cleanLineMsg =
      fullErr
        .trim()
        .split('\n')
        .filter(Boolean)
        .slice(-1)[0] ?? errMsg;
    diagnostics.push({
      line,
      column: 1,
      message: cleanLineMsg,
      severity: 'error',
    });

    return {
      status: 'error',
      exitCode: 1,
      durationMs: Date.now() - startedAt - pausedMs,
      engineLabel: 'MicroPython WASM (Local Offline)',
      stdout,
      stderr,
      diagnostics,
    };
  }
}

import jscppModule from 'JSCPP';
import type { Diagnostic } from '../../types/lab';
import {
  DEFAULT_ENGINE_LIMITS,
  type EngineCallbacks,
  type EngineExecutionResult,
  type EngineLimits,
} from '../types';

interface JsCppRunner {
  run: (
    code: string,
    input: string,
    config?: {
      stdio?: { write?: (s: string) => void };
      maxTimeout?: number;
      unsigned_overflow?: 'error' | 'warn' | 'ignore';
    }
  ) => number;
}

const JSCPP: JsCppRunner =
  (jscppModule as unknown as { default?: JsCppRunner }).default ??
  (jscppModule as unknown as JsCppRunner);

function parseCppLine(msg: string): number {
  const m = msg.match(/line\s+(\d+)/i) ?? msg.match(/:(\d+):/);
  return m ? Math.max(1, Number(m[1])) : 1;
}

function preprocessCode(code: string, language: 'c' | 'cpp'): string {
  // Normalize common C headers to JSCPP-supported equivalents while preserving line numbers
  let normalized = code.replace(/\r\n/g, '\n');
  if (language === 'c') {
    normalized = normalized
      .replace(/#include\s*<stdbool\.h>/g, '// <stdbool.h> built-in')
      .replace(/#include\s*<stdint\.h>/g, '// <stdint.h> built-in');
  }
  // Ensure empty infinite loops yield in JSCPP's generator so maxTimeout always triggers
  normalized = normalized
    .replace(/\bwhile\s*\(([^)]*)\)\s*\{\s*\}/g, 'while ($1) { int __tclab_guard = 0; __tclab_guard++; }')
    .replace(/\bfor\s*\(([^)]*)\)\s*\{\s*\}/g, 'for ($1) { int __tclab_guard = 0; __tclab_guard++; }');
  return normalized;
}

function codeReadsStdin(code: string): boolean {
  return /\b(scanf|cin|getchar|gets)\b/.test(code);
}

export async function runCppOrCCode(
  language: 'c' | 'cpp',
  code: string,
  stdinLines: string[],
  callbacks: EngineCallbacks,
  limits: Partial<EngineLimits> = {},
  syncReadStdin?: (prompt: string) => string | null
): Promise<EngineExecutionResult> {
  const merged = { ...DEFAULT_ENGINE_LIMITS, ...limits };
  const startedAt = Date.now();
  const engineLabel =
    language === 'c' ? 'JSCPP C Engine (Local Offline)' : 'JSCPP C++ Engine (Local Offline)';
  let stdout = '';
  let stderr = '';
  let outBytes = 0;
  let outLines = 0;
  let truncated = false;
  let pausedMs = 0;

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

  let effectiveStdin = stdinLines.join('\n');
  if (effectiveStdin.length > 0 && !effectiveStdin.endsWith('\n')) {
    effectiveStdin += '\n';
  }

  // If program expects stdin and none was supplied yet, prompt interactively via syncReadStdin or UI re-run
  if (stdinLines.length === 0 && codeReadsStdin(code)) {
    const prompt =
      language === 'c'
        ? 'Digite os valores de entrada para scanf (separados por espaco):'
        : 'Digite os valores de entrada para cin (separados por espaco):';
    if (syncReadStdin) {
      const pauseStart = Date.now();
      const val = syncReadStdin(prompt);
      pausedMs += Date.now() - pauseStart;
      if (val !== null) {
        effectiveStdin = `${val}\n`;
      }
    } else {
      return {
        status: 'ok',
        exitCode: 0,
        durationMs: Date.now() - startedAt,
        engineLabel,
        stdout,
        stderr,
        diagnostics: [],
        needsMoreInput: { prompt },
      };
    }
  }

  const diagnostics: Diagnostic[] = [];
  const prepared = preprocessCode(code, language);

  try {
    const exitCode = JSCPP.run(prepared, effectiveStdin, {
      maxTimeout: merged.timeoutMs,
      unsigned_overflow: 'warn',
      stdio: {
        write: (s: string) => {
          appendOut(String(s), false);
        },
      },
    });

    return {
      status: 'ok',
      exitCode: typeof exitCode === 'number' ? exitCode : 0,
      durationMs: Date.now() - startedAt - pausedMs,
      engineLabel,
      stdout,
      stderr,
      diagnostics,
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const isTimeout = /timeout|time limit/i.test(rawMsg);
    const friendly = isTimeout
      ? `Execucao ${language.toUpperCase()} interrompida: tempo limite excedido (${merged.timeoutMs} ms). Possivel loop infinito.\n`
      : `Erro ${language.toUpperCase()}: ${rawMsg}\n`;
    appendOut(friendly, true);
    diagnostics.push({
      line: parseCppLine(rawMsg),
      column: 1,
      message: rawMsg.split('\n')[0] || friendly.trim(),
      severity: 'error',
    });

    return {
      status: isTimeout ? 'timeout' : 'error',
      exitCode: isTimeout ? 124 : 1,
      durationMs: Date.now() - startedAt - pausedMs,
      engineLabel,
      stdout,
      stderr,
      diagnostics,
    };
  }
}

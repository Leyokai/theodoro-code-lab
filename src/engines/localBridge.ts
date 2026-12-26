import type { BridgeCapabilities, Diagnostic, LanguageId } from '../types/lab';
import type { EngineCallbacks, EngineExecutionResult } from './types';

export const DEFAULT_BRIDGE_URL = 'http://127.0.0.1:47821';

export async function probeLocalBridge(url = DEFAULT_BRIDGE_URL): Promise<BridgeCapabilities> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 900);
    const res = await fetch(`${url}/api/health`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { available: false, url, runtimes: {} };
    const data = (await res.json()) as { runtimes?: BridgeCapabilities['runtimes'] };
    return {
      available: true,
      url,
      runtimes: data.runtimes ?? {},
    };
  } catch {
    return { available: false, url, runtimes: {} };
  }
}

export async function runViaLocalBridge(
  language: LanguageId,
  code: string,
  fileName: string,
  stdinLines: string[],
  callbacks: EngineCallbacks,
  url = DEFAULT_BRIDGE_URL
): Promise<EngineExecutionResult> {
  const startedAt = Date.now();
  callbacks.onCompile?.(`[Ponte Local 127.0.0.1] Compilando/executando ${fileName}...\n`);

  try {
    const res = await fetch(`${url}/api/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language,
        code,
        fileName,
        stdin: stdinLines.join('\n') + (stdinLines.length > 0 ? '\n' : ''),
      }),
    });

    const data = (await res.json()) as {
      status: 'ok' | 'error' | 'timeout';
      exitCode: number;
      durationMs: number;
      engineLabel: string;
      stdout: string;
      stderr: string;
      compileOutput?: string;
      diagnostics?: Diagnostic[];
    };

    if (data.compileOutput) callbacks.onCompile?.(data.compileOutput);
    if (data.stdout) callbacks.onStdout(data.stdout);
    if (data.stderr) callbacks.onStderr(data.stderr);

    return {
      status: data.status ?? (data.exitCode === 0 ? 'ok' : 'error'),
      exitCode: data.exitCode ?? 0,
      durationMs: data.durationMs ?? Date.now() - startedAt,
      engineLabel: data.engineLabel ?? `Ponte Local (${language})`,
      stdout: data.stdout ?? '',
      stderr: data.stderr ?? '',
      diagnostics: data.diagnostics ?? [],
    };
  } catch (err) {
    const msg = `Falha ao conectar na Ponte Local (${url}): ${err instanceof Error ? err.message : String(err)}\n`;
    callbacks.onStderr(msg);
    return {
      status: 'error',
      exitCode: 1,
      durationMs: Date.now() - startedAt,
      engineLabel: 'Ponte Local (indisponivel)',
      stdout: '',
      stderr: msg,
      diagnostics: [{ line: 1, column: 1, message: msg.trim(), severity: 'error' }],
    };
  }
}

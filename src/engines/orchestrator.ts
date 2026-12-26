import { runViaLocalBridge } from './localBridge';
import {
  DEFAULT_ENGINE_LIMITS,
  type EngineCallbacks,
  type EngineExecutionResult,
  type ExecutionRequest,
  type WorkerOutMessage,
} from './types';

export interface ActiveRunController {
  promise: Promise<EngineExecutionResult>;
  submitStdin: (value: string) => void;
  stop: () => void;
}

export class ExecutionOrchestrator {
  private worker: Worker | null = null;
  private activeRunId: string | null = null;
  private activeSab: SharedArrayBuffer | null = null;
  private awaitingSyncSab = false;
  private awaitingInteractiveRerun: ((value: string) => void) | null = null;
  private timeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private hardStopHandler: (() => void) | null = null;

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./worker/runner.worker.ts', import.meta.url), {
        type: 'module',
      });
    }
    return this.worker;
  }

  private terminateWorker(): void {
    if (this.timeoutTimer) {
      clearTimeout(this.timeoutTimer);
      this.timeoutTimer = null;
    }
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.activeRunId = null;
    this.activeSab = null;
    this.awaitingSyncSab = false;
    this.awaitingInteractiveRerun = null;
  }

  public execute(
    request: ExecutionRequest,
    callbacks: EngineCallbacks,
    onWaitingStdinChange: (waiting: boolean, prompt: string) => void
  ): ActiveRunController {
    this.stop();

    if (request.runtimeMode === 'local-native-bridge') {
      const promise = runViaLocalBridge(
        request.language,
        request.code,
        request.fileName,
        request.stdinLines,
        callbacks
      );
      return {
        promise,
        submitStdin: () => undefined,
        stop: () => undefined,
      };
    }

    const limits = { ...DEFAULT_ENGINE_LIMITS, ...request.limits };
    const accumulatedStdin = [...request.stdinLines];
    let stoppedByUser = false;

    const runSinglePass = (stdinPass: string[]): Promise<EngineExecutionResult> =>
      new Promise<EngineExecutionResult>((resolve) => {
        const worker = this.ensureWorker();
        const runId = `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        this.activeRunId = runId;

        const canUseSab =
          typeof SharedArrayBuffer !== 'undefined' &&
          typeof crossOriginIsolated !== 'undefined' &&
          crossOriginIsolated;

        const sab = canUseSab ? new SharedArrayBuffer(64 * 1024) : undefined;
        this.activeSab = sab ?? null;

        const armTimeout = () => {
          if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
          this.timeoutTimer = setTimeout(() => {
            if (this.activeRunId !== runId) return;
            const msg = `\n[SEGURANCA] Execucao encerrada a forca (timeout de ${limits.timeoutMs} ms). Possivel loop infinito.\n`;
            callbacks.onStderr(msg);
            onWaitingStdinChange(false, '');
            this.terminateWorker();
            resolve({
              status: 'timeout',
              exitCode: 124,
              durationMs: limits.timeoutMs,
              engineLabel: `Web Worker (${request.language})`,
              stdout: '',
              stderr: msg,
              diagnostics: [{ line: 1, column: 1, message: msg.trim(), severity: 'error' }],
            });
          }, limits.timeoutMs + 800);
        };

        armTimeout();

        this.hardStopHandler = () => {
          stoppedByUser = true;
          if (this.activeRunId === runId) {
            onWaitingStdinChange(false, '');
            this.terminateWorker();
            const msg = '\n[INTERROMPIDO] Execucao cancelada pelo usuario.\n';
            callbacks.onSystem?.(msg);
            resolve({
              status: 'stopped',
              exitCode: 130,
              durationMs: 0,
              engineLabel: `Web Worker (${request.language})`,
              stdout: '',
              stderr: '',
              diagnostics: [],
            });
          }
        };

        worker.onmessage = (ev: MessageEvent<WorkerOutMessage>) => {
          const m = ev.data;
          if (m.runId !== runId) return;
          if (m.type === 'STDOUT') {
            callbacks.onStdout(m.text);
          } else if (m.type === 'STDERR') {
            callbacks.onStderr(m.text);
          } else if (m.type === 'SYSTEM') {
            callbacks.onSystem?.(m.text);
          } else if (m.type === 'COMPILE') {
            callbacks.onCompile?.(m.text);
          } else if (m.type === 'STDIN_REQUEST') {
            // Pause watchdog timeout while waiting for user input
            if (this.timeoutTimer) {
              clearTimeout(this.timeoutTimer);
              this.timeoutTimer = null;
            }
            this.awaitingSyncSab = m.syncViaSab;
            onWaitingStdinChange(true, m.prompt);
          } else if (m.type === 'DONE') {
            if (this.timeoutTimer) {
              clearTimeout(this.timeoutTimer);
              this.timeoutTimer = null;
            }
            onWaitingStdinChange(false, '');
            this.activeRunId = null;
            this.awaitingSyncSab = false;
            resolve(m.result);
          }
        };

        worker.onerror = (err) => {
          if (this.activeRunId !== runId) return;
          const msg = `Erro no Worker isolado: ${err.message}\n`;
          callbacks.onStderr(msg);
          onWaitingStdinChange(false, '');
          this.terminateWorker();
          resolve({
            status: 'error',
            exitCode: 1,
            durationMs: 0,
            engineLabel: `Web Worker (${request.language})`,
            stdout: '',
            stderr: msg,
            diagnostics: [{ line: 1, column: 1, message: msg.trim(), severity: 'error' }],
          });
        };

        worker.postMessage({
          type: 'RUN',
          runId,
          language: request.language,
          code: request.code,
          fileName: request.fileName,
          stdinLines: stdinPass,
          limits,
          baseUrl: typeof window !== 'undefined' ? new URL('./', window.location.href).href : undefined,
          sab,
        });
      });

    const promise = (async (): Promise<EngineExecutionResult> => {
      let lastResult = await runSinglePass(accumulatedStdin);
      let inputRounds = 0;

      // Fallback interactive loop when SharedArrayBuffer is unavailable (e.g. static hosting without COOP/COEP)
      while (!stoppedByUser && lastResult.needsMoreInput && inputRounds < 12) {
        inputRounds++;
        const prompt = lastResult.needsMoreInput.prompt;
        onWaitingStdinChange(true, prompt);
        const userInput = await new Promise<string>((resolve) => {
          this.awaitingInteractiveRerun = resolve;
          this.hardStopHandler = () => {
            stoppedByUser = true;
            this.awaitingInteractiveRerun = null;
            onWaitingStdinChange(false, '');
            resolve('');
          };
        });
        onWaitingStdinChange(false, '');
        if (stoppedByUser) {
          callbacks.onSystem?.('\n[INTERROMPIDO] Execucao cancelada pelo usuario.\n');
          return {
            status: 'stopped',
            exitCode: 130,
            durationMs: lastResult.durationMs,
            engineLabel: lastResult.engineLabel,
            stdout: lastResult.stdout,
            stderr: lastResult.stderr,
            diagnostics: [],
          };
        }
        accumulatedStdin.push(userInput);
        callbacks.onSystem?.('\n--- Continuando execucao com entrada fornecida ---\n');
        lastResult = await runSinglePass(accumulatedStdin);
      }
      return lastResult;
    })();

    return {
      promise,
      submitStdin: (value: string) => {
        if (this.awaitingInteractiveRerun) {
          const fn = this.awaitingInteractiveRerun;
          this.awaitingInteractiveRerun = null;
          fn(value);
          return;
        }
        if (this.awaitingSyncSab && this.activeSab) {
          const ctrl = new Int32Array(this.activeSab, 0, 2);
          const buf = new Uint8Array(this.activeSab, 8);
          const encoded = new TextEncoder().encode(value);
          const len = Math.min(encoded.length, buf.length);
          buf.set(encoded.subarray(0, len), 0);
          Atomics.store(ctrl, 1, len);
          Atomics.store(ctrl, 0, 1);
          Atomics.notify(ctrl, 0, 1);
          this.awaitingSyncSab = false;
          onWaitingStdinChange(false, '');
          return;
        }
        if (this.worker && this.activeRunId) {
          this.worker.postMessage({
            type: 'STDIN_REPLY',
            runId: this.activeRunId,
            value,
          });
          onWaitingStdinChange(false, '');
        }
      },
      stop: () => this.stop(),
    };
  }

  public stop(): void {
    if (this.hardStopHandler) {
      const fn = this.hardStopHandler;
      this.hardStopHandler = null;
      fn();
    } else {
      this.terminateWorker();
    }
  }

  public dispose(): void {
    this.terminateWorker();
  }
}

/// <reference lib="webworker" />

import { runBasicCode } from '../basic/basicEngine';
import { runCppOrCCode } from '../cpp/cppEngine';
import { runJavaCode } from '../java/javaEngine';
import { runJavaScriptCode } from '../javascript/jsEngine';
import { runPythonCode } from '../python/pythonEngine';
import type { EngineCallbacks, WorkerInMessage, WorkerOutMessage } from '../types';

const ctx: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

// Pending async stdin resolvers (used by BASIC and Java VM)
const pendingStdin = new Map<string, (value: string) => void>();

function post(msg: WorkerOutMessage): void {
  ctx.postMessage(msg);
}

function createSabReader(runId: string, sab?: SharedArrayBuffer) {
  if (!sab || typeof Atomics === 'undefined') return undefined;
  const ctrl = new Int32Array(sab, 0, 2); // [0] = state (0 idle, 1 ready), [1] = byteLength
  const dataBytes = new Uint8Array(sab, 8);
  const decoder = new TextDecoder();

  return (prompt: string): string | null => {
    Atomics.store(ctrl, 0, 0);
    post({ type: 'STDIN_REQUEST', runId, prompt, syncViaSab: true });
    // Block worker cleanly until UI writes response and notifies
    const status = Atomics.wait(ctrl, 0, 0, 120_000);
    if (status === 'timed-out') return null;
    const len = Atomics.load(ctrl, 1);
    const copy = new Uint8Array(len);
    copy.set(dataBytes.subarray(0, len));
    return decoder.decode(copy);
  };
}

ctx.onmessage = async (event: MessageEvent<WorkerInMessage>) => {
  const msg = event.data;

  if (msg.type === 'STDIN_REPLY') {
    const resolver = pendingStdin.get(msg.runId);
    if (resolver) {
      pendingStdin.delete(msg.runId);
      resolver(msg.value);
    }
    return;
  }

  if (msg.type === 'RUN') {
    const { runId, language, code, stdinLines, limits, sab, baseUrl } = msg;
    const queue = [...stdinLines];

    const callbacks: EngineCallbacks = {
      onStdout: (text) => post({ type: 'STDOUT', runId, text }),
      onStderr: (text) => post({ type: 'STDERR', runId, text }),
      onSystem: (text) => post({ type: 'SYSTEM', runId, text }),
      onCompile: (text) => post({ type: 'COMPILE', runId, text }),
      onRequestStdin: (prompt = '') => {
        if (queue.length > 0) {
          return Promise.resolve(queue.shift()!);
        }
        return new Promise<string>((resolve) => {
          pendingStdin.set(runId, resolve);
          post({ type: 'STDIN_REQUEST', runId, prompt, syncViaSab: false });
        });
      },
    };

    const syncRead = createSabReader(runId, sab);

    try {
      let result;
      switch (language) {
        case 'basic':
          result = await runBasicCode(code, callbacks, limits);
          break;
        case 'javascript':
          result = await runJavaScriptCode(code, stdinLines, callbacks, limits, syncRead);
          break;
        case 'python':
          result = await runPythonCode(code, stdinLines, callbacks, limits, syncRead, baseUrl);
          break;
        case 'java':
          result = await runJavaCode(code, callbacks, limits);
          break;
        case 'c':
          result = await runCppOrCCode('c', code, stdinLines, callbacks, limits, syncRead);
          break;
        case 'cpp':
          result = await runCppOrCCode('cpp', code, stdinLines, callbacks, limits, syncRead);
          break;
      }
      post({ type: 'DONE', runId, result });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      post({ type: 'STDERR', runId, text: `Erro fatal no Worker: ${errMsg}\n` });
      post({
        type: 'DONE',
        runId,
        result: {
          status: 'error',
          exitCode: 1,
          durationMs: 0,
          engineLabel: `Worker (${language})`,
          stdout: '',
          stderr: errMsg,
          diagnostics: [{ line: 1, column: 1, message: errMsg, severity: 'error' }],
        },
      });
    }
  }
};

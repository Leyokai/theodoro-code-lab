/// <reference lib="webworker" />

import { runBasicCode } from '../basic/basicEngine';
import { runCppOrCCode } from '../cpp/cppEngine';
import { runJavaCode } from '../java/javaEngine';
import { runJavaScriptCode } from '../javascript/jsEngine';
import { runPythonCode } from '../python/pythonEngine';
import {
  createDefaultDeviceLiveState,
  type DeviceAction,
  type DeviceLiveState,
  type EngineCallbacks,
  type WorkerInMessage,
  type WorkerOutMessage,
} from '../types';

const ctx: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

const pendingStdin = new Map<string, (value: string) => void>();
const pendingDeviceActions = new Map<string, (value: unknown) => void>();
const deviceState: DeviceLiveState = createDefaultDeviceLiveState();
let actionSeq = 0;

function post(msg: WorkerOutMessage): void {
  ctx.postMessage(msg);
}

function createSabReader(runId: string, sab?: SharedArrayBuffer) {
  if (!sab || typeof Atomics === 'undefined') return undefined;
  const ctrl = new Int32Array(sab, 0, 2);
  const dataBytes = new Uint8Array(sab, 8);
  const decoder = new TextDecoder();

  return (prompt: string): string | null => {
    Atomics.store(ctrl, 0, 0);
    post({ type: 'STDIN_REQUEST', runId, prompt, syncViaSab: true });
    const status = Atomics.wait(ctrl, 0, 0, 120_000);
    if (status === 'timed-out') return null;
    const len = Atomics.load(ctrl, 1);
    const copy = new Uint8Array(len);
    copy.set(dataBytes.subarray(0, len));
    return decoder.decode(copy);
  };
}

function actionNeedsReply(action: DeviceAction): boolean {
  return (
    action.kind === 'TTS_SPEAK' ||
    action.kind === 'DIALOG_MESSAGE' ||
    action.kind === 'TONE'
  );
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

  if (msg.type === 'DEVICE_ACTION_REPLY') {
    const resolver = pendingDeviceActions.get(msg.actionId);
    if (resolver) {
      pendingDeviceActions.delete(msg.actionId);
      resolver(msg.value);
    }
    return;
  }

  if (msg.type === 'DEVICE_STATE_SYNC') {
    const { patch } = msg;
    if (patch.touch) deviceState.touch = { ...patch.touch };
    if (patch.screen) deviceState.screen = { ...patch.screen };
    if (patch.sensors) {
      deviceState.sensors = {
        ...deviceState.sensors,
        ...patch.sensors,
        accel: patch.sensors.accel ? { ...patch.sensors.accel } : deviceState.sensors.accel,
      };
    }
    if (patch.gps) {
      deviceState.gps = { ...deviceState.gps, ...patch.gps };
    }
    if (patch.pushKey !== undefined) {
      deviceState.keyQueue.push(patch.pushKey);
      if (deviceState.keyQueue.length > 64) deviceState.keyQueue.shift();
    }
    if (patch.pushSms !== undefined) {
      deviceState.smsInbox.push(patch.pushSms);
      if (deviceState.smsInbox.length > 32) deviceState.smsInbox.shift();
    }
    return;
  }

  if (msg.type === 'RUN') {
    const { runId, language, code, stdinLines, limits, sab, baseUrl, basicDialect } = msg;
    const queue = [...stdinLines];
    // Reset volatile queues on new run
    deviceState.keyQueue = [];
    deviceState.smsInbox = [];
    deviceState.touch = { touched: false, x: 0, y: 0 };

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
      onDeviceAction: (action: DeviceAction) => {
        const actionId = `act_${++actionSeq}`;
        const expectsReply = actionNeedsReply(action);
        if (!expectsReply) {
          post({ type: 'DEVICE_ACTION', runId, actionId, action, expectsReply: false });
          return Promise.resolve(undefined);
        }
        return new Promise<unknown>((resolve) => {
          pendingDeviceActions.set(actionId, resolve);
          post({ type: 'DEVICE_ACTION', runId, actionId, action, expectsReply: true });
        });
      },
      getDeviceState: () => deviceState,
      consumeKey: () => deviceState.keyQueue.shift() ?? '@',
      consumeSms: () => deviceState.smsInbox.shift() ?? '@',
    };

    const syncRead = createSabReader(runId, sab);

    try {
      let result;
      switch (language) {
        case 'basic':
          result = await runBasicCode(code, callbacks, limits, basicDialect ?? 'hybrid');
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

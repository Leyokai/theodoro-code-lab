import type { BasicDialect, Diagnostic, LanguageId, RuntimeMode } from '../types/lab';

export interface EngineLimits {
  timeoutMs: number;
  maxSteps: number;
  maxMemoryBytes: number;
  maxOutputBytes: number;
  maxOutputLines: number;
}

export const DEFAULT_ENGINE_LIMITS: EngineLimits = {
  timeoutMs: 6000,
  maxSteps: 300_000,
  maxMemoryBytes: 16 * 1024 * 1024,
  maxOutputBytes: 200 * 1024,
  maxOutputLines: 2000,
};

export interface CanvasObjectSpec {
  id: number;
  kind: 'point' | 'circle' | 'line' | 'rect' | 'text';
  visible: boolean;
  color: string;
  strokeWidth: number;
  fill: boolean;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  r?: number;
  text?: string;
  fontSize?: number;
}

export interface CanvasRenderPayload {
  width: number;
  height: number;
  bgColor: string;
  objects: CanvasObjectSpec[];
}

export type DeviceAction =
  | { kind: 'TTS_INIT' }
  | { kind: 'TTS_SPEAK'; text: string; wait: boolean }
  | { kind: 'TTS_STOP' }
  | { kind: 'TONE'; freq: number; durationMs: number }
  | { kind: 'VIBRATE'; durationMs: number }
  | { kind: 'POPUP'; message: string }
  | { kind: 'CLIPBOARD_PUT'; text: string }
  | { kind: 'CLS' }
  | { kind: 'KB_SHOW' }
  | { kind: 'WAKELOCK'; level: number }
  | { kind: 'DIALOG_MESSAGE'; title: string; message: string; buttons: string[] }
  | { kind: 'GR_OPEN'; bgColor: string; orientation: number }
  | { kind: 'GR_RENDER'; scene: CanvasRenderPayload }
  | { kind: 'GR_CLOSE' }
  | { kind: 'SENSORS_OPEN'; sensorType: number }
  | { kind: 'SENSORS_CLOSE' }
  | { kind: 'GPS_OPEN' }
  | { kind: 'GPS_CLOSE' }
  | { kind: 'SMS_SEND'; number: string; message: string }
  | { kind: 'SMS_RCV_INIT' }
  | { kind: 'PHONE_CALL'; number: string };

export interface DeviceLiveState {
  touch: { touched: boolean; x: number; y: number };
  screen: { width: number; height: number };
  sensors: {
    accel: { x: number; y: number; z: number };
    light: number;
    proximity: number;
  };
  gps: {
    latitude: number;
    longitude: number;
    speed: number;
  };
  keyQueue: string[];
  smsInbox: string[];
}

export function createDefaultDeviceLiveState(): DeviceLiveState {
  return {
    touch: { touched: false, x: 0, y: 0 },
    screen: { width: 360, height: 520 },
    sensors: {
      accel: { x: 0, y: 9.8, z: 0.2 },
      light: 320,
      proximity: 5,
    },
    gps: {
      latitude: -20.4697,
      longitude: -54.6201,
      speed: 0,
    },
    keyQueue: [],
    smsInbox: [],
  };
}

export interface EngineCallbacks {
  onStdout: (text: string) => void;
  onStderr: (text: string) => void;
  onSystem?: (text: string) => void;
  onCompile?: (text: string) => void;
  onRequestStdin: (prompt?: string) => Promise<string>;
  onDeviceAction?: (action: DeviceAction) => Promise<unknown>;
  getDeviceState?: () => DeviceLiveState;
  consumeKey?: () => string;
  consumeSms?: () => string;
  isStopped?: () => boolean;
}

export interface EngineExecutionResult {
  status: 'ok' | 'error' | 'stopped' | 'timeout';
  exitCode: number;
  durationMs: number;
  engineLabel: string;
  stdout: string;
  stderr: string;
  diagnostics: Diagnostic[];
  needsMoreInput?: {
    prompt: string;
  };
}

export interface ExecutionRequest {
  language: LanguageId;
  code: string;
  fileName: string;
  stdinLines: string[];
  runtimeMode: RuntimeMode;
  basicDialect?: BasicDialect;
  limits?: Partial<EngineLimits>;
}

export interface WorkerRunMessage {
  type: 'RUN';
  runId: string;
  language: LanguageId;
  code: string;
  fileName: string;
  stdinLines: string[];
  basicDialect?: BasicDialect;
  limits: EngineLimits;
  baseUrl?: string;
  sab?: SharedArrayBuffer;
}

export interface WorkerStdinReplyMessage {
  type: 'STDIN_REPLY';
  runId: string;
  value: string;
}

export interface WorkerDeviceActionReplyMessage {
  type: 'DEVICE_ACTION_REPLY';
  runId: string;
  actionId: string;
  value: unknown;
}

export interface WorkerDeviceStateSyncMessage {
  type: 'DEVICE_STATE_SYNC';
  patch: {
    touch?: { touched: boolean; x: number; y: number };
    screen?: { width: number; height: number };
    sensors?: Partial<DeviceLiveState['sensors']>;
    gps?: Partial<DeviceLiveState['gps']>;
    pushKey?: string;
    pushSms?: string;
  };
}

export type WorkerInMessage =
  | WorkerRunMessage
  | WorkerStdinReplyMessage
  | WorkerDeviceActionReplyMessage
  | WorkerDeviceStateSyncMessage;

export type WorkerOutMessage =
  | { type: 'STDOUT'; runId: string; text: string }
  | { type: 'STDERR'; runId: string; text: string }
  | { type: 'SYSTEM'; runId: string; text: string }
  | { type: 'COMPILE'; runId: string; text: string }
  | { type: 'STDIN_REQUEST'; runId: string; prompt: string; syncViaSab: boolean }
  | { type: 'DEVICE_ACTION'; runId: string; actionId: string; action: DeviceAction; expectsReply: boolean }
  | { type: 'DONE'; runId: string; result: EngineExecutionResult };

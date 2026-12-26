import type { Diagnostic, LanguageId, RuntimeMode } from '../types/lab';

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

export interface EngineCallbacks {
  onStdout: (text: string) => void;
  onStderr: (text: string) => void;
  onSystem?: (text: string) => void;
  onCompile?: (text: string) => void;
  onRequestStdin: (prompt?: string) => Promise<string>;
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
  limits?: Partial<EngineLimits>;
}

export interface WorkerRunMessage {
  type: 'RUN';
  runId: string;
  language: LanguageId;
  code: string;
  fileName: string;
  stdinLines: string[];
  limits: EngineLimits;
  baseUrl?: string;
  sab?: SharedArrayBuffer;
}

export interface WorkerStdinReplyMessage {
  type: 'STDIN_REPLY';
  runId: string;
  value: string;
}

export type WorkerInMessage = WorkerRunMessage | WorkerStdinReplyMessage;

export type WorkerOutMessage =
  | { type: 'STDOUT'; runId: string; text: string }
  | { type: 'STDERR'; runId: string; text: string }
  | { type: 'SYSTEM'; runId: string; text: string }
  | { type: 'COMPILE'; runId: string; text: string }
  | { type: 'STDIN_REQUEST'; runId: string; prompt: string; syncViaSab: boolean }
  | { type: 'DONE'; runId: string; result: EngineExecutionResult };

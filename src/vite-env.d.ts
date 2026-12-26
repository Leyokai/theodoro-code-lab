/// <reference types="vite/client" />

declare module 'JSCPP' {
  interface JsCppConfig {
    stdio?: {
      write?: (s: string) => void;
      drain?: () => string;
    };
    maxTimeout?: number;
    unsigned_overflow?: 'error' | 'warn' | 'ignore';
    debug?: boolean;
  }
  const JSCPP: {
    run: (code: string, input: string, config?: JsCppConfig) => number;
  };
  export default JSCPP;
}

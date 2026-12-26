import type { BasicDialect, Diagnostic } from '../../types/lab';
import {
  DEFAULT_ENGINE_LIMITS,
  createDefaultDeviceLiveState,
  type CanvasObjectSpec,
  type DeviceAction,
  type EngineCallbacks,
  type EngineExecutionResult,
  type EngineLimits,
} from '../types';

type BasicVal = number | string | boolean;

class BasicSyntaxError extends Error {
  line: number;
  column: number;
  constructor(message: string, line: number, column = 1) {
    super(message);
    this.line = line;
    this.column = column;
  }
}

class BasicRuntimeError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

class BasicStopSignal extends Error {}

interface Token {
  type:
    | 'NUMBER'
    | 'STRING'
    | 'IDENT'
    | 'OP'
    | 'LPAREN'
    | 'RPAREN'
    | 'LBRACKET'
    | 'RBRACKET'
    | 'COMMA'
    | 'SEMI'
    | 'COLON'
    | 'EOF';
  value: string;
  col: number;
}

function normalizeSmartQuotes(raw: string): string {
  return raw
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2018\u2019]/g, "'");
}

function tokenizeLine(rawInput: string, lineNum: number, dialect: BasicDialect): Token[] {
  const raw = normalizeSmartQuotes(rawInput);
  const tokens: Token[] = [];
  let i = 0;
  const n = raw.length;

  while (i < n) {
    const ch = raw[i];
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      i++;
      continue;
    }

    // Classic BASIC single-quote comment
    if (ch === "'") break;

    // RFO BASIC! inline/line comment: % (in rfo-android always; in hybrid when not attached as suffix like x%)
    if (ch === '%' && dialect !== 'classic-pc') {
      break;
    }

    // RFO BASIC! !! comment
    if (ch === '!' && raw[i + 1] === '!') {
      break;
    }

    const col = i + 1;

    if (ch === '"') {
      let s = '';
      i++;
      let closed = false;
      while (i < n) {
        if (raw[i] === '"') {
          if (raw[i + 1] === '"') {
            s += '"';
            i += 2;
          } else {
            i++;
            closed = true;
            break;
          }
        } else {
          s += raw[i++];
        }
      }
      if (!closed) {
        throw new BasicSyntaxError('String nao fechada com aspas (")', lineNum, col);
      }
      tokens.push({ type: 'STRING', value: s, col });
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < n && /[0-9]/.test(raw[i + 1]))) {
      let num = '';
      let dotCount = 0;
      while (i < n && (/[0-9]/.test(raw[i]) || raw[i] === '.')) {
        if (raw[i] === '.') dotCount++;
        if (dotCount > 1) throw new BasicSyntaxError(`Numero invalido "${num}."`, lineNum, col);
        num += raw[i++];
      }
      tokens.push({ type: 'NUMBER', value: num, col });
      continue;
    }

    if (/[A-Za-z_]/.test(ch)) {
      let id = '';
      while (i < n) {
        const c = raw[i];
        if (/[A-Za-z0-9_$#!]/.test(c)) {
          id += c;
          i++;
        } else if (c === '%' && dialect === 'classic-pc') {
          id += c;
          i++;
        } else if (c === '.' && i + 1 < n && /[A-Za-z_]/.test(raw[i + 1])) {
          // Dotted RFO BASIC! namespace command: tts.speak, gr.set.stroke, sms.rcv.next
          id += c;
          i++;
        } else {
          break;
        }
      }
      if (
        id.toUpperCase() === 'REM' &&
        (tokens.length === 0 || (tokens.length === 1 && tokens[0].type === 'NUMBER'))
      ) {
        break;
      }
      tokens.push({ type: 'IDENT', value: id, col });
      continue;
    }

    if (ch === '(') { tokens.push({ type: 'LPAREN', value: '(', col }); i++; continue; }
    if (ch === ')') { tokens.push({ type: 'RPAREN', value: ')', col }); i++; continue; }
    if (ch === '[') { tokens.push({ type: 'LBRACKET', value: '[', col }); i++; continue; }
    if (ch === ']') { tokens.push({ type: 'RBRACKET', value: ']', col }); i++; continue; }
    if (ch === ',') { tokens.push({ type: 'COMMA', value: ',', col }); i++; continue; }
    if (ch === ';') { tokens.push({ type: 'SEMI', value: ';', col }); i++; continue; }
    if (ch === ':') { tokens.push({ type: 'COLON', value: ':', col }); i++; continue; }

    const two = raw.slice(i, i + 2);
    if (two === '<=' || two === '>=' || two === '<>' || two === '!=') {
      tokens.push({ type: 'OP', value: two === '!=' ? '<>' : two, col });
      i += 2;
      continue;
    }
    if (two === '&&') {
      tokens.push({ type: 'OP', value: '&', col });
      i += 2;
      continue;
    }
    if (two === '||') {
      tokens.push({ type: 'OP', value: '|', col });
      i += 2;
      continue;
    }
    if ('+-*/^=<>\\&|!'.includes(ch)) {
      tokens.push({ type: 'OP', value: ch, col });
      i++;
      continue;
    }

    throw new BasicSyntaxError(`Caractere inesperado "${ch}"`, lineNum, col);
  }
  tokens.push({ type: 'EOF', value: '', col: n + 1 });
  return tokens;
}

interface ParsedLine {
  lineNum: number;
  label?: string;
  tokens: Token[];
}

interface ProcDef {
  kind: 'SUB' | 'FUNCTION' | 'FN.DEF';
  name: string;
  params: string[];
  startIdx: number;
  endIdx: number;
}

interface ArrayStore {
  dims: number[];
  data: Map<string, BasicVal>;
  isString: boolean;
  length: number;
}

interface Frame {
  vars: Map<string, BasicVal>;
  arrays: Map<string, ArrayStore>;
  forStack: Array<{ varName: string; endVal: number; stepVal: number; lineIdx: number }>;
  whileStack: Array<{ lineIdx: number }>;
  doStack: Array<{ lineIdx: number }>;
  gosubStack: number[];
  returnName?: string;
  returnValue?: BasicVal;
}

function defaultForName(name: string): BasicVal {
  return name.endsWith('$') ? '' : 0;
}

function asNumber(v: BasicVal, line: number): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const parsed = Number(v);
  if (Number.isNaN(parsed)) {
    throw new BasicRuntimeError(`Nao foi possivel converter "${v}" em numero`, line);
  }
  return parsed;
}

function asString(v: BasicVal): string {
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return String(v);
}

function asBool(v: BasicVal): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  return v.length > 0;
}

function rgbaFromArgs(a: number, r: number, g: number, b: number): string {
  const alpha = Math.max(0, Math.min(255, a)) / 255;
  const rc = Math.max(0, Math.min(255, Math.round(r)));
  const gc = Math.max(0, Math.min(255, Math.round(g)));
  const bc = Math.max(0, Math.min(255, Math.round(b)));
  return `rgba(${rc}, ${gc}, ${bc}, ${alpha.toFixed(3)})`;
}

// Deterministic symmetric UTF-8 XOR + Base64 codec for RFO BASIC! encode$("encrypt", key$, msg$)
function rfoEncrypt(key: string, plain: string): string {
  const keyBytes = new TextEncoder().encode(key || 'tclab');
  const plainBytes = new TextEncoder().encode(plain);
  const out = new Uint8Array(plainBytes.length);
  for (let i = 0; i < plainBytes.length; i++) {
    out[i] = plainBytes[i] ^ keyBytes[i % keyBytes.length] ^ ((i * 31) & 0xff);
  }
  let bin = '';
  for (let i = 0; i < out.length; i++) bin += String.fromCharCode(out[i]);
  return typeof btoa === 'function' ? btoa(bin) : Buffer.from(out).toString('base64');
}

function rfoDecrypt(key: string, cipher: string): string {
  try {
    const keyBytes = new TextEncoder().encode(key || 'tclab');
    let bytes: Uint8Array;
    if (typeof atob === 'function') {
      const bin = atob(cipher.trim());
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } else {
      bytes = new Uint8Array(Buffer.from(cipher.trim(), 'base64'));
    }
    const out = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      out[i] = bytes[i] ^ keyBytes[i % keyBytes.length] ^ ((i * 31) & 0xff);
    }
    return new TextDecoder().decode(out);
  } catch {
    return '[ERRO AO DECODIFICAR: mensagem ou senha invalida]';
  }
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isSingleLineIf(tokens: Token[]): boolean {
  const thenIdx = tokens.findIndex((tk) => tk.type === 'IDENT' && tk.value.toUpperCase() === 'THEN');
  return thenIdx !== -1 && Boolean(tokens[thenIdx + 1] && tokens[thenIdx + 1].type !== 'EOF');
}

class BasicInterpreter {
  private lines: ParsedLine[] = [];
  private labels = new Map<string, number>();
  private procs = new Map<string, ProcDef>();
  private globalFrame: Frame;
  private callStack: Frame[] = [];
  private steps = 0;
  private interactiveMode = false;
  private startTime = Date.now();
  private limits: EngineLimits;
  private callbacks: EngineCallbacks;
  private dialect: BasicDialect;
  private outBytes = 0;
  private outLines = 0;
  private outTruncated = false;
  private stdoutBuf = '';
  private stderrBuf = '';

  // Graphics state for RFO BASIC! GR.* commands
  private grOpen = false;
  private grBgColor = 'rgba(0, 0, 0, 1)';
  private grColor = 'rgba(255, 255, 255, 1)';
  private grFill = true;
  private grStrokeWidth = 4;
  private grFontSize = 18;
  private grNextObjId = 1;
  private grObjects: CanvasObjectSpec[] = [];
  private pollBurstCount = 0;

  constructor(limits: EngineLimits, callbacks: EngineCallbacks, dialect: BasicDialect) {
    this.limits = limits;
    this.callbacks = callbacks;
    this.dialect = dialect;
    this.globalFrame = this.newFrame();
  }

  private newFrame(returnName?: string): Frame {
    return {
      vars: new Map(),
      arrays: new Map(),
      forStack: [],
      whileStack: [],
      doStack: [],
      gosubStack: [],
      returnName,
    };
  }

  private currentFrame(): Frame {
    return this.callStack.length > 0 ? this.callStack[this.callStack.length - 1] : this.globalFrame;
  }

  private checkLimits(lineNum: number): void {
    if (this.callbacks.isStopped?.()) {
      throw new BasicStopSignal();
    }
    this.steps++;
    if (!this.interactiveMode) {
      if (this.steps > this.limits.maxSteps) {
        throw new BasicRuntimeError(
          `Limite de operacoes excedido (${this.limits.maxSteps.toLocaleString('pt-BR')} passos). Possivel loop infinito.`,
          lineNum
        );
      }
      if ((this.steps & 1023) === 0 && Date.now() - this.startTime > this.limits.timeoutMs) {
        throw new BasicRuntimeError(`Tempo limite de execucao excedido (${this.limits.timeoutMs} ms).`, lineNum);
      }
    }
  }

  private async dispatchDevice(action: DeviceAction): Promise<unknown> {
    this.interactiveMode = true;
    const pausedAt = Date.now();
    try {
      if (this.callbacks.onDeviceAction) {
        return await this.callbacks.onDeviceAction(action);
      }
      return undefined;
    } finally {
      this.startTime += Date.now() - pausedAt;
    }
  }

  private emitStdout(text: string): void {
    if (this.outTruncated) return;
    this.outBytes += text.length;
    if (text.includes('\n')) this.outLines += text.split('\n').length - 1;
    if (this.outBytes > this.limits.maxOutputBytes || this.outLines > this.limits.maxOutputLines) {
      this.outTruncated = true;
      const warn = '\n[AVISO] Saida truncada por atingir limite de seguranca do console.\n';
      this.stdoutBuf += warn;
      this.callbacks.onStdout(warn);
      return;
    }
    this.stdoutBuf += text;
    this.callbacks.onStdout(text);
  }

  private parseSource(code: string): void {
    const rawLines = code.replace(/\r\n/g, '\n').split('\n');
    let inBlockComment = false;

    for (let i = 0; i < rawLines.length; i++) {
      const lineNum = i + 1;
      const trimmed = rawLines[i].trim();
      if (trimmed.startsWith('!!')) {
        if (trimmed === '!!' || trimmed.endsWith('!!') === false) {
          inBlockComment = !inBlockComment;
        }
        continue;
      }
      if (inBlockComment) continue;

      const tokens = tokenizeLine(rawLines[i], lineNum, this.dialect);
      if (tokens.length <= 1) continue;

      let label: string | undefined;
      let startTok = 0;

      // Numeric line number (classic BASIC): 10 PRINT "HI"
      if (tokens[0].type === 'NUMBER' && /^\d+$/.test(tokens[0].value)) {
        label = tokens[0].value;
        startTok = 1;
      } else if (tokens[0].type === 'IDENT' && tokens[1]?.type === 'COLON' && tokens.length === 3) {
        label = tokens[0].value.toUpperCase();
        startTok = 2;
      }

      const stmtTokens = tokens.slice(startTok);
      const idx = this.lines.length;
      if (label) {
        this.labels.set(label, idx);
      }
      this.lines.push({ lineNum, label, tokens: stmtTokens });
    }

    // Index SUB / FUNCTION / FN.DEF declarations
    let i = 0;
    while (i < this.lines.length) {
      const toks = this.lines[i].tokens;
      const head = toks[0]?.type === 'IDENT' ? toks[0].value.toUpperCase() : '';
      if (head === 'SUB' || head === 'FUNCTION' || head === 'FN.DEF') {
        const kind = head;
        const nameTok = toks[1];
        if (!nameTok || nameTok.type !== 'IDENT') {
          throw new BasicSyntaxError(`Nome esperado apos ${kind}`, this.lines[i].lineNum, toks[0].col);
        }
        const name = nameTok.value.toUpperCase();
        const params: string[] = [];
        let p = 2;
        if (toks[p]?.type === 'LPAREN') {
          p++;
          while (toks[p] && toks[p].type !== 'RPAREN' && toks[p].type !== 'EOF') {
            if (toks[p].type === 'IDENT') {
              params.push(toks[p].value.toUpperCase());
              p++;
              if (toks[p]?.type === 'IDENT' && toks[p].value.toUpperCase() === 'AS') {
                p += 2;
              }
              if (toks[p]?.type === 'COMMA') p++;
            } else {
              throw new BasicSyntaxError(`Parametro invalido em ${kind} ${name}`, this.lines[i].lineNum, toks[p].col);
            }
          }
          if (toks[p]?.type !== 'RPAREN') {
            throw new BasicSyntaxError(`")" esperado na declaracao de ${name}`, this.lines[i].lineNum, nameTok.col);
          }
        }
        let endIdx = -1;
        for (let j = i + 1; j < this.lines.length; j++) {
          const jt = this.lines[j].tokens;
          const w0 = jt[0]?.type === 'IDENT' ? jt[0].value.toUpperCase() : '';
          const w1 = jt[1]?.type === 'IDENT' ? jt[1].value.toUpperCase() : '';
          if (
            (kind === 'FN.DEF' && w0 === 'FN.END') ||
            (kind !== 'FN.DEF' && w0 === 'END' && w1 === kind)
          ) {
            endIdx = j;
            break;
          }
        }
        if (endIdx === -1) {
          throw new BasicSyntaxError(
            `Faltando ${kind === 'FN.DEF' ? 'FN.END' : `END ${kind}`} para "${name}"`,
            this.lines[i].lineNum,
            1
          );
        }
        this.procs.set(name, { kind, name, params, startIdx: i + 1, endIdx });
        i = endIdx + 1;
        continue;
      }
      i++;
    }
  }

  private getVar(name: string): BasicVal {
    const key = name.toUpperCase();
    const frame = this.currentFrame();
    if (frame.vars.has(key)) return frame.vars.get(key)!;
    if (this.globalFrame.vars.has(key)) return this.globalFrame.vars.get(key)!;
    return defaultForName(key);
  }

  private setVar(name: string, val: BasicVal): void {
    const key = name.toUpperCase();
    this.currentFrame().vars.set(key, val);
  }

  private getArray(name: string): ArrayStore | undefined {
    const key = name.toUpperCase();
    return this.currentFrame().arrays.get(key) ?? this.globalFrame.arrays.get(key);
  }

  private setArray(name: string, store: ArrayStore): void {
    this.currentFrame().arrays.set(name.toUpperCase(), store);
  }

  private async evalExprTokens(
    tokens: Token[],
    start: number,
    lineNum: number
  ): Promise<{ value: BasicVal; next: number }> {
    let pos = start;
    const peek = () => tokens[pos] ?? { type: 'EOF' as const, value: '', col: 1 };
    const next = () => tokens[pos++];

    const parseOr = async (): Promise<BasicVal> => {
      let left = await parseAnd();
      while (
        (peek().type === 'IDENT' && peek().value.toUpperCase() === 'OR') ||
        (peek().type === 'OP' && peek().value === '|')
      ) {
        next();
        const right = await parseAnd();
        left = asBool(left) || asBool(right);
      }
      return left;
    };

    const parseAnd = async (): Promise<BasicVal> => {
      let left = await parseNot();
      while (
        (peek().type === 'IDENT' && peek().value.toUpperCase() === 'AND') ||
        (peek().type === 'OP' && peek().value === '&')
      ) {
        next();
        const right = await parseNot();
        left = asBool(left) && asBool(right);
      }
      return left;
    };

    const parseNot = async (): Promise<BasicVal> => {
      if (
        (peek().type === 'IDENT' && peek().value.toUpperCase() === 'NOT') ||
        (peek().type === 'OP' && peek().value === '!')
      ) {
        next();
        return !asBool(await parseNot());
      }
      return parseCompare();
    };

    const parseCompare = async (): Promise<BasicVal> => {
      let left = await parseAdd();
      while (peek().type === 'OP' && ['=', '<>', '<', '<=', '>', '>='].includes(peek().value)) {
        const op = next().value;
        const right = await parseAdd();
        if (typeof left === 'string' || typeof right === 'string') {
          const ls = asString(left);
          const rs = asString(right);
          if (op === '=') left = ls === rs;
          else if (op === '<>') left = ls !== rs;
          else if (op === '<') left = ls < rs;
          else if (op === '<=') left = ls <= rs;
          else if (op === '>') left = ls > rs;
          else left = ls >= rs;
        } else {
          const ln = asNumber(left, lineNum);
          const rn = asNumber(right, lineNum);
          if (op === '=') left = ln === rn;
          else if (op === '<>') left = ln !== rn;
          else if (op === '<') left = ln < rn;
          else if (op === '<=') left = ln <= rn;
          else if (op === '>') left = ln > rn;
          else left = ln >= rn;
        }
      }
      return left;
    };

    const parseAdd = async (): Promise<BasicVal> => {
      let left = await parseMul();
      while (peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
        const op = next().value;
        const right = await parseMul();
        if (op === '+') {
          if (typeof left === 'string' || typeof right === 'string') {
            left = asString(left) + asString(right);
          } else {
            left = asNumber(left, lineNum) + asNumber(right, lineNum);
          }
        } else {
          left = asNumber(left, lineNum) - asNumber(right, lineNum);
        }
      }
      return left;
    };

    const parseMul = async (): Promise<BasicVal> => {
      let left = await parsePow();
      while (
        (peek().type === 'OP' && (peek().value === '*' || peek().value === '/' || peek().value === '\\')) ||
        (peek().type === 'IDENT' && peek().value.toUpperCase() === 'MOD')
      ) {
        const opTok = next();
        const op = opTok.value.toUpperCase();
        const right = await parsePow();
        const ln = asNumber(left, lineNum);
        const rn = asNumber(right, lineNum);
        if (op === '*') left = ln * rn;
        else if (op === '/') {
          if (rn === 0) throw new BasicRuntimeError('Divisao por zero', lineNum);
          left = ln / rn;
        } else if (op === '\\') {
          if (rn === 0) throw new BasicRuntimeError('Divisao inteira por zero', lineNum);
          left = Math.trunc(ln / rn);
        } else {
          if (rn === 0) throw new BasicRuntimeError('Modulo por zero', lineNum);
          left = ln % rn;
        }
      }
      return left;
    };

    const parsePow = async (): Promise<BasicVal> => {
      const left = await parseUnary();
      if (peek().type === 'OP' && peek().value === '^') {
        next();
        const right = await parsePow();
        return Math.pow(asNumber(left, lineNum), asNumber(right, lineNum));
      }
      return left;
    };

    const parseUnary = async (): Promise<BasicVal> => {
      if (peek().type === 'OP' && peek().value === '-') {
        next();
        return -asNumber(await parseUnary(), lineNum);
      }
      if (peek().type === 'OP' && peek().value === '+') {
        next();
        return +asNumber(await parseUnary(), lineNum);
      }
      return parsePrimary();
    };

    const parsePrimary = async (): Promise<BasicVal> => {
      const tok = peek();
      if (tok.type === 'NUMBER') {
        next();
        return Number(tok.value);
      }
      if (tok.type === 'STRING') {
        next();
        return tok.value;
      }
      if (tok.type === 'LPAREN') {
        next();
        const val = await parseOr();
        if (peek().type !== 'RPAREN') {
          throw new BasicSyntaxError('Parentese ")" esperado', lineNum, peek().col);
        }
        next();
        return val;
      }
      if (tok.type === 'IDENT') {
        next();
        const upper = tok.value.toUpperCase();
        if (upper === 'TRUE') return true;
        if (upper === 'FALSE') return false;

        // RFO BASIC! square-bracket array access: s$[i]
        if (peek().type === 'LBRACKET') {
          next();
          const args: BasicVal[] = [];
          if (peek().type !== 'RBRACKET') {
            args.push(await parseOr());
            while (peek().type === 'COMMA') {
              next();
              args.push(await parseOr());
            }
          }
          if (peek().type !== 'RBRACKET') {
            throw new BasicSyntaxError(`"]" esperado no acesso ao array ${tok.value}`, lineNum, peek().col);
          }
          next();
          return this.readArrayElem(upper, tok.value, args, lineNum);
        }

        // Parentheses call or classic array access: fn(...) or a(i)
        if (peek().type === 'LPAREN') {
          next();
          const args: BasicVal[] = [];
          if (peek().type !== 'RPAREN') {
            args.push(await parseOr());
            while (peek().type === 'COMMA') {
              next();
              args.push(await parseOr());
            }
          }
          if (peek().type !== 'RPAREN') {
            throw new BasicSyntaxError(`")" esperado na chamada ${tok.value}`, lineNum, peek().col);
          }
          next();

          const arr = this.getArray(upper);
          if (arr) {
            return this.readArrayElem(upper, tok.value, args, lineNum);
          }

          const builtin = this.callBuiltin(upper, args, lineNum);
          if (builtin !== undefined) return builtin;

          const proc = this.procs.get(upper);
          if (proc && (proc.kind === 'FUNCTION' || proc.kind === 'FN.DEF')) {
            return this.callProcAsync(proc, args, lineNum);
          }

          throw new BasicRuntimeError(`Funcao ou array nao definido: "${tok.value}"`, lineNum);
        }

        if (upper === 'RND') return Math.random();
        if (upper === 'CLOCK') return Date.now();
        return this.getVar(upper);
      }

      throw new BasicSyntaxError(`Expressao inesperada perto de "${tok.value || 'fim da linha'}"`, lineNum, tok.col);
    };

    const value = await parseOr();
    return { value, next: pos };
  }

  private readArrayElem(key: string, displayName: string, args: BasicVal[], lineNum: number): BasicVal {
    const arr = this.getArray(key);
    if (!arr) {
      throw new BasicRuntimeError(`Array nao declarado: "${displayName}"`, lineNum);
    }
    const idxs = args.map((a) => Math.trunc(asNumber(a, lineNum)));
    for (let k = 0; k < arr.dims.length; k++) {
      if (idxs[k] < 0 || idxs[k] > arr.dims[k]) {
        throw new BasicRuntimeError(`Indice fora dos limites em ${displayName}(${idxs.join(',')})`, lineNum);
      }
    }
    const idxKey = idxs.join(',');
    return arr.data.has(idxKey) ? arr.data.get(idxKey)! : arr.isString ? '' : 0;
  }

  private callBuiltin(name: string, args: BasicVal[], line: number): BasicVal | undefined {
    const num = (i: number) => asNumber(args[i] ?? 0, line);
    const str = (i: number) => asString(args[i] ?? '');
    switch (name) {
      case 'ABS': return Math.abs(num(0));
      case 'INT':
      case 'FLOOR': return Math.floor(num(0));
      case 'CEIL': return Math.ceil(num(0));
      case 'FIX': return Math.trunc(num(0));
      case 'ROUND': return Math.round(num(0));
      case 'SQR':
      case 'SQRT': {
        const v = num(0);
        if (v < 0) throw new BasicRuntimeError('Raiz quadrada de numero negativo', line);
        return Math.sqrt(v);
      }
      case 'SIN': return Math.sin(num(0));
      case 'COS': return Math.cos(num(0));
      case 'TAN': return Math.tan(num(0));
      case 'LOG': return Math.log(num(0));
      case 'EXP': return Math.exp(num(0));
      case 'POW': return Math.pow(num(0), num(1));
      case 'RND': return Math.random();
      case 'CLOCK': return Date.now();
      case 'MIN': return Math.min(...args.map((_, idx) => num(idx)));
      case 'MAX': return Math.max(...args.map((_, idx) => num(idx)));
      case 'LEN': return str(0).length;
      case 'LEFT$': return str(0).slice(0, Math.max(0, Math.trunc(num(1))));
      case 'RIGHT$': {
        const s = str(0);
        const count = Math.max(0, Math.trunc(num(1)));
        return count === 0 ? '' : s.slice(-count);
      }
      case 'MID$': {
        const s = str(0);
        const start1 = Math.max(1, Math.trunc(num(1))) - 1;
        if (args.length >= 3) {
          return s.slice(start1, start1 + Math.max(0, Math.trunc(num(2))));
        }
        return s.slice(start1);
      }
      case 'UCASE$':
      case 'UPPER$': return str(0).toUpperCase();
      case 'LCASE$':
      case 'LOWER$': return str(0).toLowerCase();
      case 'TRIM$': {
        const target = str(0);
        if (args.length < 2) return target.trim();
        const pattern = str(1);
        if (!pattern) return target;
        // RFO BASIC! idiom: trim$(str$(N), ".0") or trim$("945209", "9")
        let res = target;
        if (pattern.length > 1) {
          while (res.startsWith(pattern)) res = res.slice(pattern.length);
          while (res.endsWith(pattern)) res = res.slice(0, -pattern.length);
          return res;
        }
        while (res.startsWith(pattern)) res = res.slice(1);
        while (res.endsWith(pattern)) res = res.slice(0, -1);
        return res;
      }
      case 'STR$': return String(args[0] ?? '');
      case 'VAL': return Number(str(0)) || 0;
      case 'ASC':
      case 'ASCII': {
        const s = str(0);
        const idx1 = args.length >= 2 ? Math.max(1, Math.trunc(num(1))) - 1 : 0;
        return s.charCodeAt(idx1) || 0;
      }
      case 'CHR$': return String.fromCharCode(Math.trunc(num(0)));
      case 'INSTR': {
        const hay = str(0);
        const needle = str(1);
        const pos = hay.indexOf(needle);
        return pos >= 0 ? pos + 1 : 0;
      }
      case 'TAB': return ' '.repeat(Math.max(0, Math.min(80, Math.trunc(num(0)))));
      case 'ENCODE$': {
        const mode = str(0).toLowerCase();
        if (mode === 'encrypt') return rfoEncrypt(str(1), str(2));
        return rfoEncrypt(str(0), str(1));
      }
      case 'DECODE$': {
        const mode = str(0).toLowerCase();
        if (mode === 'encrypt') return rfoDecrypt(str(1), str(2));
        return rfoDecrypt(str(0), str(1));
      }
      case 'IS_IN': {
        const needle = str(0);
        const hay = str(1);
        const start1 = args.length >= 3 ? Math.max(1, Math.trunc(num(2))) - 1 : 0;
        const idx = hay.indexOf(needle, start1);
        return idx >= 0 ? idx + 1 : 0;
      }
      default:
        return undefined;
    }
  }

  private async callProcAsync(proc: ProcDef, args: BasicVal[], callLine: number): Promise<BasicVal> {
    if (this.callStack.length >= 200) {
      throw new BasicRuntimeError(`Estouro de pilha de recursao em "${proc.name}"`, callLine);
    }
    const frame = this.newFrame(proc.name);
    proc.params.forEach((p, idx) => {
      frame.vars.set(p, args[idx] ?? defaultForName(p));
    });
    frame.vars.set(proc.name, defaultForName(proc.name));
    this.callStack.push(frame);
    try {
      await this.execRangeAsync(proc.startIdx, proc.endIdx);
      return frame.returnValue ?? frame.vars.get(proc.name) ?? defaultForName(proc.name);
    } finally {
      this.callStack.pop();
    }
  }

  private findMatchingBlock(startIdx: number, openWords: string[], closePairs: string[][]): number {
    let depth = 0;
    for (let i = startIdx; i < this.lines.length; i++) {
      const t = this.lines[i].tokens;
      const w0 = t[0]?.type === 'IDENT' ? t[0].value.toUpperCase() : '';
      const w1 = t[1]?.type === 'IDENT' ? t[1].value.toUpperCase() : '';
      if (openWords.includes(w0)) {
        if (w0 === 'IF' && isSingleLineIf(t)) continue;
        depth++;
      } else if (closePairs.some(([a, b]) => w0 === a && (!b || w1 === b))) {
        if (depth === 0) return i;
        depth--;
      }
    }
    return -1;
  }

  private findIfBranch(startIdx: number): { elseIfIndices: number[]; elseIdx: number; endIfIdx: number } {
    let depth = 0;
    const elseIfIndices: number[] = [];
    let elseIdx = -1;
    for (let i = startIdx + 1; i < this.lines.length; i++) {
      const t = this.lines[i].tokens;
      const w0 = t[0]?.type === 'IDENT' ? t[0].value.toUpperCase() : '';
      const w1 = t[1]?.type === 'IDENT' ? t[1].value.toUpperCase() : '';
      if (w0 === 'IF') {
        if (!isSingleLineIf(t)) depth++;
      } else if ((w0 === 'END' && w1 === 'IF') || w0 === 'ENDIF') {
        if (depth === 0) return { elseIfIndices, elseIdx, endIfIdx: i };
        depth--;
      } else if (depth === 0 && (w0 === 'ELSEIF' || (w0 === 'ELSE' && w1 === 'IF'))) {
        elseIfIndices.push(i);
      } else if (depth === 0 && w0 === 'ELSE') {
        elseIdx = i;
      }
    }
    throw new BasicSyntaxError('Faltando END IF / ENDIF correspondente', this.lines[startIdx].lineNum, 1);
  }

  private async execRangeAsync(startIdx: number, endIdx: number): Promise<void> {
    let pc = startIdx;
    while (pc < endIdx) {
      pc = await this.execStatementAsync(pc, endIdx);
    }
  }

  private async parseArgList(toks: Token[], start: number, lineNum: number): Promise<Array<BasicVal | undefined>> {
    const out: Array<BasicVal | undefined> = [];
    let p = start;
    // Allow optional surrounding parens like popup("oi")
    const wrapped = toks[p]?.type === 'LPAREN' && toks[toks.length - 2]?.type === 'RPAREN';
    const endLimit = wrapped ? toks.length - 2 : toks.length - 1;
    if (wrapped) p++;

    while (p < endLimit) {
      if (toks[p].type === 'COMMA') {
        out.push(undefined);
        p++;
        continue;
      }
      const res = await this.evalExprTokens(toks, p, lineNum);
      out.push(res.value);
      p = res.next;
      if (toks[p]?.type === 'COMMA') p++;
      else break;
    }
    return out;
  }

  private parseVarNames(toks: Token[], start: number): string[] {
    const vars: string[] = [];
    let p = start;
    while (toks[p] && toks[p].type !== 'EOF') {
      if (toks[p].type === 'IDENT') {
        vars.push(toks[p].value.toUpperCase());
        p++;
        // Skip optional [] array suffix like s$[]
        if (toks[p]?.type === 'LBRACKET' && toks[p + 1]?.type === 'RBRACKET') {
          p += 2;
        }
        if (toks[p]?.type === 'COMMA') p++;
      } else if (toks[p].type === 'COMMA') {
        p++;
      } else {
        break;
      }
    }
    return vars;
  }

  private async execStatementAsync(pc: number, endIdx: number): Promise<number> {
    const line = this.lines[pc];
    this.checkLimits(line.lineNum);
    const toks = line.tokens;
    if (!toks.length || toks[0].type === 'EOF') return pc + 1;
    const head = toks[0].type === 'IDENT' ? toks[0].value.toUpperCase() : '';

    // Skip procedure definitions during normal top-level flow
    if (head === 'SUB' || head === 'FUNCTION' || head === 'FN.DEF') {
      const proc = this.procs.get(toks[1]?.value.toUpperCase() ?? '');
      return proc ? proc.endIdx + 1 : pc + 1;
    }
    if (head === 'FN.END') return endIdx;
    if (head === 'FN.RTN') {
      const frame = this.currentFrame();
      if (toks[1] && toks[1].type !== 'EOF') {
        const { value } = await this.evalExprTokens(toks, 1, line.lineNum);
        frame.returnValue = value;
      }
      return endIdx;
    }
    if (head === 'END') {
      const w1 = toks[1]?.type === 'IDENT' ? toks[1].value.toUpperCase() : '';
      if (w1 === 'IF' || w1 === 'SELECT') return pc + 1;
      if (w1 === 'SUB' || w1 === 'FUNCTION') return endIdx;
      throw new BasicStopSignal();
    }
    if (head === 'ENDIF') return pc + 1;
    if (head === 'STOP') throw new BasicStopSignal();

    if (head === 'EXIT') {
      const what = toks[1]?.value.toUpperCase();
      if (what === 'FUNCTION' || what === 'SUB') return endIdx;
      if (what === 'FOR') {
        this.currentFrame().forStack.pop();
        const nextIdx = this.findMatchingBlock(pc + 1, ['FOR'], [['NEXT']]);
        return nextIdx >= 0 ? nextIdx + 1 : pc + 1;
      }
      if (what === 'WHILE') {
        this.currentFrame().whileStack.pop();
        const wendIdx = this.findMatchingBlock(pc + 1, ['WHILE'], [['WEND'], ['REPEAT']]);
        return wendIdx >= 0 ? wendIdx + 1 : pc + 1;
      }
      if (what === 'DO') {
        this.currentFrame().doStack.pop();
        const loopIdx = this.findMatchingBlock(pc + 1, ['DO'], [['LOOP'], ['UNTIL']]);
        return loopIdx >= 0 ? loopIdx + 1 : pc + 1;
      }
      return pc + 1;
    }

    if (head === 'RETURN') {
      const frame = this.currentFrame();
      if (frame.gosubStack.length > 0) {
        return frame.gosubStack.pop()!;
      }
      if (frame.returnName && toks[1] && toks[1].type !== 'EOF') {
        const { value } = await this.evalExprTokens(toks, 1, line.lineNum);
        frame.vars.set(frame.returnName, value);
        frame.returnValue = value;
      }
      return endIdx;
    }

    if (head === 'PRINT' || head === '?') {
      await this.execPrint(toks, 1, line.lineNum);
      return pc + 1;
    }

    if (head === 'INPUT') {
      await this.execInputAsync(toks, line.lineNum);
      return pc + 1;
    }

    if (head === 'CLS') {
      await this.dispatchDevice({ kind: 'CLS' });
      return pc + 1;
    }

    if (head === 'DIM') {
      await this.execDim(toks, line.lineNum);
      return pc + 1;
    }

    if (head === 'ARRAY.LENGTH') {
      // ARRAY.LENGTH sizeVar, arr$[]
      const sizeVar = toks[1]?.value.toUpperCase();
      const arrTok = toks[3];
      if (!sizeVar || toks[2]?.type !== 'COMMA' || !arrTok) {
        throw new BasicSyntaxError('Sintaxe esperada: ARRAY.LENGTH tamanho, vetor[]', line.lineNum, 1);
      }
      const arr = this.getArray(arrTok.value.toUpperCase());
      this.setVar(sizeVar, arr ? arr.length : 0);
      return pc + 1;
    }

    if (head === 'LET' || head === 'CONST') {
      await this.execAssign(toks, 1, line.lineNum);
      return pc + 1;
    }

    if (head === 'SWAP') {
      const a = toks[1]?.value.toUpperCase();
      const b = toks[3]?.value.toUpperCase();
      if (!a || toks[2]?.type !== 'COMMA' || !b) {
        throw new BasicSyntaxError('Sintaxe esperada: SWAP a, b', line.lineNum, 1);
      }
      const va = this.getVar(a);
      this.setVar(a, this.getVar(b));
      this.setVar(b, va);
      return pc + 1;
    }

    if (head === 'GOTO') {
      const target = toks[1]?.value.toUpperCase();
      if (!target || !this.labels.has(target)) {
        throw new BasicRuntimeError(`Rotulo/linha nao encontrado em GOTO: "${target ?? ''}"`, line.lineNum);
      }
      return this.labels.get(target)!;
    }

    if (head === 'GOSUB') {
      const target = toks[1]?.value.toUpperCase();
      if (!target || !this.labels.has(target)) {
        throw new BasicRuntimeError(`Rotulo/linha nao encontrado em GOSUB: "${target ?? ''}"`, line.lineNum);
      }
      this.currentFrame().gosubStack.push(pc + 1);
      return this.labels.get(target)!;
    }

    if (head === 'FOR') return this.execFor(pc, toks, line.lineNum);
    if (head === 'NEXT') return this.execNext(pc, line.lineNum);

    if (head === 'WHILE') {
      const { value } = await this.evalExprTokens(toks, 1, line.lineNum);
      if (asBool(value)) {
        this.currentFrame().whileStack.push({ lineIdx: pc });
        return pc + 1;
      }
      const endWhileIdx = this.findMatchingBlock(pc + 1, ['WHILE'], [['WEND'], ['REPEAT']]);
      if (endWhileIdx === -1) throw new BasicSyntaxError('Faltando WEND ou REPEAT para WHILE', line.lineNum, 1);
      return endWhileIdx + 1;
    }

    if (head === 'WEND' || head === 'REPEAT') {
      const stack = this.currentFrame().whileStack;
      if (stack.length === 0) throw new BasicSyntaxError(`${head} sem WHILE correspondente`, line.lineNum, 1);
      const top = stack.pop()!;
      return top.lineIdx;
    }

    if (head === 'DO') {
      const condWord = toks[1]?.type === 'IDENT' ? toks[1].value.toUpperCase() : '';
      if (condWord === 'WHILE' || condWord === 'UNTIL') {
        const { value } = await this.evalExprTokens(toks, 2, line.lineNum);
        const keep = condWord === 'WHILE' ? asBool(value) : !asBool(value);
        if (!keep) {
          const loopIdx = this.findMatchingBlock(pc + 1, ['DO'], [['LOOP'], ['UNTIL']]);
          if (loopIdx === -1) throw new BasicSyntaxError('Faltando LOOP ou UNTIL para DO', line.lineNum, 1);
          return loopIdx + 1;
        }
      }
      this.currentFrame().doStack.push({ lineIdx: pc });
      return pc + 1;
    }

    // RFO BASIC! DO ... UNTIL <cond> (standalone UNTIL closes DO block!)
    if (head === 'UNTIL') {
      const stack = this.currentFrame().doStack;
      if (stack.length === 0) throw new BasicSyntaxError('UNTIL sem DO correspondente', line.lineNum, 1);
      const top = stack.pop()!;
      const { value } = await this.evalExprTokens(toks, 1, line.lineNum);
      const shouldStop = asBool(value);
      if (!shouldStop) {
        if (this.interactiveMode) {
          this.pollBurstCount++;
          if (this.pollBurstCount >= 4) {
            this.pollBurstCount = 0;
            await sleepMs(16);
          }
        }
        return top.lineIdx;
      }
      return pc + 1;
    }

    if (head === 'LOOP') {
      const stack = this.currentFrame().doStack;
      if (stack.length === 0) throw new BasicSyntaxError('LOOP sem DO correspondente', line.lineNum, 1);
      const top = stack.pop()!;
      const condWord = toks[1]?.type === 'IDENT' ? toks[1].value.toUpperCase() : '';
      if (condWord === 'WHILE' || condWord === 'UNTIL') {
        const { value } = await this.evalExprTokens(toks, 2, line.lineNum);
        const repeat = condWord === 'WHILE' ? asBool(value) : !asBool(value);
        return repeat ? top.lineIdx : pc + 1;
      }
      return top.lineIdx;
    }

    if (head === 'IF') {
      return this.execIf(pc, toks, line.lineNum, endIdx);
    }

    if (head === 'ELSE' || head === 'ELSEIF') {
      let depth = 0;
      for (let i = pc + 1; i < this.lines.length; i++) {
        const t = this.lines[i].tokens;
        const w0 = t[0]?.type === 'IDENT' ? t[0].value.toUpperCase() : '';
        const w1 = t[1]?.type === 'IDENT' ? t[1].value.toUpperCase() : '';
        if (w0 === 'IF' && !isSingleLineIf(t)) depth++;
        else if ((w0 === 'END' && w1 === 'IF') || w0 === 'ENDIF') {
          if (depth === 0) return i + 1;
          depth--;
        }
      }
      return pc + 1;
    }

    // ==================== RFO BASIC! ANDROID DEVICE COMMANDS ====================
    if (await this.tryExecRfoDeviceCommand(head, toks, line.lineNum)) {
      return pc + 1;
    }

    if (head === 'CALL') {
      const subName = toks[1]?.value.toUpperCase();
      const proc = subName ? this.procs.get(subName) : undefined;
      if (!proc) throw new BasicRuntimeError(`SUB nao encontrada: "${subName ?? ''}"`, line.lineNum);
      const args = await this.parseCallArgs(toks, 2, line.lineNum);
      await this.callProcAsync(proc, args, line.lineNum);
      return pc + 1;
    }

    if (head && this.procs.has(head) && toks[1]?.value !== '=') {
      const proc = this.procs.get(head)!;
      const args = await this.parseCallArgs(toks, 1, line.lineNum);
      await this.callProcAsync(proc, args, line.lineNum);
      return pc + 1;
    }

    if (toks[0].type === 'IDENT') {
      await this.execAssign(toks, 0, line.lineNum);
      return pc + 1;
    }

    throw new BasicSyntaxError(`Comando desconhecido "${toks[0].value}"`, line.lineNum, toks[0].col);
  }

  private async tryExecRfoDeviceCommand(head: string, toks: Token[], lineNum: number): Promise<boolean> {
    switch (head) {
      // --- TTS (Text-To-Speech) ---
      case 'TTS.INIT': {
        await this.dispatchDevice({ kind: 'TTS_INIT' });
        return true;
      }
      case 'TTS.SPEAK': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const text = asString(args[0] ?? '');
        const wait = args[1] === undefined ? true : asNumber(args[1], lineNum) !== 0;
        this.emitStdout(`[TTS] "${text}"\n`);
        await this.dispatchDevice({ kind: 'TTS_SPEAK', text, wait });
        return true;
      }
      case 'TTS.STOP': {
        await this.dispatchDevice({ kind: 'TTS_STOP' });
        return true;
      }

      // --- Timing, Audio, Haptics & UI helpers ---
      case 'PAUSE': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const ms = Math.max(0, Math.min(60_000, Math.trunc(asNumber(args[0] ?? 0, lineNum))));
        this.interactiveMode = true;
        const start = Date.now();
        // Sleep in small slices so Stop button cancels immediately
        let remaining = ms;
        while (remaining > 0) {
          if (this.callbacks.isStopped?.()) throw new BasicStopSignal();
          const slice = Math.min(remaining, 100);
          await sleepMs(slice);
          remaining -= slice;
        }
        this.startTime += Date.now() - start;
        return true;
      }
      case 'TONE': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const freq = Math.max(20, Math.min(20_000, asNumber(args[0] ?? 440, lineNum)));
        const dur = Math.max(10, Math.min(10_000, asNumber(args[1] ?? 200, lineNum)));
        await this.dispatchDevice({ kind: 'TONE', freq, durationMs: dur });
        return true;
      }
      case 'VIBRATE': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const dur = Math.max(10, Math.min(5000, asNumber(args[0] ?? 200, lineNum)));
        await this.dispatchDevice({ kind: 'VIBRATE', durationMs: dur });
        return true;
      }
      case 'POPUP': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const msg = asString(args[0] ?? '');
        this.emitStdout(`[POPUP] ${msg}\n`);
        await this.dispatchDevice({ kind: 'POPUP', message: msg });
        return true;
      }
      case 'CLIPBOARD.PUT': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const text = asString(args[0] ?? '');
        await this.dispatchDevice({ kind: 'CLIPBOARD_PUT', text });
        return true;
      }
      case 'WAKELOCK': {
        const args = await this.parseArgList(toks, 1, lineNum);
        await this.dispatchDevice({ kind: 'WAKELOCK', level: asNumber(args[0] ?? 1, lineNum) });
        return true;
      }
      case 'HOME': {
        this.interactiveMode = true;
        return true;
      }
      case 'KB.SHOW': {
        await this.dispatchDevice({ kind: 'KB_SHOW' });
        return true;
      }
      case 'INKEY$': {
        const varTok = toks[1];
        if (!varTok || varTok.type !== 'IDENT') {
          throw new BasicSyntaxError('Variavel esperada em INKEY$ k$', lineNum, 1);
        }
        this.interactiveMode = true;
        const key = this.callbacks.consumeKey ? this.callbacks.consumeKey() : '@';
        this.setVar(varTok.value, key);
        if (key === '@') {
          await sleepMs(16);
        }
        return true;
      }
      case 'DIALOG.MESSAGE': {
        // RFO BASIC!: DIALOG.MESSAGE [title$], message$, resultVar, btn1$ [, btn2$ [, btn3$]]
        // Parse argument slots manually because slot 2 is an output variable name!
        const slots: Token[][] = [];
        let cur: Token[] = [];
        for (let i = 1; i < toks.length - 1; i++) {
          if (toks[i].type === 'COMMA') {
            slots.push(cur);
            cur = [];
          } else {
            cur.push(toks[i]);
          }
        }
        slots.push(cur);
        const evalSlot = async (idx: number): Promise<string> => {
          const s = slots[idx];
          if (!s || s.length === 0) return '';
          const r = await this.evalExprTokens([...s, { type: 'EOF', value: '', col: 1 }], 0, lineNum);
          return asString(r.value);
        };
        const title = await evalSlot(0);
        const message = await evalSlot(1);
        const resultVarTok = slots[2]?.[0];
        const buttons: string[] = [];
        for (let b = 3; b < slots.length; b++) {
          const label = await evalSlot(b);
          if (label) buttons.push(label);
        }
        if (buttons.length === 0) buttons.push('OK');

        const choice = await this.dispatchDevice({
          kind: 'DIALOG_MESSAGE',
          title: title || 'Mensagem',
          message: message || 'Escolha uma opcao:',
          buttons,
        });
        if (resultVarTok?.type === 'IDENT') {
          this.setVar(resultVarTok.value, typeof choice === 'number' ? choice : 1);
        }
        return true;
      }

      // --- 2D Graphics & Touch (GR.*) ---
      case 'GR.OPEN': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const a = asNumber(args[0] ?? 255, lineNum);
        const r = asNumber(args[1] ?? 0, lineNum);
        const g = asNumber(args[2] ?? 0, lineNum);
        const b = asNumber(args[3] ?? 0, lineNum);
        const orient = asNumber(args[5] ?? 1, lineNum);
        this.grOpen = true;
        this.grBgColor = rgbaFromArgs(a, r, g, b);
        this.grObjects = [];
        this.grNextObjId = 1;
        await this.dispatchDevice({ kind: 'GR_OPEN', bgColor: this.grBgColor, orientation: orient });
        await this.renderCanvas();
        return true;
      }
      case 'GR.ORIENTATION': {
        this.interactiveMode = true;
        return true;
      }
      case 'GR.SCREEN': {
        const vars = this.parseVarNames(toks, 1);
        const dev = this.callbacks.getDeviceState ? this.callbacks.getDeviceState() : createDefaultDeviceLiveState();
        if (vars[0]) this.setVar(vars[0], dev.screen.width);
        if (vars[1]) this.setVar(vars[1], dev.screen.height);
        return true;
      }
      case 'GR.COLOR': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const a = asNumber(args[0] ?? 255, lineNum);
        const r = asNumber(args[1] ?? 255, lineNum);
        const g = asNumber(args[2] ?? 255, lineNum);
        const b = asNumber(args[3] ?? 255, lineNum);
        const style = args[4] !== undefined ? asNumber(args[4], lineNum) : 1;
        this.grColor = rgbaFromArgs(a, r, g, b);
        this.grFill = style !== 0;
        return true;
      }
      case 'GR.SET.STROKE': {
        const args = await this.parseArgList(toks, 1, lineNum);
        this.grStrokeWidth = Math.max(1, asNumber(args[0] ?? 4, lineNum));
        return true;
      }
      case 'GR.TEXT.SIZE': {
        const args = await this.parseArgList(toks, 1, lineNum);
        this.grFontSize = Math.max(8, asNumber(args[0] ?? 18, lineNum));
        return true;
      }
      case 'GR.POINT': {
        // GR.POINT ptrVar, x, y
        const ptrVar = toks[1]?.value;
        const args = await this.parseArgList(toks, 3, lineNum);
        const id = this.grNextObjId++;
        this.grObjects.push({
          id,
          kind: 'point',
          visible: true,
          color: this.grColor,
          strokeWidth: this.grStrokeWidth,
          fill: true,
          x: asNumber(args[0] ?? 0, lineNum),
          y: asNumber(args[1] ?? 0, lineNum),
        });
        if (ptrVar) this.setVar(ptrVar, id);
        return true;
      }
      case 'GR.CIRCLE': {
        // GR.CIRCLE ptrVar, x, y, r
        const ptrVar = toks[1]?.value;
        const args = await this.parseArgList(toks, 3, lineNum);
        const id = this.grNextObjId++;
        this.grObjects.push({
          id,
          kind: 'circle',
          visible: true,
          color: this.grColor,
          strokeWidth: this.grStrokeWidth,
          fill: this.grFill,
          x: asNumber(args[0] ?? 0, lineNum),
          y: asNumber(args[1] ?? 0, lineNum),
          r: Math.max(1, asNumber(args[2] ?? 10, lineNum)),
        });
        if (ptrVar) this.setVar(ptrVar, id);
        return true;
      }
      case 'GR.LINE': {
        const ptrVar = toks[1]?.value;
        const args = await this.parseArgList(toks, 3, lineNum);
        const id = this.grNextObjId++;
        this.grObjects.push({
          id,
          kind: 'line',
          visible: true,
          color: this.grColor,
          strokeWidth: this.grStrokeWidth,
          fill: false,
          x: asNumber(args[0] ?? 0, lineNum),
          y: asNumber(args[1] ?? 0, lineNum),
          x2: asNumber(args[2] ?? 0, lineNum),
          y2: asNumber(args[3] ?? 0, lineNum),
        });
        if (ptrVar) this.setVar(ptrVar, id);
        return true;
      }
      case 'GR.RECT': {
        const ptrVar = toks[1]?.value;
        const args = await this.parseArgList(toks, 3, lineNum);
        const id = this.grNextObjId++;
        this.grObjects.push({
          id,
          kind: 'rect',
          visible: true,
          color: this.grColor,
          strokeWidth: this.grStrokeWidth,
          fill: this.grFill,
          x: asNumber(args[0] ?? 0, lineNum),
          y: asNumber(args[1] ?? 0, lineNum),
          x2: asNumber(args[2] ?? 50, lineNum),
          y2: asNumber(args[3] ?? 50, lineNum),
        });
        if (ptrVar) this.setVar(ptrVar, id);
        return true;
      }
      case 'GR.TEXT.DRAW': {
        const ptrVar = toks[1]?.value;
        const args = await this.parseArgList(toks, 3, lineNum);
        const id = this.grNextObjId++;
        this.grObjects.push({
          id,
          kind: 'text',
          visible: true,
          color: this.grColor,
          strokeWidth: this.grStrokeWidth,
          fill: true,
          x: asNumber(args[0] ?? 0, lineNum),
          y: asNumber(args[1] ?? 0, lineNum),
          text: asString(args[2] ?? ''),
          fontSize: this.grFontSize,
        });
        if (ptrVar) this.setVar(ptrVar, id);
        return true;
      }
      case 'GR.HIDE':
      case 'GR.SHOW': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const targetId = Math.trunc(asNumber(args[0] ?? -1, lineNum));
        const obj = this.grObjects.find((o) => o.id === targetId);
        if (obj) obj.visible = head === 'GR.SHOW';
        return true;
      }
      case 'GR.CLS': {
        this.grObjects = [];
        await this.renderCanvas();
        return true;
      }
      case 'GR.RENDER': {
        await this.renderCanvas();
        return true;
      }
      case 'GR.CLOSE': {
        this.grOpen = false;
        this.grObjects = [];
        await this.dispatchDevice({ kind: 'GR_CLOSE' });
        return true;
      }
      case 'GR.TOUCH': {
        // GR.TOUCH touchedVar, xVar, yVar
        const vars = this.parseVarNames(toks, 1);
        this.interactiveMode = true;
        const dev = this.callbacks.getDeviceState ? this.callbacks.getDeviceState() : createDefaultDeviceLiveState();
        if (vars[0]) this.setVar(vars[0], dev.touch.touched ? 1 : 0);
        if (vars[1]) this.setVar(vars[1], dev.touch.x);
        if (vars[2]) this.setVar(vars[2], dev.touch.y);
        if (!dev.touch.touched) {
          await sleepMs(16);
        }
        return true;
      }

      // --- Sensors (SENSORS.*) ---
      case 'SENSORS.LIST': {
        const vars = this.parseVarNames(toks, 1);
        const arrName = vars[0];
        if (!arrName) throw new BasicSyntaxError('Vetor esperado em SENSORS.LIST s$[]', lineNum, 1);
        const sensorNames = [
          'Accelerometer, Type = 1',
          'Magnetic Field, Type = 2',
          'Orientation, Type = 3',
          'Gyroscope, Type = 4',
          'Light Sensor, Type = 5',
          'Proximity Sensor, Type = 8',
        ];
        const data = new Map<string, BasicVal>();
        sensorNames.forEach((s, idx) => data.set(String(idx + 1), s));
        this.setArray(arrName, {
          dims: [sensorNames.length],
          data,
          isString: true,
          length: sensorNames.length,
        });
        return true;
      }
      case 'SENSORS.OPEN': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const sensorType = Math.trunc(asNumber(args[0] ?? 1, lineNum));
        await this.dispatchDevice({ kind: 'SENSORS_OPEN', sensorType });
        return true;
      }
      case 'SENSORS.READ': {
        // SENSORS.READ type, xVar, yVar, zVar
        const typeRes = await this.evalExprTokens(toks, 1, lineNum);
        const sensorType = Math.trunc(asNumber(typeRes.value, lineNum));
        const vars = this.parseVarNames(toks, typeRes.next);
        this.interactiveMode = true;
        const dev = this.callbacks.getDeviceState ? this.callbacks.getDeviceState() : createDefaultDeviceLiveState();
        if (sensorType === 5) {
          if (vars[0]) this.setVar(vars[0], dev.sensors.light);
          if (vars[1]) this.setVar(vars[1], 0);
          if (vars[2]) this.setVar(vars[2], 0);
        } else if (sensorType === 8) {
          if (vars[0]) this.setVar(vars[0], dev.sensors.proximity);
          if (vars[1]) this.setVar(vars[1], 0);
          if (vars[2]) this.setVar(vars[2], 0);
        } else {
          if (vars[0]) this.setVar(vars[0], dev.sensors.accel.x);
          if (vars[1]) this.setVar(vars[1], dev.sensors.accel.y);
          if (vars[2]) this.setVar(vars[2], dev.sensors.accel.z);
        }
        return true;
      }
      case 'SENSORS.CLOSE': {
        await this.dispatchDevice({ kind: 'SENSORS_CLOSE' });
        return true;
      }

      // --- GPS (GPS.*) ---
      case 'GPS.OPEN': {
        await this.dispatchDevice({ kind: 'GPS_OPEN' });
        return true;
      }
      case 'GPS.LATITUDE': {
        const vars = this.parseVarNames(toks, 1);
        const dev = this.callbacks.getDeviceState ? this.callbacks.getDeviceState() : createDefaultDeviceLiveState();
        if (vars[0]) this.setVar(vars[0], dev.gps.latitude);
        return true;
      }
      case 'GPS.LONGITUDE': {
        const vars = this.parseVarNames(toks, 1);
        const dev = this.callbacks.getDeviceState ? this.callbacks.getDeviceState() : createDefaultDeviceLiveState();
        if (vars[0]) this.setVar(vars[0], dev.gps.longitude);
        return true;
      }
      case 'GPS.SPEED': {
        const vars = this.parseVarNames(toks, 1);
        const dev = this.callbacks.getDeviceState ? this.callbacks.getDeviceState() : createDefaultDeviceLiveState();
        if (vars[0]) this.setVar(vars[0], dev.gps.speed);
        return true;
      }
      case 'GPS.CLOSE': {
        await this.dispatchDevice({ kind: 'GPS_CLOSE' });
        return true;
      }

      // --- Safe Simulated SMS & Phone (SMS.*, PHONE.*) ---
      case 'SMS.SEND': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const number = asString(args[0] ?? '');
        const message = asString(args[1] ?? '');
        this.emitStdout(`[SMS SIMULADO -> ${number}] ${message}\n`);
        await this.dispatchDevice({ kind: 'SMS_SEND', number, message });
        return true;
      }
      case 'SMS.RCV.INIT': {
        await this.dispatchDevice({ kind: 'SMS_RCV_INIT' });
        return true;
      }
      case 'SMS.RCV.NEXT': {
        const vars = this.parseVarNames(toks, 1);
        this.interactiveMode = true;
        const msg = this.callbacks.consumeSms ? this.callbacks.consumeSms() : '@';
        if (vars[0]) this.setVar(vars[0], msg);
        return true;
      }
      case 'PHONE.CALL': {
        const args = await this.parseArgList(toks, 1, lineNum);
        const number = asString(args[0] ?? '');
        this.emitStdout(`[CHAMADA SIMULADA] Discando alerta para ${number}\n`);
        await this.dispatchDevice({ kind: 'PHONE_CALL', number });
        return true;
      }

      default:
        return false;
    }
  }

  private async renderCanvas(): Promise<void> {
    if (!this.grOpen) return;
    const dev = this.callbacks.getDeviceState ? this.callbacks.getDeviceState() : createDefaultDeviceLiveState();
    // Cap objects to prevent runaway memory in drawing loops
    if (this.grObjects.length > 4000) {
      this.grObjects = this.grObjects.slice(-3000);
    }
    await this.dispatchDevice({
      kind: 'GR_RENDER',
      scene: {
        width: dev.screen.width,
        height: dev.screen.height,
        bgColor: this.grBgColor,
        objects: this.grObjects.map((o) => ({ ...o })),
      },
    });
  }

  private async parseCallArgs(toks: Token[], startPos: number, lineNum: number): Promise<BasicVal[]> {
    const args: BasicVal[] = [];
    let p = startPos;
    const hasParens = toks[p]?.type === 'LPAREN';
    if (hasParens) p++;
    while (toks[p] && toks[p].type !== 'EOF' && (!hasParens || toks[p].type !== 'RPAREN')) {
      const res = await this.evalExprTokens(toks, p, lineNum);
      args.push(res.value);
      p = res.next;
      if (toks[p]?.type === 'COMMA') p++;
      else break;
    }
    return args;
  }

  private async execPrint(toks: Token[], start: number, lineNum: number): Promise<void> {
    let p = start;
    let out = '';
    let trailingSep = false;
    while (toks[p] && toks[p].type !== 'EOF') {
      if (toks[p].type === 'SEMI') {
        trailingSep = true;
        p++;
        continue;
      }
      if (toks[p].type === 'COMMA') {
        trailingSep = true;
        out += '\t';
        p++;
        continue;
      }
      trailingSep = false;
      const res = await this.evalExprTokens(toks, p, lineNum);
      out += asString(res.value);
      p = res.next;
    }
    this.emitStdout(trailingSep ? out : `${out}\n`);
  }

  private async execDim(toks: Token[], lineNum: number): Promise<void> {
    let p = 1;
    while (toks[p] && toks[p].type !== 'EOF') {
      const nameTok = toks[p++];
      if (!nameTok || nameTok.type !== 'IDENT') {
        throw new BasicSyntaxError('Nome de variavel esperado apos DIM', lineNum, nameTok?.col ?? 1);
      }
      const key = nameTok.value.toUpperCase();
      if (toks[p]?.type === 'LPAREN' || toks[p]?.type === 'LBRACKET') {
        const closeType = toks[p].type === 'LPAREN' ? 'RPAREN' : 'RBRACKET';
        p++;
        const dims: number[] = [];
        while (toks[p] && toks[p].type !== closeType && toks[p].type !== 'EOF') {
          const res = await this.evalExprTokens(toks, p, lineNum);
          const d = Math.trunc(asNumber(res.value, lineNum));
          if (d < 0 || d > 50_000) {
            throw new BasicRuntimeError(`Tamanho de array invalido em DIM ${key}(${d})`, lineNum);
          }
          dims.push(d);
          p = res.next;
          if (toks[p]?.type === 'COMMA') p++;
        }
        if (toks[p]?.type !== closeType) {
          throw new BasicSyntaxError('Fechamento de parentese/colchete esperado em DIM', lineNum, nameTok.col);
        }
        p++;
        this.setArray(key, {
          dims,
          data: new Map(),
          isString: key.endsWith('$'),
          length: dims[0] ?? 0,
        });
      } else {
        this.setVar(key, defaultForName(key));
      }
      if (toks[p]?.type === 'IDENT' && toks[p].value.toUpperCase() === 'AS') {
        p += 2;
      }
      if (toks[p]?.type === 'COMMA') p++;
    }
  }

  private async execAssign(toks: Token[], start: number, lineNum: number): Promise<void> {
    const nameTok = toks[start];
    if (!nameTok || nameTok.type !== 'IDENT') {
      throw new BasicSyntaxError('Variavel esperada na atribuicao', lineNum, nameTok?.col ?? 1);
    }
    const key = nameTok.value.toUpperCase();
    let p = start + 1;
    let indices: number[] | null = null;
    if (toks[p]?.type === 'LPAREN' || toks[p]?.type === 'LBRACKET') {
      const closeType = toks[p].type === 'LPAREN' ? 'RPAREN' : 'RBRACKET';
      p++;
      indices = [];
      while (toks[p] && toks[p].type !== closeType && toks[p].type !== 'EOF') {
        const r = await this.evalExprTokens(toks, p, lineNum);
        indices.push(Math.trunc(asNumber(r.value, lineNum)));
        p = r.next;
        if (toks[p]?.type === 'COMMA') p++;
      }
      if (toks[p]?.type !== closeType) {
        throw new BasicSyntaxError('Fechamento esperado no indice do array', lineNum, nameTok.col);
      }
      p++;
    }
    if (toks[p]?.type !== 'OP' || toks[p].value !== '=') {
      throw new BasicSyntaxError(`"=" esperado apos "${nameTok.value}"`, lineNum, toks[p]?.col ?? 1);
    }
    p++;
    const { value } = await this.evalExprTokens(toks, p, lineNum);
    if (indices) {
      const arr = this.getArray(key);
      if (!arr) {
        throw new BasicRuntimeError(`Array "${nameTok.value}" nao declarado com DIM`, lineNum);
      }
      for (let k = 0; k < arr.dims.length; k++) {
        if (indices[k] < 0 || indices[k] > arr.dims[k]) {
          throw new BasicRuntimeError(`Indice fora dos limites em ${nameTok.value}(${indices.join(',')})`, lineNum);
        }
      }
      arr.data.set(indices.join(','), value);
    } else {
      this.setVar(key, value);
    }
  }

  private async execFor(pc: number, toks: Token[], lineNum: number): Promise<number> {
    const varTok = toks[1];
    if (!varTok || varTok.type !== 'IDENT' || toks[2]?.value !== '=') {
      throw new BasicSyntaxError('Sintaxe esperada: FOR i = inicio TO fim [STEP passo]', lineNum, 1);
    }
    const varName = varTok.value.toUpperCase();
    const startRes = await this.evalExprTokens(toks, 3, lineNum);
    let p = startRes.next;
    if (!toks[p] || toks[p].value.toUpperCase() !== 'TO') {
      throw new BasicSyntaxError('Palavra-chave TO esperada no laco FOR', lineNum, toks[p]?.col ?? 1);
    }
    p++;
    const endRes = await this.evalExprTokens(toks, p, lineNum);
    p = endRes.next;
    let stepVal = 1;
    if (toks[p]?.type === 'IDENT' && toks[p].value.toUpperCase() === 'STEP') {
      const stepRes = await this.evalExprTokens(toks, p + 1, lineNum);
      stepVal = asNumber(stepRes.value, lineNum);
      if (stepVal === 0) throw new BasicRuntimeError('STEP nao pode ser zero em FOR', lineNum);
    }
    const startVal = asNumber(startRes.value, lineNum);
    const endVal = asNumber(endRes.value, lineNum);
    this.setVar(varName, startVal);

    const enter = stepVal > 0 ? startVal <= endVal : startVal >= endVal;
    if (!enter) {
      const nextIdx = this.findMatchingBlock(pc + 1, ['FOR'], [['NEXT']]);
      if (nextIdx === -1) throw new BasicSyntaxError('Faltando NEXT para FOR', lineNum, 1);
      return nextIdx + 1;
    }
    this.currentFrame().forStack.push({ varName, endVal, stepVal, lineIdx: pc });
    return pc + 1;
  }

  private execNext(pc: number, lineNum: number): number {
    const stack = this.currentFrame().forStack;
    if (stack.length === 0) throw new BasicSyntaxError('NEXT sem FOR correspondente', lineNum, 1);
    const top = stack[stack.length - 1];
    const nextVal = asNumber(this.getVar(top.varName), lineNum) + top.stepVal;
    this.setVar(top.varName, nextVal);
    const keepGoing = top.stepVal > 0 ? nextVal <= top.endVal : nextVal >= top.endVal;
    if (keepGoing) {
      return top.lineIdx + 1;
    }
    stack.pop();
    return pc + 1;
  }

  private async execIf(pc: number, toks: Token[], lineNum: number, endIdx: number): Promise<number> {
    const thenIdx = toks.findIndex((tk) => tk.type === 'IDENT' && tk.value.toUpperCase() === 'THEN');
    const condEnd = thenIdx === -1 ? toks.length - 1 : thenIdx;
    const condTokens = [...toks.slice(1, condEnd), { type: 'EOF' as const, value: '', col: 1 }];
    const { value } = await this.evalExprTokens(condTokens, 0, lineNum);
    const cond = asBool(value);

    // Single-line IF cond THEN stmt [ELSE stmt]
    if (thenIdx !== -1 && toks[thenIdx + 1] && toks[thenIdx + 1].type !== 'EOF') {
      const elsePos = toks.findIndex(
        (tk, idx) => idx > thenIdx && tk.type === 'IDENT' && tk.value.toUpperCase() === 'ELSE'
      );
      const branchToks = cond
        ? toks.slice(thenIdx + 1, elsePos === -1 ? toks.length : elsePos)
        : elsePos !== -1
          ? toks.slice(elsePos + 1)
          : [];
      if (branchToks.length > 0 && branchToks[0].type !== 'EOF') {
        const eofTok: Token = { type: 'EOF', value: '', col: 1 };
        const fullBranch = branchToks[branchToks.length - 1].type === 'EOF' ? branchToks : [...branchToks, eofTok];
        if (fullBranch[0].type === 'NUMBER' && this.labels.has(fullBranch[0].value)) {
          return this.labels.get(fullBranch[0].value)!;
        }
        const saved = this.lines[pc];
        this.lines[pc] = { lineNum, tokens: fullBranch };
        try {
          const nextPc = await this.execStatementAsync(pc, endIdx);
          return nextPc === pc + 1 ? pc + 1 : nextPc;
        } finally {
          this.lines[pc] = saved;
        }
      }
      return pc + 1;
    }

    // Multi-line IF cond [THEN] ... [ELSEIF] ... [ELSE] ... END IF / ENDIF
    const branches = this.findIfBranch(pc);
    if (cond) return pc + 1;
    for (const ei of branches.elseIfIndices) {
      const eToks = this.lines[ei].tokens;
      const eStart = eToks[0].value.toUpperCase() === 'ELSEIF' ? 1 : 2;
      const eThen = eToks.findIndex((tk) => tk.type === 'IDENT' && tk.value.toUpperCase() === 'THEN');
      const eEnd = eThen === -1 ? eToks.length - 1 : eThen;
      const eCondToks = [...eToks.slice(eStart, eEnd), { type: 'EOF' as const, value: '', col: 1 }];
      const res = await this.evalExprTokens(eCondToks, 0, this.lines[ei].lineNum);
      if (asBool(res.value)) return ei + 1;
    }
    if (branches.elseIdx !== -1) return branches.elseIdx + 1;
    return branches.endIfIdx + 1;
  }

  private async execInputAsync(toks: Token[], lineNum: number): Promise<void> {
    // Supports:
    //   INPUT var
    //   INPUT "prompt", var1, var2
    //   INPUT "Quanto e " + A$ + " x " + B$ + " ?", resposta [, defaultVal]
    //   INPUT "", A$
    this.interactiveMode = true;
    let prompt = '';
    const vars: string[] = [];

    // Split top-level comma/semicolon segments after INPUT
    const segments: Token[][] = [];
    let cur: Token[] = [];
    let depth = 0;
    for (let i = 1; i < toks.length - 1; i++) {
      const t = toks[i];
      if (t.type === 'LPAREN' || t.type === 'LBRACKET') depth++;
      if (t.type === 'RPAREN' || t.type === 'RBRACKET') depth = Math.max(0, depth - 1);
      if (depth === 0 && (t.type === 'COMMA' || t.type === 'SEMI')) {
        segments.push(cur);
        cur = [];
      } else {
        cur.push(t);
      }
    }
    if (cur.length > 0) segments.push(cur);

    if (segments.length === 0) {
      throw new BasicSyntaxError('INPUT requer pelo menos uma variavel', lineNum, 1);
    }

    let varStartSeg = 0;
    // If there are >= 2 segments and first segment is a string literal or expression (not a bare var followed by another var unless string/expr)
    if (segments.length >= 2) {
      const first = segments[0];
      const isBareVar = first.length === 1 && first[0].type === 'IDENT';
      if (!isBareVar || first[0].value.endsWith('$')) {
        // Check if it looks like a prompt expression (STRING or expression with + or multiple tokens)
        if (!isBareVar) {
          const evalPrompt = await this.evalExprTokens(
            [...first, { type: 'EOF', value: '', col: 1 }],
            0,
            lineNum
          );
          prompt = asString(evalPrompt.value);
          varStartSeg = 1;
        }
      }
    }

    for (let s = varStartSeg; s < segments.length; s++) {
      const seg = segments[s];
      if (seg.length === 1 && seg[0].type === 'IDENT') {
        vars.push(seg[0].value.toUpperCase());
      } else if (vars.length > 0) {
        // Optional 3rd argument in RFO BASIC! is default value — ignore safely
        break;
      } else {
        throw new BasicSyntaxError('Variavel esperada em INPUT', lineNum, seg[0]?.col ?? 1);
      }
    }

    if (vars.length === 0) {
      throw new BasicSyntaxError('INPUT requer pelo menos uma variavel', lineNum, 1);
    }

    const pausedAt = Date.now();
    if (prompt) this.emitStdout(prompt.endsWith(' ') ? prompt : `${prompt} `);
    const raw = await this.callbacks.onRequestStdin(prompt || 'Digite sua resposta:');
    this.startTime += Date.now() - pausedAt;

    const parts = vars.length === 1 ? [raw] : raw.split(',').map((s) => s.trim());
    vars.forEach((v, idx) => {
      const piece = parts[idx] ?? '';
      if (v.endsWith('$')) {
        this.setVar(v, piece);
      } else {
        const n = Number(piece.replace(',', '.'));
        this.setVar(v, Number.isNaN(n) ? 0 : n);
      }
    });
  }

  async run(code: string): Promise<EngineExecutionResult> {
    this.startTime = Date.now();
    const diagnostics: Diagnostic[] = [];
    const dialectTag =
      this.dialect === 'rfo-android'
        ? 'RFO BASIC! Android'
        : this.dialect === 'classic-pc'
          ? 'BASIC Classico PC'
          : 'BASIC Hibrido (PC + RFO Android)';
    const engineLabel = `Theodoro ${dialectTag} (Local Offline)`;

    try {
      this.parseSource(code);
      await this.execRangeAsync(0, this.lines.length);
      return {
        status: 'ok',
        exitCode: 0,
        durationMs: Date.now() - this.startTime,
        engineLabel,
        stdout: this.stdoutBuf,
        stderr: this.stderrBuf,
        diagnostics,
      };
    } catch (err) {
      if (err instanceof BasicStopSignal) {
        return {
          status: 'ok',
          exitCode: 0,
          durationMs: Date.now() - this.startTime,
          engineLabel,
          stdout: this.stdoutBuf,
          stderr: this.stderrBuf,
          diagnostics,
        };
      }
      if (err instanceof BasicSyntaxError) {
        const msg = `Erro de sintaxe BASIC (linha ${err.line}, col ${err.column}): ${err.message}\n`;
        this.stderrBuf += msg;
        this.callbacks.onStderr(msg);
        diagnostics.push({ line: err.line, column: err.column, message: err.message, severity: 'error' });
      } else if (err instanceof BasicRuntimeError) {
        const msg = `Erro de execucao BASIC (linha ${err.line}): ${err.message}\n`;
        this.stderrBuf += msg;
        this.callbacks.onStderr(msg);
        diagnostics.push({ line: err.line, column: 1, message: err.message, severity: 'error' });
      } else {
        const msg = `Erro inesperado BASIC: ${err instanceof Error ? err.message : String(err)}\n`;
        this.stderrBuf += msg;
        this.callbacks.onStderr(msg);
        diagnostics.push({ line: 1, column: 1, message: msg.trim(), severity: 'error' });
      }
      return {
        status: this.stderrBuf.includes('Tempo limite') ? 'timeout' : 'error',
        exitCode: 1,
        durationMs: Date.now() - this.startTime,
        engineLabel,
        stdout: this.stdoutBuf,
        stderr: this.stderrBuf,
        diagnostics,
      };
    }
  }
}

export async function runBasicCode(
  code: string,
  callbacks: EngineCallbacks,
  limits: Partial<EngineLimits> = {},
  dialect: BasicDialect = 'hybrid'
): Promise<EngineExecutionResult> {
  const merged = { ...DEFAULT_ENGINE_LIMITS, ...limits };
  const interpreter = new BasicInterpreter(merged, callbacks, dialect);
  return interpreter.run(code);
}

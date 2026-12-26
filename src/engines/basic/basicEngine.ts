import type { Diagnostic } from '../../types/lab';
import {
  DEFAULT_ENGINE_LIMITS,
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
  type: 'NUMBER' | 'STRING' | 'IDENT' | 'OP' | 'LPAREN' | 'RPAREN' | 'COMMA' | 'SEMI' | 'COLON' | 'EOF';
  value: string;
  col: number;
}

function tokenizeLine(raw: string, lineNum: number): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = raw.length;
  while (i < n) {
    const ch = raw[i];
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      i++;
      continue;
    }
    if (ch === "'") break; // comment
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
      while (i < n && /[A-Za-z0-9_$%#!]/.test(raw[i])) {
        id += raw[i++];
      }
      if (id.toUpperCase() === 'REM' && tokens.length === 0) {
        break;
      }
      tokens.push({ type: 'IDENT', value: id, col });
      continue;
    }

    if (ch === '(') { tokens.push({ type: 'LPAREN', value: '(', col }); i++; continue; }
    if (ch === ')') { tokens.push({ type: 'RPAREN', value: ')', col }); i++; continue; }
    if (ch === ',') { tokens.push({ type: 'COMMA', value: ',', col }); i++; continue; }
    if (ch === ';') { tokens.push({ type: 'SEMI', value: ';', col }); i++; continue; }
    if (ch === ':') { tokens.push({ type: 'COLON', value: ':', col }); i++; continue; }

    const two = raw.slice(i, i + 2);
    if (two === '<=' || two === '>=' || two === '<>' || two === '!=') {
      tokens.push({ type: 'OP', value: two === '!=' ? '<>' : two, col });
      i += 2;
      continue;
    }
    if ('+-*/^=<>\\'.includes(ch)) {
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
  kind: 'SUB' | 'FUNCTION';
  name: string;
  params: string[];
  startIdx: number;
  endIdx: number;
}

interface Frame {
  vars: Map<string, BasicVal>;
  arrays: Map<string, { dims: number[]; data: Map<string, BasicVal>; isString: boolean }>;
  forStack: Array<{ varName: string; endVal: number; stepVal: number; lineIdx: number }>;
  whileStack: Array<{ lineIdx: number }>;
  doStack: Array<{ lineIdx: number }>;
  gosubStack: number[];
  returnName?: string;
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

class BasicInterpreter {
  private lines: ParsedLine[] = [];
  private labels = new Map<string, number>();
  private procs = new Map<string, ProcDef>();
  private globalFrame: Frame;
  private callStack: Frame[] = [];
  private steps = 0;
  private startTime = Date.now();
  private limits: EngineLimits;
  private callbacks: EngineCallbacks;
  private outBytes = 0;
  private outLines = 0;
  private outTruncated = false;
  private stdoutBuf = '';
  private stderrBuf = '';

  constructor(limits: EngineLimits, callbacks: EngineCallbacks) {
    this.limits = limits;
    this.callbacks = callbacks;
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
    this.steps++;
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
    for (let i = 0; i < rawLines.length; i++) {
      const lineNum = i + 1;
      const tokens = tokenizeLine(rawLines[i], lineNum);
      if (tokens.length <= 1) continue; // empty or comment

      let label: string | undefined;
      let startTok = 0;

      // Classic numeric line number: 10 PRINT "HI"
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

    // Index SUB / FUNCTION declarations and validate block matching
    let i = 0;
    while (i < this.lines.length) {
      const toks = this.lines[i].tokens;
      const head = toks[0]?.type === 'IDENT' ? toks[0].value.toUpperCase() : '';
      if (head === 'SUB' || head === 'FUNCTION') {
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
                p += 2; // skip AS Type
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
        // Find matching END SUB / END FUNCTION
        let endIdx = -1;
        for (let j = i + 1; j < this.lines.length; j++) {
          const jt = this.lines[j].tokens;
          if (
            jt[0]?.type === 'IDENT' &&
            jt[0].value.toUpperCase() === 'END' &&
            jt[1]?.type === 'IDENT' &&
            jt[1].value.toUpperCase() === kind
          ) {
            endIdx = j;
            break;
          }
        }
        if (endIdx === -1) {
          throw new BasicSyntaxError(`Faltando END ${kind} para "${name}"`, this.lines[i].lineNum, 1);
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
    const frame = this.currentFrame();
    frame.vars.set(key, val);
  }

  private getArray(name: string) {
    const key = name.toUpperCase();
    const frame = this.currentFrame();
    return frame.arrays.get(key) ?? this.globalFrame.arrays.get(key);
  }

  private evalExprTokens(tokens: Token[], start: number, lineNum: number): { value: BasicVal; next: number } {
    let pos = start;
    const peek = () => tokens[pos] ?? { type: 'EOF', value: '', col: 1 };
    const next = () => tokens[pos++];

    const parseOr = (): BasicVal => {
      let left = parseAnd();
      while (peek().type === 'IDENT' && peek().value.toUpperCase() === 'OR') {
        next();
        const right = parseAnd();
        left = asBool(left) || asBool(right);
      }
      return left;
    };

    const parseAnd = (): BasicVal => {
      let left = parseNot();
      while (peek().type === 'IDENT' && peek().value.toUpperCase() === 'AND') {
        next();
        const right = parseNot();
        left = asBool(left) && asBool(right);
      }
      return left;
    };

    const parseNot = (): BasicVal => {
      if (peek().type === 'IDENT' && peek().value.toUpperCase() === 'NOT') {
        next();
        return !asBool(parseNot());
      }
      return parseCompare();
    };

    const parseCompare = (): BasicVal => {
      let left = parseAdd();
      while (peek().type === 'OP' && ['=', '<>', '<', '<=', '>', '>='].includes(peek().value)) {
        const op = next().value;
        const right = parseAdd();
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

    const parseAdd = (): BasicVal => {
      let left = parseMul();
      while (peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
        const op = next().value;
        const right = parseMul();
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

    const parseMul = (): BasicVal => {
      let left = parsePow();
      while (
        (peek().type === 'OP' && (peek().value === '*' || peek().value === '/' || peek().value === '\\')) ||
        (peek().type === 'IDENT' && peek().value.toUpperCase() === 'MOD')
      ) {
        const opTok = next();
        const op = opTok.value.toUpperCase();
        const right = parsePow();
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

    const parsePow = (): BasicVal => {
      const left = parseUnary();
      if (peek().type === 'OP' && peek().value === '^') {
        next();
        const right = parsePow();
        return Math.pow(asNumber(left, lineNum), asNumber(right, lineNum));
      }
      return left;
    };

    const parseUnary = (): BasicVal => {
      if (peek().type === 'OP' && peek().value === '-') {
        next();
        return -asNumber(parseUnary(), lineNum);
      }
      if (peek().type === 'OP' && peek().value === '+') {
        next();
        return +asNumber(parseUnary(), lineNum);
      }
      return parsePrimary();
    };

    const parsePrimary = (): BasicVal => {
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
        const val = parseOr();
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

        if (peek().type === 'LPAREN') {
          next();
          const args: BasicVal[] = [];
          if (peek().type !== 'RPAREN') {
            args.push(parseOr());
            while (peek().type === 'COMMA') {
              next();
              args.push(parseOr());
            }
          }
          if (peek().type !== 'RPAREN') {
            throw new BasicSyntaxError(`")" esperado na chamada ${tok.value}`, lineNum, peek().col);
          }
          next();

          // Check array access first
          const arr = this.getArray(upper);
          if (arr) {
            const idxs = args.map((a) => Math.trunc(asNumber(a, lineNum)));
            for (let k = 0; k < arr.dims.length; k++) {
              if (idxs[k] < 0 || idxs[k] > arr.dims[k]) {
                throw new BasicRuntimeError(
                  `Indice fora dos limites em ${tok.value}(${idxs.join(',')})`,
                  lineNum
                );
              }
            }
            const key = idxs.join(',');
            return arr.data.has(key) ? arr.data.get(key)! : arr.isString ? '' : 0;
          }

          // Check builtin function
          const builtin = this.callBuiltin(upper, args, lineNum);
          if (builtin !== undefined) return builtin;

          // Check user-defined FUNCTION
          const proc = this.procs.get(upper);
          if (proc && proc.kind === 'FUNCTION') {
            return this.callFunctionSync(proc, args, lineNum);
          }

          throw new BasicRuntimeError(`Funcao ou array nao definido: "${tok.value}"`, lineNum);
        }

        if (upper === 'RND') return Math.random();
        return this.getVar(upper);
      }

      throw new BasicSyntaxError(`Expressao inesperada perto de "${tok.value || 'fim da linha'}"`, lineNum, tok.col);
    };

    const value = parseOr();
    return { value, next: pos };
  }

  private callBuiltin(name: string, args: BasicVal[], line: number): BasicVal | undefined {
    const num = (i: number) => asNumber(args[i] ?? 0, line);
    const str = (i: number) => asString(args[i] ?? '');
    switch (name) {
      case 'ABS': return Math.abs(num(0));
      case 'INT': return Math.floor(num(0));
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
      case 'UCASE$': return str(0).toUpperCase();
      case 'LCASE$': return str(0).toLowerCase();
      case 'TRIM$': return str(0).trim();
      case 'STR$': return String(args[0] ?? '');
      case 'VAL': return Number(str(0)) || 0;
      case 'ASC': return str(0).charCodeAt(0) || 0;
      case 'CHR$': return String.fromCharCode(Math.trunc(num(0)));
      case 'INSTR': {
        const hay = str(0);
        const needle = str(1);
        const pos = hay.indexOf(needle);
        return pos >= 0 ? pos + 1 : 0;
      }
      case 'TAB': return ' '.repeat(Math.max(0, Math.min(80, Math.trunc(num(0)))));
      default:
        return undefined;
    }
  }

  private callFunctionSync(proc: ProcDef, args: BasicVal[], callLine: number): BasicVal {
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
      this.execRangeSync(proc.startIdx, proc.endIdx);
      return frame.vars.get(proc.name) ?? defaultForName(proc.name);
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
        // Ignore single-line IF ... THEN <stmt>
        if (w0 === 'IF') {
          const thenIdx = t.findIndex((tk) => tk.type === 'IDENT' && tk.value.toUpperCase() === 'THEN');
          if (thenIdx !== -1 && t[thenIdx + 1] && t[thenIdx + 1].type !== 'EOF') {
            continue;
          }
        }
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
        const thenIdx = t.findIndex((tk) => tk.type === 'IDENT' && tk.value.toUpperCase() === 'THEN');
        if (thenIdx !== -1 && (!t[thenIdx + 1] || t[thenIdx + 1].type === 'EOF')) {
          depth++;
        }
      } else if ((w0 === 'END' && w1 === 'IF') || w0 === 'ENDIF') {
        if (depth === 0) return { elseIfIndices, elseIdx, endIfIdx: i };
        depth--;
      } else if (depth === 0 && (w0 === 'ELSEIF' || (w0 === 'ELSE' && w1 === 'IF'))) {
        elseIfIndices.push(i);
      } else if (depth === 0 && w0 === 'ELSE') {
        elseIdx = i;
      }
    }
    throw new BasicSyntaxError('Faltando END IF correspondente', this.lines[startIdx].lineNum, 1);
  }

  private execRangeSync(startIdx: number, endIdx: number): void {
    let pc = startIdx;
    while (pc < endIdx) {
      pc = this.execStatementSync(pc, endIdx);
    }
  }

  private execStatementSync(pc: number, endIdx: number): number {
    const line = this.lines[pc];
    this.checkLimits(line.lineNum);
    const toks = line.tokens;
    if (!toks.length || toks[0].type === 'EOF') return pc + 1;
    const head = toks[0].type === 'IDENT' ? toks[0].value.toUpperCase() : '';

    if (head === 'SUB' || head === 'FUNCTION') {
      const proc = this.procs.get(toks[1]?.value.toUpperCase() ?? '');
      return proc ? proc.endIdx + 1 : pc + 1;
    }
    if (head === 'END') {
      const w1 = toks[1]?.type === 'IDENT' ? toks[1].value.toUpperCase() : '';
      if (w1 === 'IF' || w1 === 'SELECT') return pc + 1;
      if (w1 === 'SUB' || w1 === 'FUNCTION') return endIdx;
      throw new BasicStopSignal();
    }
    if (head === 'ENDIF' || head === 'STOP') {
      if (head === 'STOP') throw new BasicStopSignal();
      return pc + 1;
    }
    if (head === 'EXIT') {
      const what = toks[1]?.value.toUpperCase();
      if (what === 'FUNCTION' || what === 'SUB') return endIdx;
      if (what === 'FOR') {
        const frame = this.currentFrame();
        frame.forStack.pop();
        const nextIdx = this.findMatchingBlock(pc + 1, ['FOR'], [['NEXT']]);
        return nextIdx >= 0 ? nextIdx + 1 : pc + 1;
      }
      if (what === 'WHILE') {
        const frame = this.currentFrame();
        frame.whileStack.pop();
        const wendIdx = this.findMatchingBlock(pc + 1, ['WHILE'], [['WEND']]);
        return wendIdx >= 0 ? wendIdx + 1 : pc + 1;
      }
      if (what === 'DO') {
        const frame = this.currentFrame();
        frame.doStack.pop();
        const loopIdx = this.findMatchingBlock(pc + 1, ['DO'], [['LOOP']]);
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
        const { value } = this.evalExprTokens(toks, 1, line.lineNum);
        frame.vars.set(frame.returnName, value);
      }
      return endIdx;
    }
    if (head === 'PRINT' || head === '?') {
      this.execPrint(toks, 1, line.lineNum);
      return pc + 1;
    }
    if (head === 'DIM') {
      this.execDim(toks, line.lineNum);
      return pc + 1;
    }
    if (head === 'LET' || head === 'CONST') {
      this.execAssign(toks, 1, line.lineNum);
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
    if (head === 'FOR') {
      return this.execFor(pc, toks, line.lineNum);
    }
    if (head === 'NEXT') {
      return this.execNext(pc, line.lineNum);
    }
    if (head === 'WHILE') {
      const { value } = this.evalExprTokens(toks, 1, line.lineNum);
      if (asBool(value)) {
        this.currentFrame().whileStack.push({ lineIdx: pc });
        return pc + 1;
      }
      const wendIdx = this.findMatchingBlock(pc + 1, ['WHILE'], [['WEND']]);
      if (wendIdx === -1) throw new BasicSyntaxError('Faltando WEND para WHILE', line.lineNum, 1);
      return wendIdx + 1;
    }
    if (head === 'WEND') {
      const stack = this.currentFrame().whileStack;
      if (stack.length === 0) throw new BasicSyntaxError('WEND sem WHILE correspondente', line.lineNum, 1);
      const top = stack.pop()!;
      return top.lineIdx;
    }
    if (head === 'DO') {
      const condWord = toks[1]?.type === 'IDENT' ? toks[1].value.toUpperCase() : '';
      if (condWord === 'WHILE' || condWord === 'UNTIL') {
        const { value } = this.evalExprTokens(toks, 2, line.lineNum);
        const keep = condWord === 'WHILE' ? asBool(value) : !asBool(value);
        if (!keep) {
          const loopIdx = this.findMatchingBlock(pc + 1, ['DO'], [['LOOP']]);
          if (loopIdx === -1) throw new BasicSyntaxError('Faltando LOOP para DO', line.lineNum, 1);
          return loopIdx + 1;
        }
      }
      this.currentFrame().doStack.push({ lineIdx: pc });
      return pc + 1;
    }
    if (head === 'LOOP') {
      const stack = this.currentFrame().doStack;
      if (stack.length === 0) throw new BasicSyntaxError('LOOP sem DO correspondente', line.lineNum, 1);
      const top = stack.pop()!;
      const condWord = toks[1]?.type === 'IDENT' ? toks[1].value.toUpperCase() : '';
      if (condWord === 'WHILE' || condWord === 'UNTIL') {
        const { value } = this.evalExprTokens(toks, 2, line.lineNum);
        const repeat = condWord === 'WHILE' ? asBool(value) : !asBool(value);
        return repeat ? top.lineIdx : pc + 1;
      }
      return top.lineIdx;
    }
    if (head === 'IF') {
      return this.execIf(pc, toks, line.lineNum, endIdx);
    }
    if (head === 'ELSE' || head === 'ELSEIF') {
      // Jump to END IF of the enclosing IF block
      let depth = 0;
      for (let i = pc + 1; i < this.lines.length; i++) {
        const t = this.lines[i].tokens;
        const w0 = t[0]?.type === 'IDENT' ? t[0].value.toUpperCase() : '';
        const w1 = t[1]?.type === 'IDENT' ? t[1].value.toUpperCase() : '';
        if (w0 === 'IF') {
          const ti = t.findIndex((tk) => tk.type === 'IDENT' && tk.value.toUpperCase() === 'THEN');
          if (ti !== -1 && (!t[ti + 1] || t[ti + 1].type === 'EOF')) depth++;
        } else if ((w0 === 'END' && w1 === 'IF') || w0 === 'ENDIF') {
          if (depth === 0) return i + 1;
          depth--;
        }
      }
      return pc + 1;
    }
    if (head === 'CALL') {
      const subName = toks[1]?.value.toUpperCase();
      const proc = subName ? this.procs.get(subName) : undefined;
      if (!proc) throw new BasicRuntimeError(`SUB nao encontrada: "${subName ?? ''}"`, line.lineNum);
      const args = this.parseCallArgs(toks, 2, line.lineNum);
      this.callFunctionSync(proc, args, line.lineNum);
      return pc + 1;
    }
    // Direct SUB invocation without CALL
    if (head && this.procs.has(head) && toks[1]?.value !== '=') {
      const proc = this.procs.get(head)!;
      const args = this.parseCallArgs(toks, 1, line.lineNum);
      this.callFunctionSync(proc, args, line.lineNum);
      return pc + 1;
    }
    // Implicit assignment: x = expr OR arr(i) = expr
    if (toks[0].type === 'IDENT') {
      this.execAssign(toks, 0, line.lineNum);
      return pc + 1;
    }

    throw new BasicSyntaxError(`Comando desconhecido "${toks[0].value}"`, line.lineNum, toks[0].col);
  }

  private parseCallArgs(toks: Token[], startPos: number, lineNum: number): BasicVal[] {
    const args: BasicVal[] = [];
    let p = startPos;
    const hasParens = toks[p]?.type === 'LPAREN';
    if (hasParens) p++;
    while (toks[p] && toks[p].type !== 'EOF' && (!hasParens || toks[p].type !== 'RPAREN')) {
      const res = this.evalExprTokens(toks, p, lineNum);
      args.push(res.value);
      p = res.next;
      if (toks[p]?.type === 'COMMA') p++;
      else break;
    }
    return args;
  }

  private execPrint(toks: Token[], start: number, lineNum: number): void {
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
      const res = this.evalExprTokens(toks, p, lineNum);
      out += asString(res.value);
      p = res.next;
    }
    this.emitStdout(trailingSep ? out : `${out}\n`);
  }

  private execDim(toks: Token[], lineNum: number): void {
    let p = 1;
    while (toks[p] && toks[p].type !== 'EOF') {
      const nameTok = toks[p++];
      if (!nameTok || nameTok.type !== 'IDENT') {
        throw new BasicSyntaxError('Nome de variavel esperado apos DIM', lineNum, nameTok?.col ?? 1);
      }
      const key = nameTok.value.toUpperCase();
      if (toks[p]?.type === 'LPAREN') {
        p++;
        const dims: number[] = [];
        while (toks[p] && toks[p].type !== 'RPAREN' && toks[p].type !== 'EOF') {
          const res = this.evalExprTokens(toks, p, lineNum);
          const d = Math.trunc(asNumber(res.value, lineNum));
          if (d < 0 || d > 50_000) {
            throw new BasicRuntimeError(`Tamanho de array invalido em DIM ${key}(${d})`, lineNum);
          }
          dims.push(d);
          p = res.next;
          if (toks[p]?.type === 'COMMA') p++;
        }
        if (toks[p]?.type !== 'RPAREN') {
          throw new BasicSyntaxError('")" esperado em DIM', lineNum, nameTok.col);
        }
        p++;
        this.currentFrame().arrays.set(key, {
          dims,
          data: new Map(),
          isString: key.endsWith('$'),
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

  private execAssign(toks: Token[], start: number, lineNum: number): void {
    const nameTok = toks[start];
    if (!nameTok || nameTok.type !== 'IDENT') {
      throw new BasicSyntaxError('Variavel esperada na atribuicao', lineNum, nameTok?.col ?? 1);
    }
    const key = nameTok.value.toUpperCase();
    let p = start + 1;
    let indices: number[] | null = null;
    if (toks[p]?.type === 'LPAREN') {
      p++;
      indices = [];
      while (toks[p] && toks[p].type !== 'RPAREN' && toks[p].type !== 'EOF') {
        const r = this.evalExprTokens(toks, p, lineNum);
        indices.push(Math.trunc(asNumber(r.value, lineNum)));
        p = r.next;
        if (toks[p]?.type === 'COMMA') p++;
      }
      if (toks[p]?.type !== 'RPAREN') {
        throw new BasicSyntaxError('")" esperado no indice do array', lineNum, nameTok.col);
      }
      p++;
    }
    if (toks[p]?.type !== 'OP' || toks[p].value !== '=') {
      throw new BasicSyntaxError(`"=" esperado apos "${nameTok.value}"`, lineNum, toks[p]?.col ?? 1);
    }
    p++;
    const { value } = this.evalExprTokens(toks, p, lineNum);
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

  private execFor(pc: number, toks: Token[], lineNum: number): number {
    const varTok = toks[1];
    if (!varTok || varTok.type !== 'IDENT' || toks[2]?.value !== '=') {
      throw new BasicSyntaxError('Sintaxe esperada: FOR i = inicio TO fim [STEP passo]', lineNum, 1);
    }
    const varName = varTok.value.toUpperCase();
    const startRes = this.evalExprTokens(toks, 3, lineNum);
    let p = startRes.next;
    if (!toks[p] || toks[p].value.toUpperCase() !== 'TO') {
      throw new BasicSyntaxError('Palavra-chave TO esperada no laco FOR', lineNum, toks[p]?.col ?? 1);
    }
    p++;
    const endRes = this.evalExprTokens(toks, p, lineNum);
    p = endRes.next;
    let stepVal = 1;
    if (toks[p]?.type === 'IDENT' && toks[p].value.toUpperCase() === 'STEP') {
      const stepRes = this.evalExprTokens(toks, p + 1, lineNum);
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

  private execIf(pc: number, toks: Token[], lineNum: number, endIdx: number): number {
    const thenIdx = toks.findIndex((tk) => tk.type === 'IDENT' && tk.value.toUpperCase() === 'THEN');
    if (thenIdx === -1) {
      throw new BasicSyntaxError('Palavra-chave THEN esperada apos IF', lineNum, 1);
    }
    const condTokens = [...toks.slice(1, thenIdx), { type: 'EOF' as const, value: '', col: 1 }];
    const { value } = this.evalExprTokens(condTokens, 0, lineNum);
    const cond = asBool(value);

    // Single-line IF cond THEN stmt [ELSE stmt]
    if (toks[thenIdx + 1] && toks[thenIdx + 1].type !== 'EOF') {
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
          const nextPc = this.execStatementSync(pc, endIdx);
          return nextPc === pc + 1 ? pc + 1 : nextPc;
        } finally {
          this.lines[pc] = saved;
        }
      }
      return pc + 1;
    }

    // Multi-line IF ... ELSEIF ... ELSE ... END IF
    const branches = this.findIfBranch(pc);
    if (cond) return pc + 1;
    for (const ei of branches.elseIfIndices) {
      const eToks = this.lines[ei].tokens;
      const eStart = eToks[0].value.toUpperCase() === 'ELSEIF' ? 1 : 2;
      const eThen = eToks.findIndex((tk) => tk.type === 'IDENT' && tk.value.toUpperCase() === 'THEN');
      if (eThen === -1) throw new BasicSyntaxError('THEN esperado apos ELSEIF', this.lines[ei].lineNum, 1);
      const eCondToks = [...eToks.slice(eStart, eThen), { type: 'EOF' as const, value: '', col: 1 }];
      const res = this.evalExprTokens(eCondToks, 0, this.lines[ei].lineNum);
      if (asBool(res.value)) return ei + 1;
    }
    if (branches.elseIdx !== -1) return branches.elseIdx + 1;
    return branches.endIfIdx + 1;
  }

  async run(code: string): Promise<EngineExecutionResult> {
    this.startTime = Date.now();
    const diagnostics: Diagnostic[] = [];
    try {
      this.parseSource(code);
      let pc = 0;
      while (pc < this.lines.length) {
        const line = this.lines[pc];
        const toks = line.tokens;
        const head = toks[0]?.type === 'IDENT' ? toks[0].value.toUpperCase() : '';
        if (head === 'INPUT') {
          this.checkLimits(line.lineNum);
          await this.execInputAsync(toks, line.lineNum);
          pc++;
          continue;
        }
        pc = this.execStatementSync(pc, this.lines.length);
      }
      return {
        status: 'ok',
        exitCode: 0,
        durationMs: Date.now() - this.startTime,
        engineLabel: 'Theodoro BASIC Engine (Local Offline)',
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
          engineLabel: 'Theodoro BASIC Engine (Local Offline)',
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
        engineLabel: 'Theodoro BASIC Engine (Local Offline)',
        stdout: this.stdoutBuf,
        stderr: this.stderrBuf,
        diagnostics,
      };
    }
  }

  private async execInputAsync(toks: Token[], lineNum: number): Promise<void> {
    let p = 1;
    let prompt = '? ';
    if (toks[p]?.type === 'STRING') {
      prompt = toks[p].value;
      p++;
      if (toks[p]?.type === 'SEMI' || toks[p]?.type === 'COMMA') p++;
    }
    const vars: string[] = [];
    while (toks[p] && toks[p].type !== 'EOF') {
      if (toks[p].type === 'IDENT') {
        vars.push(toks[p].value.toUpperCase());
        p++;
        if (toks[p]?.type === 'COMMA') p++;
      } else {
        throw new BasicSyntaxError('Variavel esperada em INPUT', lineNum, toks[p].col);
      }
    }
    if (vars.length === 0) {
      throw new BasicSyntaxError('INPUT requer pelo menos uma variavel', lineNum, 1);
    }

    const pausedAt = Date.now();
    this.emitStdout(prompt);
    const raw = await this.callbacks.onRequestStdin(prompt);
    // Do not penalize execution timeout while waiting for human typing
    this.startTime += Date.now() - pausedAt;

    const parts = vars.length === 1 ? [raw] : raw.split(',').map((s) => s.trim());
    vars.forEach((v, idx) => {
      const piece = parts[idx] ?? '';
      if (v.endsWith('$')) {
        this.setVar(v, piece);
      } else {
        const n = Number(piece);
        this.setVar(v, Number.isNaN(n) ? 0 : n);
      }
    });
  }
}

export async function runBasicCode(
  code: string,
  callbacks: EngineCallbacks,
  limits: Partial<EngineLimits> = {}
): Promise<EngineExecutionResult> {
  const merged = { ...DEFAULT_ENGINE_LIMITS, ...limits };
  const interpreter = new BasicInterpreter(merged, callbacks);
  return interpreter.run(code);
}

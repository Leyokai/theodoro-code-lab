import type { Diagnostic } from '../../types/lab';
import {
  DEFAULT_ENGINE_LIMITS,
  type EngineCallbacks,
  type EngineExecutionResult,
  type EngineLimits,
} from '../types';

class JavaSyntaxError extends Error {
  line: number;
  column: number;
  constructor(message: string, line: number, column = 1) {
    super(message);
    this.line = line;
    this.column = column;
  }
}

class JavaRuntimeError extends Error {
  line: number;
  exceptionType: string;
  constructor(exceptionType: string, message: string, line = 1) {
    super(`${exceptionType}: ${message}`);
    this.exceptionType = exceptionType;
    this.line = line;
  }
}

class BreakSignal {}
class ContinueSignal {}
class ReturnSignal {
  value: JavaVal;
  constructor(value: JavaVal) {
    this.value = value;
  }
}

type JavaVal =
  | number
  | string
  | boolean
  | null
  | JavaArray
  | JavaList
  | JavaObject
  | JavaScanner;

interface JavaArray {
  __kind: 'array';
  elemType: string;
  items: JavaVal[];
}

interface JavaList {
  __kind: 'list';
  items: JavaVal[];
}

interface JavaObject {
  __kind: 'object';
  className: string;
  fields: Map<string, JavaVal>;
}

interface JavaScanner {
  __kind: 'scanner';
  tokenQueue: string[];
}

interface Token {
  type: 'IDENT' | 'NUMBER' | 'STRING' | 'CHAR' | 'OP' | 'PUNC' | 'EOF';
  value: string;
  line: number;
  col: number;
}

const JAVA_TYPE_KEYWORDS = new Set([
  'int', 'long', 'double', 'float', 'boolean', 'char', 'byte', 'short', 'void', 'String', 'var', 'Object', 'Scanner', 'ArrayList',
]);

const MODIFIERS = new Set(['public', 'private', 'protected', 'static', 'final', 'abstract']);

function tokenizeJava(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;
  let col = 1;
  const n = source.length;

  const advance = () => {
    const c = source[i++];
    if (c === '\n') { line++; col = 1; } else { col++; }
    return c;
  };

  while (i < n) {
    const ch = source[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      advance();
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') {
      while (i < n && source[i] !== '\n') advance();
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      const sl = line, sc = col;
      advance(); advance();
      let closed = false;
      while (i < n) {
        if (source[i] === '*' && source[i + 1] === '/') {
          advance(); advance();
          closed = true;
          break;
        }
        advance();
      }
      if (!closed) throw new JavaSyntaxError('Comentario de bloco /* nao fechado', sl, sc);
      continue;
    }

    const startLine = line;
    const startCol = col;

    if (ch === '"') {
      advance();
      let str = '';
      let closed = false;
      while (i < n) {
        const c = advance();
        if (c === '"') { closed = true; break; }
        if (c === '\\' && i < n) {
          const esc = advance();
          if (esc === 'n') str += '\n';
          else if (esc === 't') str += '\t';
          else if (esc === 'r') str += '\r';
          else if (esc === '"') str += '"';
          else if (esc === '\\') str += '\\';
          else str += esc;
        } else {
          str += c;
        }
      }
      if (!closed) throw new JavaSyntaxError('Literal de String nao fechado', startLine, startCol);
      tokens.push({ type: 'STRING', value: str, line: startLine, col: startCol });
      continue;
    }

    if (ch === "'") {
      advance();
      let chVal = '';
      if (source[i] === '\\') {
        advance();
        const esc = advance();
        chVal = esc === 'n' ? '\n' : esc === 't' ? '\t' : esc;
      } else {
        chVal = advance();
      }
      if (source[i] !== "'") throw new JavaSyntaxError('Literal char invalido', startLine, startCol);
      advance();
      tokens.push({ type: 'CHAR', value: chVal, line: startLine, col: startCol });
      continue;
    }

    if (/[0-9]/.test(ch)) {
      let num = '';
      while (i < n && /[0-9._]/.test(source[i])) {
        const c = advance();
        if (c !== '_') num += c;
      }
      if (i < n && /[fFdDlL]/.test(source[i])) advance();
      tokens.push({ type: 'NUMBER', value: num, line: startLine, col: startCol });
      continue;
    }

    if (/[A-Za-z_$]/.test(ch)) {
      let id = '';
      while (i < n && /[A-Za-z0-9_$]/.test(source[i])) id += advance();
      tokens.push({ type: 'IDENT', value: id, line: startLine, col: startCol });
      continue;
    }

    const two = source.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%='].includes(two)) {
      advance(); advance();
      tokens.push({ type: 'OP', value: two, line: startLine, col: startCol });
      continue;
    }
    if ('+-*/%=<>!?'.includes(ch)) {
      advance();
      tokens.push({ type: 'OP', value: ch, line: startLine, col: startCol });
      continue;
    }
    if ('(){}[];,.:'.includes(ch)) {
      advance();
      tokens.push({ type: 'PUNC', value: ch, line: startLine, col: startCol });
      continue;
    }

    throw new JavaSyntaxError(`Caractere inesperado "${ch}"`, startLine, startCol);
  }
  tokens.push({ type: 'EOF', value: '', line, col });
  return tokens;
}

// AST Nodes
type Expr =
  | { kind: 'literal'; value: JavaVal; line: number }
  | { kind: 'ident'; name: string; line: number }
  | { kind: 'this'; line: number }
  | { kind: 'unary'; op: string; expr: Expr; line: number }
  | { kind: 'postfix'; op: '++' | '--'; target: Expr; line: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number }
  | { kind: 'ternary'; cond: Expr; thenExpr: Expr; elseExpr: Expr; line: number }
  | { kind: 'assign'; op: string; target: Expr; value: Expr; line: number }
  | { kind: 'member'; object: Expr; prop: string; line: number }
  | { kind: 'index'; object: Expr; index: Expr; line: number }
  | { kind: 'call'; callee: Expr; args: Expr[]; line: number }
  | { kind: 'new'; className: string; args: Expr[]; line: number }
  | { kind: 'newArray'; elemType: string; size?: Expr; items?: Expr[]; line: number }
  | { kind: 'cast'; targetType: string; expr: Expr; line: number };

type Stmt =
  | { kind: 'block'; body: Stmt[]; line: number }
  | { kind: 'varDecl'; varType: string; name: string; init?: Expr; line: number }
  | { kind: 'exprStmt'; expr: Expr; line: number }
  | { kind: 'if'; cond: Expr; thenBranch: Stmt; elseBranch?: Stmt; line: number }
  | { kind: 'while'; cond: Expr; body: Stmt; line: number }
  | { kind: 'doWhile'; body: Stmt; cond: Expr; line: number }
  | { kind: 'for'; init?: Stmt; cond?: Expr; update?: Expr; body: Stmt; line: number }
  | { kind: 'forEach'; varName: string; iterable: Expr; body: Stmt; line: number }
  | { kind: 'switch'; expr: Expr; cases: Array<{ test: Expr | null; body: Stmt[] }>; line: number }
  | { kind: 'return'; value?: Expr; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'tryCatch'; tryBody: Stmt; catchVar: string; catchBody: Stmt; line: number }
  | { kind: 'throw'; expr: Expr; line: number };

interface MethodDecl {
  name: string;
  isStatic: boolean;
  isConstructor: boolean;
  returnType: string;
  params: Array<{ type: string; name: string }>;
  body: Stmt;
  line: number;
}

interface FieldDecl {
  name: string;
  type: string;
  isStatic: boolean;
  init?: Expr;
  line: number;
}

interface ClassDecl {
  name: string;
  fields: FieldDecl[];
  methods: MethodDecl[];
  constructors: MethodDecl[];
  line: number;
}

class JavaParser {
  private tokens: Token[];
  private pos = 0;
  private knownClasses = new Set<string>();

  constructor(tokens: Token[]) {
    this.tokens = tokens;
    for (let i = 0; i < tokens.length - 1; i++) {
      if (tokens[i].type === 'IDENT' && tokens[i].value === 'class' && tokens[i + 1].type === 'IDENT') {
        this.knownClasses.add(tokens[i + 1].value);
      }
    }
  }

  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? this.tokens[this.tokens.length - 1];
  }
  private next(): Token { return this.tokens[this.pos++]; }
  private match(type: Token['type'], value?: string): boolean {
    const t = this.peek();
    if (t.type === type && (value === undefined || t.value === value)) {
      this.pos++;
      return true;
    }
    return false;
  }
  private expect(type: Token['type'], value?: string, msg?: string): Token {
    const t = this.peek();
    if (t.type === type && (value === undefined || t.value === value)) {
      return this.next();
    }
    throw new JavaSyntaxError(
      msg ?? `Esperado "${value ?? type}", encontrado "${t.value || 'fim de arquivo'}"`,
      t.line,
      t.col
    );
  }

  private isTypeStart(offset = 0): boolean {
    const t = this.peek(offset);
    if (t.type !== 'IDENT') return false;
    return JAVA_TYPE_KEYWORDS.has(t.value) || this.knownClasses.has(t.value);
  }

  private parseType(): string {
    let name = this.expect('IDENT', undefined, 'Tipo esperado').value;
    // Generic <...>
    if (this.match('OP', '<')) {
      let depth = 1;
      while (depth > 0 && this.peek().type !== 'EOF') {
        if (this.match('OP', '<')) depth++;
        else if (this.match('OP', '>')) depth--;
        else this.next();
      }
    }
    while (this.peek().value === '[' && this.peek(1).value === ']') {
      this.next(); this.next();
      name += '[]';
    }
    return name;
  }

  parseProgram(): ClassDecl[] {
    const classes: ClassDecl[] = [];
    while (this.peek().type !== 'EOF') {
      if (this.peek().type === 'IDENT' && (this.peek().value === 'package' || this.peek().value === 'import')) {
        while (this.peek().type !== 'EOF' && !this.match('PUNC', ';')) this.next();
        continue;
      }
      classes.push(this.parseClass());
    }
    if (classes.length === 0) {
      throw new JavaSyntaxError('Nenhuma declaracao de class encontrada', 1, 1);
    }
    return classes;
  }

  private parseClass(): ClassDecl {
    while (this.peek().type === 'IDENT' && MODIFIERS.has(this.peek().value)) this.next();
    const kw = this.expect('IDENT', 'class', 'Palavra-chave "class" esperada');
    const name = this.expect('IDENT', undefined, 'Nome da classe esperado').value;
    this.expect('PUNC', '{');

    const fields: FieldDecl[] = [];
    const methods: MethodDecl[] = [];
    const constructors: MethodDecl[] = [];

    while (!this.match('PUNC', '}')) {
      if (this.peek().type === 'EOF') {
        throw new JavaSyntaxError(`"}" esperado para fechar a classe ${name}`, kw.line, kw.col);
      }
      if (this.match('PUNC', ';')) continue;
      let isStatic = false;
      const memberLine = this.peek().line;
      while (this.peek().type === 'IDENT' && MODIFIERS.has(this.peek().value)) {
        if (this.peek().value === 'static') isStatic = true;
        this.next();
      }
      // Constructor: ClassName(...)
      if (this.peek().type === 'IDENT' && this.peek().value === name && this.peek(1).value === '(') {
        this.next();
        const params = this.parseParams();
        const body = this.parseBlock();
        constructors.push({
          name,
          isStatic: false,
          isConstructor: true,
          returnType: 'void',
          params,
          body,
          line: memberLine,
        });
        continue;
      }

      const memberType = this.parseType();
      const memberName = this.expect('IDENT', undefined, 'Nome de metodo ou campo esperado').value;

      if (this.peek().value === '(') {
        const params = this.parseParams();
        const body = this.parseBlock();
        methods.push({
          name: memberName,
          isStatic,
          isConstructor: false,
          returnType: memberType,
          params,
          body,
          line: memberLine,
        });
      } else {
        let init: Expr | undefined;
        if (this.match('OP', '=')) {
          init = this.parseExpr();
        }
        this.expect('PUNC', ';', '";" esperado apos declaracao de campo');
        fields.push({ name: memberName, type: memberType, isStatic, init, line: memberLine });
      }
    }

    return { name, fields, methods, constructors, line: kw.line };
  }

  private parseParams(): Array<{ type: string; name: string }> {
    this.expect('PUNC', '(');
    const params: Array<{ type: string; name: string }> = [];
    if (!this.match('PUNC', ')')) {
      do {
        const type = this.parseType();
        if (this.match('PUNC', '.')) {
          this.match('PUNC', '.'); this.match('PUNC', '.');
        }
        const name = this.expect('IDENT', undefined, 'Nome do parametro esperado').value;
        if (this.peek().value === '[' && this.peek(1).value === ']') {
          this.next(); this.next();
        }
        params.push({ type, name });
      } while (this.match('PUNC', ','));
      this.expect('PUNC', ')');
    }
    return params;
  }

  private parseBlock(): Stmt {
    const open = this.expect('PUNC', '{');
    const body: Stmt[] = [];
    while (!this.match('PUNC', '}')) {
      if (this.peek().type === 'EOF') {
        throw new JavaSyntaxError('"}" esperado para fechar bloco', open.line, open.col);
      }
      if (this.match('PUNC', ';')) continue;
      body.push(this.parseStmt());
    }
    return { kind: 'block', body, line: open.line };
  }

  private looksLikeVarDecl(): boolean {
    if (this.peek().type === 'IDENT' && this.peek().value === 'final') return true;
    if (!this.isTypeStart(0)) return false;
    let k = 1;
    // Skip generics <...>
    if (this.peek(k).value === '<') {
      let depth = 1;
      k++;
      while (depth > 0 && this.peek(k).type !== 'EOF') {
        if (this.peek(k).value === '<') depth++;
        else if (this.peek(k).value === '>') depth--;
        k++;
      }
    }
    while (this.peek(k).value === '[' && this.peek(k + 1).value === ']') k += 2;
    return this.peek(k).type === 'IDENT';
  }

  private parseStmt(): Stmt {
    const t = this.peek();
    if (t.value === '{') return this.parseBlock();

    if (t.type === 'IDENT' && t.value === 'if') {
      this.next();
      this.expect('PUNC', '(');
      const cond = this.parseExpr();
      this.expect('PUNC', ')');
      const thenBranch = this.parseStmt();
      const elseBranch = this.match('IDENT', 'else') ? this.parseStmt() : undefined;
      return { kind: 'if', cond, thenBranch, elseBranch, line: t.line };
    }

    if (t.type === 'IDENT' && t.value === 'while') {
      this.next();
      this.expect('PUNC', '(');
      const cond = this.parseExpr();
      this.expect('PUNC', ')');
      const body = this.parseStmt();
      return { kind: 'while', cond, body, line: t.line };
    }

    if (t.type === 'IDENT' && t.value === 'do') {
      this.next();
      const body = this.parseStmt();
      this.expect('IDENT', 'while');
      this.expect('PUNC', '(');
      const cond = this.parseExpr();
      this.expect('PUNC', ')');
      this.expect('PUNC', ';');
      return { kind: 'doWhile', body, cond, line: t.line };
    }

    if (t.type === 'IDENT' && t.value === 'for') {
      this.next();
      this.expect('PUNC', '(');
      // Detect enhanced for-each: for (Type var : iterable)
      const savePos = this.pos;
      if (this.looksLikeVarDecl()) {
        this.match('IDENT', 'final');
        this.parseType();
        const varTok = this.expect('IDENT');
        if (this.match('PUNC', ':')) {
          const iterable = this.parseExpr();
          this.expect('PUNC', ')');
          const body = this.parseStmt();
          return { kind: 'forEach', varName: varTok.value, iterable, body, line: t.line };
        }
        this.pos = savePos;
      }

      let init: Stmt | undefined;
      if (!this.match('PUNC', ';')) {
        if (this.looksLikeVarDecl()) {
          init = this.parseVarDeclStmt(true);
        } else {
          const e = this.parseExpr();
          this.expect('PUNC', ';');
          init = { kind: 'exprStmt', expr: e, line: t.line };
        }
      }
      const cond = this.peek().value !== ';' ? this.parseExpr() : undefined;
      this.expect('PUNC', ';');
      const update = this.peek().value !== ')' ? this.parseExpr() : undefined;
      this.expect('PUNC', ')');
      const body = this.parseStmt();
      return { kind: 'for', init, cond, update, body, line: t.line };
    }

    if (t.type === 'IDENT' && t.value === 'switch') {
      this.next();
      this.expect('PUNC', '(');
      const expr = this.parseExpr();
      this.expect('PUNC', ')');
      this.expect('PUNC', '{');
      const cases: Array<{ test: Expr | null; body: Stmt[] }> = [];
      while (!this.match('PUNC', '}')) {
        let test: Expr | null = null;
        if (this.match('IDENT', 'case')) {
          test = this.parseExpr();
          this.expect('PUNC', ':');
        } else if (this.match('IDENT', 'default')) {
          this.expect('PUNC', ':');
        } else {
          throw new JavaSyntaxError('Esperado case ou default dentro de switch', this.peek().line, this.peek().col);
        }
        const body: Stmt[] = [];
        while (
          this.peek().type !== 'EOF' &&
          this.peek().value !== '}' &&
          !(this.peek().type === 'IDENT' && (this.peek().value === 'case' || this.peek().value === 'default'))
        ) {
          body.push(this.parseStmt());
        }
        cases.push({ test, body });
      }
      return { kind: 'switch', expr, cases, line: t.line };
    }

    if (t.type === 'IDENT' && t.value === 'return') {
      this.next();
      const value = this.peek().value !== ';' ? this.parseExpr() : undefined;
      this.expect('PUNC', ';', '";" esperado apos return');
      return { kind: 'return', value, line: t.line };
    }

    if (t.type === 'IDENT' && t.value === 'break') {
      this.next();
      this.expect('PUNC', ';');
      return { kind: 'break', line: t.line };
    }

    if (t.type === 'IDENT' && t.value === 'continue') {
      this.next();
      this.expect('PUNC', ';');
      return { kind: 'continue', line: t.line };
    }

    if (t.type === 'IDENT' && t.value === 'try') {
      this.next();
      const tryBody = this.parseBlock();
      this.expect('IDENT', 'catch');
      this.expect('PUNC', '(');
      this.parseType();
      const catchVar = this.expect('IDENT').value;
      this.expect('PUNC', ')');
      const catchBody = this.parseBlock();
      return { kind: 'tryCatch', tryBody, catchVar, catchBody, line: t.line };
    }

    if (t.type === 'IDENT' && t.value === 'throw') {
      this.next();
      const expr = this.parseExpr();
      this.expect('PUNC', ';');
      return { kind: 'throw', expr, line: t.line };
    }

    if (this.looksLikeVarDecl()) {
      return this.parseVarDeclStmt(true);
    }

    const expr = this.parseExpr();
    this.expect('PUNC', ';', '";" esperado no final da instrucao');
    return { kind: 'exprStmt', expr, line: t.line };
  }

  private parseVarDeclStmt(consumeSemi: boolean): Stmt {
    const line = this.peek().line;
    this.match('IDENT', 'final');
    const varType = this.parseType();
    const decls: Stmt[] = [];
    do {
      const name = this.expect('IDENT', undefined, 'Nome da variavel esperado').value;
      let init: Expr | undefined;
      if (this.match('OP', '=')) {
        if (this.peek().value === '{') {
          init = this.parseArrayInitializer(varType.replace(/\[\]$/, ''));
        } else {
          init = this.parseExpr();
        }
      }
      decls.push({ kind: 'varDecl', varType, name, init, line });
    } while (this.match('PUNC', ','));
    if (consumeSemi) this.expect('PUNC', ';', '";" esperado apos declaracao de variavel');
    return decls.length === 1 ? decls[0] : { kind: 'block', body: decls, line };
  }

  private parseArrayInitializer(elemType: string): Expr {
    const open = this.expect('PUNC', '{');
    const items: Expr[] = [];
    if (!this.match('PUNC', '}')) {
      do {
        if (this.peek().value === '}') break;
        items.push(this.parseExpr());
      } while (this.match('PUNC', ','));
      this.expect('PUNC', '}');
    }
    return { kind: 'newArray', elemType, items, line: open.line };
  }

  private parseExpr(): Expr { return this.parseAssign(); }

  private parseAssign(): Expr {
    const left = this.parseTernary();
    const t = this.peek();
    if (t.type === 'OP' && ['=', '+=', '-=', '*=', '/=', '%='].includes(t.value)) {
      this.next();
      const right = this.parseAssign();
      return { kind: 'assign', op: t.value, target: left, value: right, line: t.line };
    }
    return left;
  }

  private parseTernary(): Expr {
    const cond = this.parseOr();
    if (this.match('OP', '?')) {
      const thenExpr = this.parseExpr();
      this.expect('PUNC', ':');
      const elseExpr = this.parseTernary();
      return { kind: 'ternary', cond, thenExpr, elseExpr, line: cond.line };
    }
    return cond;
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.match('OP', '||')) {
      left = { kind: 'binary', op: '||', left, right: this.parseAnd(), line: left.line };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseEquality();
    while (this.match('OP', '&&')) {
      left = { kind: 'binary', op: '&&', left, right: this.parseEquality(), line: left.line };
    }
    return left;
  }

  private parseEquality(): Expr {
    let left = this.parseRelational();
    while (this.peek().type === 'OP' && (this.peek().value === '==' || this.peek().value === '!=')) {
      const op = this.next().value;
      left = { kind: 'binary', op, left, right: this.parseRelational(), line: left.line };
    }
    return left;
  }

  private parseRelational(): Expr {
    let left = this.parseAdd();
    while (this.peek().type === 'OP' && ['<', '<=', '>', '>='].includes(this.peek().value)) {
      const op = this.next().value;
      left = { kind: 'binary', op, left, right: this.parseAdd(), line: left.line };
    }
    return left;
  }

  private parseAdd(): Expr {
    let left = this.parseMul();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.next().value;
      left = { kind: 'binary', op, left, right: this.parseMul(), line: left.line };
    }
    return left;
  }

  private parseMul(): Expr {
    let left = this.parseUnary();
    while (this.peek().type === 'OP' && ['*', '/', '%'].includes(this.peek().value)) {
      const op = this.next().value;
      left = { kind: 'binary', op, left, right: this.parseUnary(), line: left.line };
    }
    return left;
  }

  private parseUnary(): Expr {
    const t = this.peek();
    if (t.type === 'OP' && ['-', '+', '!', '++', '--'].includes(t.value)) {
      this.next();
      return { kind: 'unary', op: t.value, expr: this.parseUnary(), line: t.line };
    }
    // Cast: (int) expr or (double) expr
    if (t.value === '(' && this.isTypeStart(1) && this.peek(2).value === ')') {
      this.next();
      const targetType = this.next().value;
      this.next();
      return { kind: 'cast', targetType, expr: this.parseUnary(), line: t.line };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match('PUNC', '.')) {
        const prop = this.expect('IDENT', undefined, 'Identificador esperado apos "."').value;
        expr = { kind: 'member', object: expr, prop, line: expr.line };
      } else if (this.match('PUNC', '(')) {
        const args: Expr[] = [];
        if (!this.match('PUNC', ')')) {
          do { args.push(this.parseExpr()); } while (this.match('PUNC', ','));
          this.expect('PUNC', ')');
        }
        expr = { kind: 'call', callee: expr, args, line: expr.line };
      } else if (this.match('PUNC', '[')) {
        const index = this.parseExpr();
        this.expect('PUNC', ']');
        expr = { kind: 'index', object: expr, index, line: expr.line };
      } else if (this.peek().type === 'OP' && (this.peek().value === '++' || this.peek().value === '--')) {
        const op = this.next().value as '++' | '--';
        expr = { kind: 'postfix', op, target: expr, line: expr.line };
      } else {
        break;
      }
    }
    return expr;
  }

  private parsePrimary(): Expr {
    const t = this.peek();
    if (t.type === 'NUMBER') {
      this.next();
      return { kind: 'literal', value: Number(t.value), line: t.line };
    }
    if (t.type === 'STRING' || t.type === 'CHAR') {
      this.next();
      return { kind: 'literal', value: t.value, line: t.line };
    }
    if (t.type === 'IDENT' && t.value === 'true') {
      this.next(); return { kind: 'literal', value: true, line: t.line };
    }
    if (t.type === 'IDENT' && t.value === 'false') {
      this.next(); return { kind: 'literal', value: false, line: t.line };
    }
    if (t.type === 'IDENT' && t.value === 'null') {
      this.next(); return { kind: 'literal', value: null, line: t.line };
    }
    if (t.type === 'IDENT' && t.value === 'this') {
      this.next(); return { kind: 'this', line: t.line };
    }
    if (t.type === 'IDENT' && t.value === 'new') {
      this.next();
      const baseName = this.expect('IDENT').value;
      if (this.match('OP', '<')) {
        let depth = 1;
        while (depth > 0 && this.peek().type !== 'EOF') {
          if (this.match('OP', '<')) depth++;
          else if (this.match('OP', '>')) depth--;
          else this.next();
        }
      }
      if (this.match('PUNC', '[')) {
        if (this.match('PUNC', ']')) {
          return this.parseArrayInitializer(baseName);
        }
        const size = this.parseExpr();
        this.expect('PUNC', ']');
        return { kind: 'newArray', elemType: baseName, size, line: t.line };
      }
      this.expect('PUNC', '(');
      const args: Expr[] = [];
      if (!this.match('PUNC', ')')) {
        do { args.push(this.parseExpr()); } while (this.match('PUNC', ','));
        this.expect('PUNC', ')');
      }
      return { kind: 'new', className: baseName, args, line: t.line };
    }
    if (this.match('PUNC', '(')) {
      const inner = this.parseExpr();
      this.expect('PUNC', ')');
      return inner;
    }
    if (t.type === 'IDENT') {
      this.next();
      return { kind: 'ident', name: t.value, line: t.line };
    }
    throw new JavaSyntaxError(`Expressao inesperada perto de "${t.value || 'fim de arquivo'}"`, t.line, t.col);
  }
}

interface Env {
  parent: Env | null;
  vars: Map<string, JavaVal>;
  thisObj?: JavaObject;
  currentClass: string;
}

function javaToString(v: JavaVal): string {
  if (v === null) return 'null';
  if (typeof v === 'object') {
    if (v.__kind === 'array') return `[${v.items.map(javaToString).join(', ')}]`;
    if (v.__kind === 'list') return `[${v.items.map(javaToString).join(', ')}]`;
    if (v.__kind === 'object') return `${v.className}@obj`;
    if (v.__kind === 'scanner') return 'java.util.Scanner';
  }
  return String(v);
}

function formatPrintf(fmt: string, args: JavaVal[]): string {
  let idx = 0;
  return fmt.replace(/%(\.\d+)?([dfsbc%n])/g, (_m, prec, spec) => {
    if (spec === '%') return '%';
    if (spec === 'n') return '\n';
    const val = args[idx++];
    if (spec === 'd') return String(Math.trunc(Number(val ?? 0)));
    if (spec === 'f') {
      const digits = prec ? Number(prec.slice(1)) : 6;
      return Number(val ?? 0).toFixed(digits);
    }
    return javaToString(val ?? '');
  });
}

class JavaVm {
  private classes = new Map<string, ClassDecl>();
  private staticFields = new Map<string, Map<string, JavaVal>>();
  private steps = 0;
  private depth = 0;
  private startTime = Date.now();
  private limits: EngineLimits;
  private callbacks: EngineCallbacks;
  private stdout = '';
  private stderr = '';
  private outBytes = 0;
  private outLines = 0;
  private truncated = false;

  constructor(limits: EngineLimits, callbacks: EngineCallbacks) {
    this.limits = limits;
    this.callbacks = callbacks;
  }

  private emit(text: string, isErr = false): void {
    if (this.truncated) return;
    this.outBytes += text.length;
    if (text.includes('\n')) this.outLines += text.split('\n').length - 1;
    if (this.outBytes > this.limits.maxOutputBytes || this.outLines > this.limits.maxOutputLines) {
      this.truncated = true;
      const warn = '\n[AVISO] Saida truncada pelo limite de seguranca do console.\n';
      this.stdout += warn;
      this.callbacks.onStdout(warn);
      return;
    }
    if (isErr) {
      this.stderr += text;
      this.callbacks.onStderr(text);
    } else {
      this.stdout += text;
      this.callbacks.onStdout(text);
    }
  }

  private tick(line: number): void {
    this.steps++;
    if (this.steps > this.limits.maxSteps) {
      throw new JavaRuntimeError(
        'ExecutionLimitExceeded',
        `Limite de operacoes excedido (${this.limits.maxSteps.toLocaleString('pt-BR')} passos). Possivel loop infinito.`,
        line
      );
    }
    if ((this.steps & 1023) === 0 && Date.now() - this.startTime > this.limits.timeoutMs) {
      throw new JavaRuntimeError(
        'TimeoutException',
        `Tempo limite de execucao excedido (${this.limits.timeoutMs} ms).`,
        line
      );
    }
  }

  private lookupVar(env: Env, name: string, line: number): JavaVal {
    let cur: Env | null = env;
    while (cur) {
      if (cur.vars.has(name)) return cur.vars.get(name)!;
      cur = cur.parent;
    }
    if (env.thisObj && env.thisObj.fields.has(name)) {
      return env.thisObj.fields.get(name)!;
    }
    const statics = this.staticFields.get(env.currentClass);
    if (statics && statics.has(name)) return statics.get(name)!;
    throw new JavaRuntimeError('SymbolNotFound', `Variavel nao declarada: "${name}"`, line);
  }

  private assignVar(env: Env, name: string, value: JavaVal, line: number): void {
    let cur: Env | null = env;
    while (cur) {
      if (cur.vars.has(name)) {
        cur.vars.set(name, value);
        return;
      }
      cur = cur.parent;
    }
    if (env.thisObj && env.thisObj.fields.has(name)) {
      env.thisObj.fields.set(name, value);
      return;
    }
    const statics = this.staticFields.get(env.currentClass);
    if (statics && statics.has(name)) {
      statics.set(name, value);
      return;
    }
    throw new JavaRuntimeError('SymbolNotFound', `Variavel nao declarada: "${name}"`, line);
  }

  private defaultForType(type: string): JavaVal {
    if (['int', 'long', 'double', 'float', 'byte', 'short'].includes(type)) return 0;
    if (type === 'boolean') return false;
    if (type === 'char') return '\0';
    return null;
  }

  private async execStmt(stmt: Stmt, env: Env): Promise<void> {
    this.tick(stmt.line);
    switch (stmt.kind) {
      case 'block': {
        const blockEnv: Env = { parent: env, vars: new Map(), thisObj: env.thisObj, currentClass: env.currentClass };
        for (const s of stmt.body) {
          await this.execStmt(s, blockEnv);
        }
        return;
      }
      case 'varDecl': {
        const val = stmt.init ? await this.evalExpr(stmt.init, env) : this.defaultForType(stmt.varType);
        env.vars.set(stmt.name, val);
        return;
      }
      case 'exprStmt': {
        await this.evalExpr(stmt.expr, env);
        return;
      }
      case 'if': {
        const c = Boolean(await this.evalExpr(stmt.cond, env));
        if (c) await this.execStmt(stmt.thenBranch, env);
        else if (stmt.elseBranch) await this.execStmt(stmt.elseBranch, env);
        return;
      }
      case 'while': {
        while (Boolean(await this.evalExpr(stmt.cond, env))) {
          this.tick(stmt.line);
          try {
            await this.execStmt(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }
      case 'doWhile': {
        do {
          this.tick(stmt.line);
          try {
            await this.execStmt(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        } while (Boolean(await this.evalExpr(stmt.cond, env)));
        return;
      }
      case 'for': {
        const loopEnv: Env = { parent: env, vars: new Map(), thisObj: env.thisObj, currentClass: env.currentClass };
        if (stmt.init) await this.execStmt(stmt.init, loopEnv);
        while (!stmt.cond || Boolean(await this.evalExpr(stmt.cond, loopEnv))) {
          this.tick(stmt.line);
          try {
            await this.execStmt(stmt.body, loopEnv);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) {
              if (stmt.update) await this.evalExpr(stmt.update, loopEnv);
              continue;
            }
            throw sig;
          }
          if (stmt.update) await this.evalExpr(stmt.update, loopEnv);
        }
        return;
      }
      case 'forEach': {
        const target = await this.evalExpr(stmt.iterable, env);
        const items =
          target && typeof target === 'object' && (target.__kind === 'array' || target.__kind === 'list')
            ? target.items
            : null;
        if (!items) throw new JavaRuntimeError('NullPointerException', 'Colecao invalida no for-each', stmt.line);
        for (const item of items) {
          this.tick(stmt.line);
          const itemEnv: Env = { parent: env, vars: new Map([[stmt.varName, item]]), thisObj: env.thisObj, currentClass: env.currentClass };
          try {
            await this.execStmt(stmt.body, itemEnv);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }
      case 'switch': {
        const val = await this.evalExpr(stmt.expr, env);
        let matched = false;
        let defaultIdx = -1;
        for (let i = 0; i < stmt.cases.length; i++) {
          const c = stmt.cases[i];
          if (c.test === null) {
            defaultIdx = i;
            continue;
          }
          if (!matched) {
            const tv = await this.evalExpr(c.test, env);
            if (tv === val) matched = true;
          }
          if (matched) {
            try {
              for (const s of c.body) await this.execStmt(s, env);
            } catch (sig) {
              if (sig instanceof BreakSignal) return;
              throw sig;
            }
          }
        }
        if (!matched && defaultIdx !== -1) {
          try {
            for (const s of stmt.cases[defaultIdx].body) await this.execStmt(s, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) return;
            throw sig;
          }
        }
        return;
      }
      case 'return': {
        const val = stmt.value ? await this.evalExpr(stmt.value, env) : null;
        throw new ReturnSignal(val);
      }
      case 'break':
        throw new BreakSignal();
      case 'continue':
        throw new ContinueSignal();
      case 'throw': {
        const val = await this.evalExpr(stmt.expr, env);
        throw new JavaRuntimeError('RuntimeException', javaToString(val), stmt.line);
      }
      case 'tryCatch': {
        try {
          await this.execStmt(stmt.tryBody, env);
        } catch (err) {
          if (err instanceof ReturnSignal || err instanceof BreakSignal || err instanceof ContinueSignal) {
            throw err;
          }
          const msg = err instanceof Error ? err.message : String(err);
          const excObj: JavaObject = {
            __kind: 'object',
            className: 'Exception',
            fields: new Map([['message', msg]]),
          };
          const catchEnv: Env = {
            parent: env,
            vars: new Map([[stmt.catchVar, excObj]]),
            thisObj: env.thisObj,
            currentClass: env.currentClass,
          };
          await this.execStmt(stmt.catchBody, catchEnv);
        }
      }
    }
  }

  private async evalExpr(expr: Expr, env: Env): Promise<JavaVal> {
    this.tick(expr.line);
    switch (expr.kind) {
      case 'literal':
        return expr.value;
      case 'this':
        if (!env.thisObj) throw new JavaRuntimeError('IllegalStateException', '"this" indisponivel em contexto estatico', expr.line);
        return env.thisObj;
      case 'ident':
        return this.lookupVar(env, expr.name, expr.line);
      case 'cast': {
        const v = await this.evalExpr(expr.expr, env);
        if (expr.targetType === 'int' || expr.targetType === 'long') return Math.trunc(Number(v));
        if (expr.targetType === 'double' || expr.targetType === 'float') return Number(v);
        if (expr.targetType === 'String') return javaToString(v);
        return v;
      }
      case 'unary': {
        if (expr.op === '++' || expr.op === '--') {
          const cur = Number(await this.evalExpr(expr.expr, env));
          const next = expr.op === '++' ? cur + 1 : cur - 1;
          await this.assignTarget(expr.expr, next, env, expr.line);
          return next;
        }
        const v = await this.evalExpr(expr.expr, env);
        if (expr.op === '-') return -Number(v);
        if (expr.op === '+') return +Number(v);
        if (expr.op === '!') return !Boolean(v);
        return v;
      }
      case 'postfix': {
        const cur = Number(await this.evalExpr(expr.target, env));
        const next = expr.op === '++' ? cur + 1 : cur - 1;
        await this.assignTarget(expr.target, next, env, expr.line);
        return cur;
      }
      case 'ternary': {
        const cond = Boolean(await this.evalExpr(expr.cond, env));
        return cond ? this.evalExpr(expr.thenExpr, env) : this.evalExpr(expr.elseExpr, env);
      }
      case 'assign': {
        const rhs = await this.evalExpr(expr.value, env);
        let nextVal = rhs;
        if (expr.op !== '=') {
          const cur = await this.evalExpr(expr.target, env);
          if (expr.op === '+=') {
            nextVal = typeof cur === 'string' || typeof rhs === 'string'
              ? javaToString(cur) + javaToString(rhs)
              : Number(cur) + Number(rhs);
          } else if (expr.op === '-=') nextVal = Number(cur) - Number(rhs);
          else if (expr.op === '*=') nextVal = Number(cur) * Number(rhs);
          else if (expr.op === '/=') {
            if (Number(rhs) === 0) throw new JavaRuntimeError('ArithmeticException', '/ by zero', expr.line);
            nextVal = Number(cur) / Number(rhs);
          } else if (expr.op === '%=') {
            if (Number(rhs) === 0) throw new JavaRuntimeError('ArithmeticException', '/ by zero', expr.line);
            nextVal = Number(cur) % Number(rhs);
          }
        }
        await this.assignTarget(expr.target, nextVal, env, expr.line);
        return nextVal;
      }
      case 'binary': {
        if (expr.op === '&&') return Boolean(await this.evalExpr(expr.left, env)) && Boolean(await this.evalExpr(expr.right, env));
        if (expr.op === '||') return Boolean(await this.evalExpr(expr.left, env)) || Boolean(await this.evalExpr(expr.right, env));
        const l = await this.evalExpr(expr.left, env);
        const r = await this.evalExpr(expr.right, env);
        switch (expr.op) {
          case '+':
            if (typeof l === 'string' || typeof r === 'string') return javaToString(l) + javaToString(r);
            return Number(l) + Number(r);
          case '-': return Number(l) - Number(r);
          case '*': return Number(l) * Number(r);
          case '/': {
            const rn = Number(r);
            if (rn === 0) throw new JavaRuntimeError('ArithmeticException', '/ by zero', expr.line);
            const ln = Number(l);
            if (Number.isInteger(ln) && Number.isInteger(rn)) return Math.trunc(ln / rn);
            return ln / rn;
          }
          case '%': {
            const rn = Number(r);
            if (rn === 0) throw new JavaRuntimeError('ArithmeticException', '/ by zero', expr.line);
            return Number(l) % rn;
          }
          case '==': return l === r;
          case '!=': return l !== r;
          case '<': return Number(l) < Number(r);
          case '<=': return Number(l) <= Number(r);
          case '>': return Number(l) > Number(r);
          case '>=': return Number(l) >= Number(r);
          default:
            throw new JavaRuntimeError('UnsupportedOperationException', `Operador desconhecido: ${expr.op}`, expr.line);
        }
      }
      case 'newArray': {
        if (expr.items) {
          const items: JavaVal[] = [];
          for (const it of expr.items) items.push(await this.evalExpr(it, env));
          return { __kind: 'array', elemType: expr.elemType, items };
        }
        const len = Math.trunc(Number(expr.size ? await this.evalExpr(expr.size, env) : 0));
        if (len < 0 || len > 50_000) {
          throw new JavaRuntimeError('NegativeArraySizeException', `Tamanho invalido de array: ${len}`, expr.line);
        }
        const def = this.defaultForType(expr.elemType);
        return { __kind: 'array', elemType: expr.elemType, items: Array.from({ length: len }, () => def) };
      }
      case 'index': {
        const arr = await this.evalExpr(expr.object, env);
        const idx = Math.trunc(Number(await this.evalExpr(expr.index, env)));
        if (!arr || typeof arr !== 'object' || arr.__kind !== 'array') {
          throw new JavaRuntimeError('NullPointerException', 'Tentativa de indexar valor que nao e array', expr.line);
        }
        if (idx < 0 || idx >= arr.items.length) {
          throw new JavaRuntimeError('ArrayIndexOutOfBoundsException', `Index ${idx} out of bounds for length ${arr.items.length}`, expr.line);
        }
        return arr.items[idx];
      }
      case 'member': {
        if (expr.object.kind === 'ident' && expr.object.name === 'Math') {
          if (expr.prop === 'PI') return Math.PI;
          if (expr.prop === 'E') return Math.E;
        }
        if (expr.object.kind === 'ident' && this.classes.has(expr.object.name)) {
          const statics = this.staticFields.get(expr.object.name);
          if (statics && statics.has(expr.prop)) return statics.get(expr.prop)!;
        }
        const target = await this.evalExpr(expr.object, env);
        if (target === null) {
          throw new JavaRuntimeError('NullPointerException', `Acesso a propriedade ".${expr.prop}" em null`, expr.line);
        }
        if (typeof target === 'object' && target.__kind === 'array' && expr.prop === 'length') {
          return target.items.length;
        }
        if (typeof target === 'object' && target.__kind === 'object') {
          return target.fields.get(expr.prop) ?? null;
        }
        throw new JavaRuntimeError('NoSuchFieldError', `Campo desconhecido: ${expr.prop}`, expr.line);
      }
      case 'new': {
        if (expr.className === 'Scanner') {
          return { __kind: 'scanner', tokenQueue: [] };
        }
        if (expr.className === 'ArrayList') {
          return { __kind: 'list', items: [] };
        }
        if (expr.className === 'RuntimeException' || expr.className === 'Exception') {
          const msg = expr.args[0] ? javaToString(await this.evalExpr(expr.args[0], env)) : '';
          return { __kind: 'object', className: expr.className, fields: new Map([['message', msg]]) };
        }
        const cls = this.classes.get(expr.className);
        if (!cls) {
          throw new JavaRuntimeError('ClassNotFoundException', `Classe nao encontrada: ${expr.className}`, expr.line);
        }
        const obj: JavaObject = { __kind: 'object', className: cls.name, fields: new Map() };
        for (const f of cls.fields) {
          if (!f.isStatic) {
            const val = f.init ? await this.evalExpr(f.init, env) : this.defaultForType(f.type);
            obj.fields.set(f.name, val);
          }
        }
        const args: JavaVal[] = [];
        for (const a of expr.args) args.push(await this.evalExpr(a, env));
        const ctor = cls.constructors.find((c) => c.params.length === args.length);
        if (ctor) {
          await this.invokeMethod(cls.name, ctor, args, obj, expr.line);
        }
        return obj;
      }
      case 'call': {
        return this.evalCall(expr.callee, expr.args, env, expr.line);
      }
    }
  }

  private async assignTarget(target: Expr, val: JavaVal, env: Env, line: number): Promise<void> {
    if (target.kind === 'ident') {
      this.assignVar(env, target.name, val, line);
      return;
    }
    if (target.kind === 'index') {
      const arr = await this.evalExpr(target.object, env);
      const idx = Math.trunc(Number(await this.evalExpr(target.index, env)));
      if (!arr || typeof arr !== 'object' || arr.__kind !== 'array') {
        throw new JavaRuntimeError('NullPointerException', 'Array invalido na atribuicao', line);
      }
      if (idx < 0 || idx >= arr.items.length) {
        throw new JavaRuntimeError('ArrayIndexOutOfBoundsException', `Index ${idx} out of bounds`, line);
      }
      arr.items[idx] = val;
      return;
    }
    if (target.kind === 'member') {
      const obj = await this.evalExpr(target.object, env);
      if (!obj || typeof obj !== 'object' || obj.__kind !== 'object') {
        throw new JavaRuntimeError('NullPointerException', 'Objeto invalido na atribuicao de campo', line);
      }
      obj.fields.set(target.prop, val);
      return;
    }
    throw new JavaRuntimeError('IllegalStateException', 'Alvo invalido de atribuicao', line);
  }

  private async readScannerLine(): Promise<string> {
    const pausedAt = Date.now();
    const raw = await this.callbacks.onRequestStdin('Entrada Java (Scanner):');
    this.startTime += Date.now() - pausedAt;
    return raw;
  }

  private async evalCall(callee: Expr, argExprs: Expr[], env: Env, line: number): Promise<JavaVal> {
    const args: JavaVal[] = [];
    for (const a of argExprs) args.push(await this.evalExpr(a, env));

    // System.out.println / print / printf / System.err.println
    if (
      callee.kind === 'member' &&
      callee.object.kind === 'member' &&
      callee.object.object.kind === 'ident' &&
      callee.object.object.name === 'System' &&
      (callee.object.prop === 'out' || callee.object.prop === 'err')
    ) {
      const isErr = callee.object.prop === 'err';
      if (callee.prop === 'println') {
        this.emit(`${args.length ? javaToString(args[0]) : ''}\n`, isErr);
        return null;
      }
      if (callee.prop === 'print') {
        this.emit(args.length ? javaToString(args[0]) : '', isErr);
        return null;
      }
      if (callee.prop === 'printf') {
        const fmt = javaToString(args[0] ?? '');
        this.emit(formatPrintf(fmt, args.slice(1)), isErr);
        return null;
      }
    }

    // Static stdlib helpers: Math.*, Integer.*, Double.*, String.*, Arrays.*
    if (callee.kind === 'member' && callee.object.kind === 'ident') {
      const clsName = callee.object.name;
      const m = callee.prop;
      if (clsName === 'Math') {
        const n0 = Number(args[0] ?? 0), n1 = Number(args[1] ?? 0);
        if (m === 'sqrt') return Math.sqrt(n0);
        if (m === 'abs') return Math.abs(n0);
        if (m === 'pow') return Math.pow(n0, n1);
        if (m === 'max') return Math.max(n0, n1);
        if (m === 'min') return Math.min(n0, n1);
        if (m === 'round') return Math.round(n0);
        if (m === 'floor') return Math.floor(n0);
        if (m === 'ceil') return Math.ceil(n0);
        if (m === 'random') return Math.random();
      }
      if (clsName === 'Integer' && m === 'parseInt') {
        const parsed = parseInt(javaToString(args[0]), 10);
        if (Number.isNaN(parsed)) throw new JavaRuntimeError('NumberFormatException', `Entrada invalida: ${args[0]}`, line);
        return parsed;
      }
      if (clsName === 'Double' && m === 'parseDouble') {
        const parsed = Number(javaToString(args[0]));
        if (Number.isNaN(parsed)) throw new JavaRuntimeError('NumberFormatException', `Entrada invalida: ${args[0]}`, line);
        return parsed;
      }
      if (clsName === 'String' && m === 'valueOf') return javaToString(args[0] ?? 'null');
      if (clsName === 'Arrays') {
        const arr = args[0];
        if (m === 'toString' && arr && typeof arr === 'object' && arr.__kind === 'array') {
          return javaToString(arr);
        }
        if (m === 'sort' && arr && typeof arr === 'object' && arr.__kind === 'array') {
          arr.items.sort((a, b) => Number(a) - Number(b));
          return null;
        }
      }
      // Static method on user class
      const userCls = this.classes.get(clsName);
      if (userCls) {
        const meth = userCls.methods.find((mt) => mt.name === m && mt.params.length === args.length)
          ?? userCls.methods.find((mt) => mt.name === m);
        if (meth) return this.invokeMethod(userCls.name, meth, args, undefined, line);
      }
    }

    // Direct call to method on current class
    if (callee.kind === 'ident') {
      const cls = this.classes.get(env.currentClass);
      const meth =
        cls?.methods.find((mt) => mt.name === callee.name && mt.params.length === args.length) ??
        cls?.methods.find((mt) => mt.name === callee.name);
      if (meth && cls) {
        return this.invokeMethod(cls.name, meth, args, meth.isStatic ? undefined : env.thisObj, line);
      }
      throw new JavaRuntimeError('NoSuchMethodError', `Metodo nao encontrado: "${callee.name}"`, line);
    }

    // Instance method calls
    if (callee.kind === 'member') {
      const target = await this.evalExpr(callee.object, env);
      const m = callee.prop;

      if (typeof target === 'string') {
        if (m === 'length') return target.length;
        if (m === 'toUpperCase') return target.toUpperCase();
        if (m === 'toLowerCase') return target.toLowerCase();
        if (m === 'trim') return target.trim();
        if (m === 'charAt') return target.charAt(Number(args[0] ?? 0));
        if (m === 'substring') return args.length >= 2 ? target.substring(Number(args[0]), Number(args[1])) : target.substring(Number(args[0]));
        if (m === 'equals') return target === javaToString(args[0]);
        if (m === 'equalsIgnoreCase') return target.toLowerCase() === javaToString(args[0]).toLowerCase();
        if (m === 'contains') return target.includes(javaToString(args[0]));
        if (m === 'indexOf') return target.indexOf(javaToString(args[0]));
        if (m === 'replace') return target.split(javaToString(args[0])).join(javaToString(args[1]));
        if (m === 'split') return { __kind: 'array', elemType: 'String', items: target.split(javaToString(args[0])) };
      }

      if (target && typeof target === 'object' && target.__kind === 'scanner') {
        if (m === 'close') return null;
        if (m === 'nextLine') {
          if (target.tokenQueue.length > 0) {
            const rest = target.tokenQueue.join(' ');
            target.tokenQueue = [];
            return rest;
          }
          return this.readScannerLine();
        }
        const readNextToken = async (): Promise<string> => {
          while (target.tokenQueue.length === 0) {
            const raw = await this.readScannerLine();
            const parts = raw.trim().split(/\s+/).filter(Boolean);
            if (parts.length === 0) return '';
            target.tokenQueue.push(...parts);
          }
          return target.tokenQueue.shift() ?? '';
        };
        if (m === 'next') return readNextToken();
        if (m === 'nextInt') {
          const tok = await readNextToken();
          const num = parseInt(tok, 10);
          if (Number.isNaN(num)) throw new JavaRuntimeError('InputMismatchException', `Esperado inteiro, recebido "${tok}"`, line);
          return num;
        }
        if (m === 'nextDouble') {
          const tok = await readNextToken();
          const num = Number(tok);
          if (Number.isNaN(num)) throw new JavaRuntimeError('InputMismatchException', `Esperado numero, recebido "${tok}"`, line);
          return num;
        }
      }

      if (target && typeof target === 'object' && target.__kind === 'list') {
        if (m === 'add') { target.items.push(args[0] ?? null); return true; }
        if (m === 'get') {
          const idx = Math.trunc(Number(args[0]));
          if (idx < 0 || idx >= target.items.length) throw new JavaRuntimeError('IndexOutOfBoundsException', `Index ${idx}`, line);
          return target.items[idx];
        }
        if (m === 'set') {
          const idx = Math.trunc(Number(args[0]));
          const prev = target.items[idx];
          target.items[idx] = args[1] ?? null;
          return prev;
        }
        if (m === 'size') return target.items.length;
        if (m === 'contains') return target.items.includes(args[0] ?? null);
        if (m === 'remove') return target.items.splice(Math.trunc(Number(args[0])), 1)[0] ?? null;
        if (m === 'isEmpty') return target.items.length === 0;
      }

      if (target && typeof target === 'object' && target.__kind === 'object') {
        if (m === 'getMessage') return target.fields.get('message') ?? '';
        const cls = this.classes.get(target.className);
        const meth =
          cls?.methods.find((mt) => mt.name === m && mt.params.length === args.length) ??
          cls?.methods.find((mt) => mt.name === m);
        if (cls && meth) {
          return this.invokeMethod(cls.name, meth, args, target, line);
        }
      }

      throw new JavaRuntimeError('NoSuchMethodError', `Metodo desconhecido: ".${m}()"`, line);
    }

    throw new JavaRuntimeError('UnsupportedOperationException', 'Chamada de funcao invalida', line);
  }

  private async invokeMethod(
    className: string,
    method: MethodDecl,
    args: JavaVal[],
    thisObj: JavaObject | undefined,
    callLine: number
  ): Promise<JavaVal> {
    if (this.depth >= 200) {
      throw new JavaRuntimeError('StackOverflowError', `Recursao excessiva em ${className}.${method.name}`, callLine);
    }
    this.depth++;
    const methodEnv: Env = { parent: null, vars: new Map(), thisObj, currentClass: className };
    method.params.forEach((p, idx) => {
      methodEnv.vars.set(p.name, args[idx] ?? this.defaultForType(p.type));
    });
    try {
      await this.execStmt(method.body, methodEnv);
      return null;
    } catch (sig) {
      if (sig instanceof ReturnSignal) return sig.value;
      throw sig;
    } finally {
      this.depth--;
    }
  }

  async run(code: string): Promise<EngineExecutionResult> {
    this.startTime = Date.now();
    const diagnostics: Diagnostic[] = [];
    const engineLabel = 'Theodoro Java VM (Local Offline)';
    try {
      const tokens = tokenizeJava(code);
      const parser = new JavaParser(tokens);
      const decls = parser.parseProgram();
      for (const c of decls) {
        this.classes.set(c.name, c);
        this.staticFields.set(c.name, new Map());
      }
      // Initialize static fields
      for (const c of decls) {
        const sMap = this.staticFields.get(c.name)!;
        const initEnv: Env = { parent: null, vars: new Map(), currentClass: c.name };
        for (const f of c.fields) {
          if (f.isStatic) {
            sMap.set(f.name, f.init ? await this.evalExpr(f.init, initEnv) : this.defaultForType(f.type));
          }
        }
      }
      // Locate main(String[] args)
      let mainClass: ClassDecl | undefined;
      let mainMethod: MethodDecl | undefined;
      for (const c of decls) {
        const m = c.methods.find((mt) => mt.name === 'main' && mt.isStatic);
        if (m) {
          mainClass = c;
          mainMethod = m;
          break;
        }
      }
      if (!mainClass || !mainMethod) {
        throw new JavaSyntaxError('Metodo public static void main(String[] args) nao encontrado', 1, 1);
      }

      const argsArr: JavaArray = { __kind: 'array', elemType: 'String', items: [] };
      await this.invokeMethod(mainClass.name, mainMethod, [argsArr], undefined, mainMethod.line);

      return {
        status: 'ok',
        exitCode: 0,
        durationMs: Date.now() - this.startTime,
        engineLabel,
        stdout: this.stdout,
        stderr: this.stderr,
        diagnostics,
      };
    } catch (err) {
      if (err instanceof JavaSyntaxError) {
        const msg = `Erro de sintaxe Java (linha ${err.line}, col ${err.column}): ${err.message}\n`;
        this.emit(msg, true);
        diagnostics.push({ line: err.line, column: err.column, message: err.message, severity: 'error' });
      } else if (err instanceof JavaRuntimeError) {
        const msg = `Erro de execucao Java (linha ${err.line}): ${err.message}\n`;
        this.emit(msg, true);
        diagnostics.push({ line: err.line, column: 1, message: err.message, severity: 'error' });
      } else {
        const msg = `Erro Java: ${err instanceof Error ? err.message : String(err)}\n`;
        this.emit(msg, true);
        diagnostics.push({ line: 1, column: 1, message: msg.trim(), severity: 'error' });
      }
      return {
        status: this.stderr.includes('TimeoutException') ? 'timeout' : 'error',
        exitCode: 1,
        durationMs: Date.now() - this.startTime,
        engineLabel,
        stdout: this.stdout,
        stderr: this.stderr,
        diagnostics,
      };
    }
  }
}

export async function runJavaCode(
  code: string,
  callbacks: EngineCallbacks,
  limits: Partial<EngineLimits> = {}
): Promise<EngineExecutionResult> {
  const merged = { ...DEFAULT_ENGINE_LIMITS, ...limits };
  const vm = new JavaVm(merged, callbacks);
  return vm.run(code);
}

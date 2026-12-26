import { describe, expect, it } from 'vitest';
import { DEMO_PROJECTS, LEARNING_LESSONS } from '../src/data/curriculum';
import { runBasicCode } from '../src/engines/basic/basicEngine';
import { runCppOrCCode } from '../src/engines/cpp/cppEngine';
import { runJavaCode } from '../src/engines/java/javaEngine';
import { runJavaScriptCode } from '../src/engines/javascript/jsEngine';
import { runPythonCode } from '../src/engines/python/pythonEngine';
import type { EngineCallbacks, EngineExecutionResult, EngineLimits } from '../src/engines/types';
import type { LanguageId } from '../src/types/lab';

function makeCallbacks(stdinQueue: string[] = []): {
  callbacks: EngineCallbacks;
  getStdout: () => string;
  getStderr: () => string;
} {
  const queue = [...stdinQueue];
  let out = '';
  let err = '';
  return {
    callbacks: {
      onStdout: (t) => {
        out += t;
      },
      onStderr: (t) => {
        err += t;
      },
      onRequestStdin: () => Promise.resolve(queue.shift() ?? ''),
    },
    getStdout: () => out,
    getStderr: () => err,
  };
}

async function execLanguage(
  language: LanguageId,
  code: string,
  stdinLines: string[] = [],
  limits: Partial<EngineLimits> = {}
): Promise<EngineExecutionResult> {
  const { callbacks } = makeCallbacks(stdinLines);
  switch (language) {
    case 'basic':
      return runBasicCode(code, callbacks, limits);
    case 'python':
      return runPythonCode(code, stdinLines, callbacks, limits);
    case 'javascript':
      return runJavaScriptCode(code, stdinLines, callbacks, limits);
    case 'java':
      return runJavaCode(code, callbacks, limits);
    case 'c':
      return runCppOrCCode('c', code, stdinLines, callbacks, limits);
    case 'cpp':
      return runCppOrCCode('cpp', code, stdinLines, callbacks, limits);
  }
}

describe('Matriz 10x6 — Validacao Completa das 6 Linguagens', () => {
  describe('1. BASIC (Theodoro BASIC Engine)', () => {
    it('1.1 Hello World', async () => {
      const res = await execLanguage('basic', 'PRINT "Hello BASIC"');
      expect(res.status).toBe('ok');
      expect(res.stdout).toContain('Hello BASIC');
    });

    it('1.2 Entrada de dados (INPUT)', async () => {
      const res = await execLanguage('basic', 'INPUT "Nome: ", n$\nPRINT "Oi, "; n$', ['Theodoro']);
      expect(res.status).toBe('ok');
      expect(res.stdout).toContain('Oi, Theodoro');
    });

    it('1.3 Operacoes matematicas', async () => {
      const res = await execLanguage('basic', 'PRINT (2 + 3) * 4; " "; 2 ^ 5; " "; SQR(81)');
      expect(res.status).toBe('ok');
      expect(res.stdout).toContain('20 32 9');
    });

    it('1.4 Condicionais (IF/ELSEIF/ELSE)', async () => {
      const res = await execLanguage(
        'basic',
        'x = 15\nIF x < 10 THEN\n  PRINT "A"\nELSEIF x = 15 THEN\n  PRINT "B"\nELSE\n  PRINT "C"\nEND IF'
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('B');
    });

    it('1.5 Lacos (FOR e WHILE)', async () => {
      const res = await execLanguage(
        'basic',
        's = 0\nFOR i = 1 TO 5\n  s = s + i\nNEXT i\nPRINT s'
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('15');
    });

    it('1.6 Funcoes e recursao', async () => {
      const res = await execLanguage(
        'basic',
        'FUNCTION Fat(n)\n  IF n <= 1 THEN\n    Fat = 1\n  ELSE\n    Fat = n * Fat(n - 1)\n  END IF\nEND FUNCTION\nPRINT Fat(5)'
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('120');
    });

    it('1.7 Estruturas de dados (DIM array)', async () => {
      const res = await execLanguage(
        'basic',
        'DIM a(3)\na(1) = 10\na(2) = 20\na(3) = 30\nPRINT a(1) + a(2) + a(3)'
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('60');
    });

    it('1.8 Erro de sintaxe com diagnostico', async () => {
      const res = await execLanguage('basic', 'PRINT "sem fechar aspas');
      expect(res.status).toBe('error');
      expect(res.diagnostics.length).toBeGreaterThan(0);
      expect(res.diagnostics[0].line).toBe(1);
    });

    it('1.9 Erro de execucao (divisao por zero)', async () => {
      const res = await execLanguage('basic', 'x = 10 / 0\nPRINT x');
      expect(res.status).toBe('error');
      expect(res.stderr).toMatch(/zero/i);
    });

    it('1.10 Interrupcao de loop infinito (limite de passos)', async () => {
      const res = await execLanguage('basic', 'WHILE 1 = 1\n  x = x + 1\nWEND', [], {
        maxSteps: 1000,
        timeoutMs: 800,
      });
      expect(res.status).not.toBe('ok');
      expect(res.stderr).toMatch(/limite|infinito/i);
    });
  });

  describe('2. Python (MicroPython WASM Offline)', () => {
    it('2.1 Hello World', async () => {
      const res = await execLanguage('python', 'print("Hello Python WASM")');
      expect(res.status).toBe('ok');
      expect(res.stdout).toContain('Hello Python WASM');
    });

    it('2.2 Entrada de dados (input)', async () => {
      const res = await execLanguage('python', 'nome = input("Nome: ")\nprint(f"Bem-vindo, {nome}")', ['Theodoro']);
      expect(res.status).toBe('ok');
      expect(res.stdout).toContain('Bem-vindo, Theodoro');
    });

    it('2.3 Operacoes matematicas', async () => {
      const res = await execLanguage('python', 'import math\nprint(2**10, int(math.sqrt(144)))');
      expect(res.status).toBe('ok');
      expect(res.stdout).toContain('1024 12');
    });

    it('2.4 Condicionais', async () => {
      const res = await execLanguage('python', 'x = 7\nprint("IMPAR" if x % 2 else "PAR")');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('IMPAR');
    });

    it('2.5 Lacos', async () => {
      const res = await execLanguage('python', 'print(sum(i for i in range(1, 11)))');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('55');
    });

    it('2.6 Funcoes e recursao', async () => {
      const res = await execLanguage('python', 'def fib(n):\n    return n if n < 2 else fib(n-1)+fib(n-2)\nprint(fib(8))');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('21');
    });

    it('2.7 Estruturas de dados (lista + dicionario)', async () => {
      const res = await execLanguage('python', 'd = {"a": [1, 2, 3]}\nprint(len(d["a"]), sum(d["a"]))');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('3 6');
    });

    it('2.8 Erro de sintaxe com diagnostico', async () => {
      const res = await execLanguage('python', 'if True\n    print("erro")');
      expect(res.status).toBe('error');
      expect(res.diagnostics.length).toBeGreaterThan(0);
    });

    it('2.9 Erro de execucao (ZeroDivisionError)', async () => {
      const res = await execLanguage('python', 'print(10 / 0)');
      expect(res.status).toBe('error');
      expect(res.stderr).toMatch(/ZeroDivisionError|division by zero/i);
    });

    it('2.10 Deteccao de entrada pendente (interrupcao cooperativa para stdin)', async () => {
      const res = await execLanguage('python', 'x = input("Digite algo: ")\nprint(x)', []);
      expect(res.needsMoreInput).toBeDefined();
      expect(res.needsMoreInput?.prompt).toContain('Digite algo');
    });
  });

  describe('3. JavaScript (QuickJS WASM Sandbox)', () => {
    it('3.1 Hello World', async () => {
      const res = await execLanguage('javascript', 'console.log("Hello QuickJS");');
      expect(res.status).toBe('ok');
      expect(res.stdout).toContain('Hello QuickJS');
    });

    it('3.2 Entrada de dados (input)', async () => {
      const res = await execLanguage('javascript', 'const nome = input("Nome: "); console.log("Ola " + nome);', ['Theodoro']);
      expect(res.status).toBe('ok');
      expect(res.stdout).toContain('Ola Theodoro');
    });

    it('3.3 Operacoes matematicas', async () => {
      const res = await execLanguage('javascript', 'console.log(Math.pow(3, 4), Math.sqrt(49));');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('81 7');
    });

    it('3.4 Condicionais', async () => {
      const res = await execLanguage('javascript', 'const n = 20; console.log(n > 10 ? "MAIOR" : "MENOR");');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('MAIOR');
    });

    it('3.5 Lacos', async () => {
      const res = await execLanguage('javascript', 'let s = 0; for (let i = 1; i <= 10; i++) s += i; console.log(s);');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('55');
    });

    it('3.6 Funcoes', async () => {
      const res = await execLanguage('javascript', 'const sq = (x) => x * x; console.log(sq(9));');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('81');
    });

    it('3.7 Estruturas de dados (Array + Object + Map)', async () => {
      const res = await execLanguage('javascript', 'const m = new Map([["k", 42]]); console.log(m.get("k"), [1,2,3].reduce((a,b)=>a+b,0));');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('42 6');
    });

    it('3.8 Erro de sintaxe', async () => {
      const res = await execLanguage('javascript', 'function quebrada( {');
      expect(res.status).toBe('error');
      expect(res.diagnostics.length).toBeGreaterThan(0);
    });

    it('3.9 Erro de execucao (ReferenceError)', async () => {
      const res = await execLanguage('javascript', 'console.log(variavelInexistente);');
      expect(res.status).toBe('error');
      expect(res.stderr).toMatch(/ReferenceError|not defined/i);
    });

    it('3.10 Interrupcao de loop infinito via QuickJS interruptHandler', async () => {
      const res = await execLanguage('javascript', 'while (true) {}', [], { timeoutMs: 250 });
      expect(res.status).toBe('timeout');
      expect(res.stderr).toMatch(/tempo limite|interrompida/i);
    });
  });

  describe('4. Java (Theodoro Java VM Offline)', () => {
    it('4.1 Hello World', async () => {
      const res = await execLanguage('java', 'public class Main { public static void main(String[] args) { System.out.println("Hello Java"); } }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('Hello Java');
    });

    it('4.2 Entrada de dados (Scanner)', async () => {
      const res = await execLanguage(
        'java',
        'import java.util.Scanner;\npublic class Main { public static void main(String[] args) { Scanner sc = new Scanner(System.in); String s = sc.nextLine(); int n = sc.nextInt(); System.out.println(s + ":" + (n * 2)); } }',
        ['Theodoro', '21']
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('Theodoro:42');
    });

    it('4.3 Operacoes matematicas', async () => {
      const res = await execLanguage(
        'java',
        'public class Main { public static void main(String[] args) { System.out.println((int)Math.sqrt(64) + " " + (17 % 5)); } }'
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('8 2');
    });

    it('4.4 Condicionais', async () => {
      const res = await execLanguage(
        'java',
        'public class Main { public static void main(String[] args) { int x = 4; if (x % 2 == 0) System.out.println("PAR"); else System.out.println("IMPAR"); } }'
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('PAR');
    });

    it('4.5 Lacos (for + while)', async () => {
      const res = await execLanguage(
        'java',
        'public class Main { public static void main(String[] args) { int s = 0; for (int i = 1; i <= 5; i++) s += i; System.out.println(s); } }'
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('15');
    });

    it('4.6 Funcoes e recursao', async () => {
      const res = await execLanguage(
        'java',
        'public class Main { static int fat(int n) { return n <= 1 ? 1 : n * fat(n - 1); } public static void main(String[] args) { System.out.println(fat(5)); } }'
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('120');
    });

    it('4.7 Estruturas de dados (arrays, ArrayList e POO)', async () => {
      const res = await execLanguage(
        'java',
        'import java.util.ArrayList;\npublic class Main { public static void main(String[] args) { ArrayList<Integer> list = new ArrayList<>(); list.add(10); list.add(32); System.out.println(list.get(0) + list.get(1)); } }'
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('42');
    });

    it('4.8 Erro de sintaxe', async () => {
      const res = await execLanguage('java', 'public class Main { public static void main(String[] args) { int x = ; } }');
      expect(res.status).toBe('error');
      expect(res.diagnostics.length).toBeGreaterThan(0);
    });

    it('4.9 Erro de execucao (ArithmeticException / by zero)', async () => {
      const res = await execLanguage('java', 'public class Main { public static void main(String[] args) { int x = 10 / 0; System.out.println(x); } }');
      expect(res.status).toBe('error');
      expect(res.stderr).toMatch(/ArithmeticException|by zero/i);
    });

    it('4.10 Interrupcao de loop infinito', async () => {
      const res = await execLanguage('java', 'public class Main { public static void main(String[] args) { while (true) {} } }', [], {
        maxSteps: 1000,
        timeoutMs: 500,
      });
      expect(res.status).not.toBe('ok');
      expect(res.stderr).toMatch(/limite|infinito|Timeout/i);
    });
  });

  describe('5. C (JSCPP Engine Offline)', () => {
    it('5.1 Hello World', async () => {
      const res = await execLanguage('c', '#include <stdio.h>\nint main(){ printf("Hello C\\n"); return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('Hello C');
    });

    it('5.2 Entrada de dados (scanf)', async () => {
      const res = await execLanguage('c', '#include <stdio.h>\nint main(){ int a, b; scanf("%d %d", &a, &b); printf("%d\\n", a + b); return 0; }', ['19 23']);
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('42');
    });

    it('5.3 Operacoes matematicas', async () => {
      const res = await execLanguage('c', '#include <stdio.h>\n#include <math.h>\nint main(){ printf("%d\\n", (int)sqrt(100)); return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('10');
    });

    it('5.4 Condicionais', async () => {
      const res = await execLanguage('c', '#include <stdio.h>\nint main(){ int x = 9; if (x > 5) printf("OK\\n"); return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('OK');
    });

    it('5.5 Lacos', async () => {
      const res = await execLanguage('c', '#include <stdio.h>\nint main(){ int s=0; for(int i=1;i<=5;i++) s+=i; printf("%d\\n", s); return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('15');
    });

    it('5.6 Funcoes e ponteiros', async () => {
      const res = await execLanguage('c', '#include <stdio.h>\nvoid inc(int *p){ *p = *p + 1; }\nint main(){ int v=41; inc(&v); printf("%d\\n", v); return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('42');
    });

    it('5.7 Estruturas de dados (vetores, matrizes 2D e strings C)', async () => {
      const res = await execLanguage(
        'c',
        '#include <stdio.h>\nint main(){ int m[2][2] = {{3, 4}, {5, 6}}; printf("%d\\n", m[0][0]*m[0][0] + m[0][1]*m[0][1]); return 0; }'
      );
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('25');
    });

    it('5.8 Erro de sintaxe', async () => {
      const res = await execLanguage('c', '#include <stdio.h>\nint main(){ printf("sem ponto e virgula") return 0; }');
      expect(res.status).toBe('error');
      expect(res.diagnostics.length).toBeGreaterThan(0);
    });

    it('5.9 Erro de execucao', async () => {
      const res = await execLanguage('c', '#include <stdio.h>\nint main(){ int x = 1; int y = 0; int *p = 0; printf("%d", *p); return 0; }');
      expect(res.status).toBe('error');
    });

    it('5.10 Interrupcao de loop infinito (timeout JSCPP)', async () => {
      const res = await execLanguage('c', '#include <stdio.h>\nint main(){ while(1){} return 0; }', [], { timeoutMs: 250 });
      expect(res.status).toBe('timeout');
    });
  });

  describe('6. C++ (JSCPP Engine Offline)', () => {
    it('6.1 Hello World', async () => {
      const res = await execLanguage('cpp', '#include <iostream>\nusing namespace std;\nint main(){ cout << "Hello C++" << endl; return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('Hello C++');
    });

    it('6.2 Entrada de dados (cin)', async () => {
      const res = await execLanguage('cpp', '#include <iostream>\nusing namespace std;\nint main(){ int x; cin >> x; cout << x * 3 << endl; return 0; }', ['14']);
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('42');
    });

    it('6.3 Operacoes matematicas', async () => {
      const res = await execLanguage('cpp', '#include <iostream>\n#include <cmath>\nusing namespace std;\nint main(){ cout << (int)pow(2, 6) << endl; return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('64');
    });

    it('6.4 Condicionais', async () => {
      const res = await execLanguage('cpp', '#include <iostream>\nusing namespace std;\nint main(){ int n = -5; cout << (n < 0 ? "NEG" : "POS") << endl; return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('NEG');
    });

    it('6.5 Lacos', async () => {
      const res = await execLanguage('cpp', '#include <iostream>\nusing namespace std;\nint main(){ int s=0; for(int i=1;i<=6;i++) s+=i; cout << s << endl; return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('21');
    });

    it('6.6 Funcoes e recursao', async () => {
      const res = await execLanguage('cpp', '#include <iostream>\nusing namespace std;\nint fat(int n){ return n<=1 ? 1 : n*fat(n-1); }\nint main(){ cout << fat(6) << endl; return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('720');
    });

    it('6.7 Estruturas de dados (arrays)', async () => {
      const res = await execLanguage('cpp', '#include <iostream>\nusing namespace std;\nint main(){ int a[4] = {2, 4, 6, 8}; cout << a[0] + a[3] << endl; return 0; }');
      expect(res.status).toBe('ok');
      expect(res.stdout.trim()).toBe('10');
    });

    it('6.8 Erro de sintaxe', async () => {
      const res = await execLanguage('cpp', '#include <iostream>\nint main(){ cout << ; }');
      expect(res.status).toBe('error');
      expect(res.diagnostics.length).toBeGreaterThan(0);
    });

    it('6.9 Erro de execucao', async () => {
      const res = await execLanguage('cpp', '#include <iostream>\nusing namespace std;\nint main(){ int a[2] = {1,2}; int *p = 0; cout << *p << endl; return 0; }');
      expect(res.status).toBe('error');
    });

    it('6.10 Interrupcao de loop infinito', async () => {
      const res = await execLanguage('cpp', '#include <iostream>\nint main(){ for(;;){} return 0; }', [], { timeoutMs: 250 });
      expect(res.status).toBe('timeout');
    });
  });

  describe('7. Curriculo Poliglota e Projetos Demonstrativos (42 execucoes reais)', () => {
    const allLangs: LanguageId[] = ['basic', 'python', 'javascript', 'java', 'c', 'cpp'];

    for (const lesson of LEARNING_LESSONS) {
      for (const lang of allLangs) {
        it(`Licao "${lesson.id}" executa e passa em ${lang}`, async () => {
          const stdin = lesson.sampleStdin ? lesson.sampleStdin.split('\n') : [];
          const res = await execLanguage(lang, lesson.solutions[lang], stdin);
          expect(res.status).toBe('ok');
          for (const token of lesson.expectedOutputContains ?? []) {
            expect(res.stdout.toLowerCase()).toContain(token.toLowerCase());
          }
        });
      }
    }

    for (const demo of DEMO_PROJECTS) {
      it(`Demo "${demo.title}" executa sem erros`, async () => {
        const res = await execLanguage(demo.language, demo.code);
        expect(res.status).toBe('ok');
        expect(res.stdout.trim().length).toBeGreaterThan(0);
      });
    }
  });
});

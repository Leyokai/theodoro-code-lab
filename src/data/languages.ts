import type { LanguageId, LanguageSpec } from '../types/lab';

export const LANGUAGES: Record<LanguageId, LanguageSpec> = {
  basic: {
    id: 'basic',
    name: 'BASIC',
    shortName: 'BAS',
    extension: '.bas',
    defaultFileName: 'main.bas',
    accent: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.14)',
    category: 'interpreted-local',
    categoryLabel: 'Interpretada (Local / Offline)',
    offlineEngineName: 'Theodoro BASIC Híbrido (PC + RFO Android)',
    license: 'MIT',
    summary: 'BASIC híbrido compatível com PC (QBasic/SmallBASIC) e Android (RFO BASIC! / livro de programação: TTS, gráficos GR.*, sensores, GPS, áudio e diálogos).',
    auxKeys: ['PRINT ', 'INPUT ', 'tts.speak ', 'pause ', 'IF ', 'THEN', 'ENDIF', 'DO', 'UNTIL 0', 'FOR ', 'NEXT', 'gr.open ', '()', '[]', '""', '='],
    starterCode: `' THEODORO CODE LAB — Bem-vindo ao BASIC!
PRINT "=== THEODORO CODE LAB (BASIC) ==="
INPUT "Qual e o seu nome? ", nome$
PRINT "Ola, "; nome$; "! Vamos calcular os quadrados:"

FOR i = 1 TO 5
  PRINT i; " ^ 2 = "; i * i
NEXT i

FUNCTION Dobro(n)
  Dobro = n * 2
END FUNCTION

PRINT "Dobro de 21 = "; Dobro(21)
`,
  },
  python: {
    id: 'python',
    name: 'Python',
    shortName: 'PY',
    extension: '.py',
    defaultFileName: 'main.py',
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.14)',
    category: 'wasm-vm-local',
    categoryLabel: 'WebAssembly VM (Local / Offline)',
    offlineEngineName: 'MicroPython WASM (100% Offline)',
    nativeEngineName: 'CPython 3 (Ponte Local)',
    license: 'MIT',
    summary: 'Python 3 real rodando em WebAssembly no navegador (f-strings, listas, dicionários, classes, math, json).',
    auxKeys: ['def ', 'return ', 'for ', 'if ', 'elif ', 'print()', 'input()', ':', '()', '[]', '{}', '""', '==', '!='],
    starterCode: `# THEODORO CODE LAB — Python 3 (MicroPython WASM Offline)
print("=== THEODORO CODE LAB (Python) ===")
nome = input("Qual e o seu nome? ")
print(f"Ola, {nome}! Explorando potencias de 2:")

potencias = [2 ** i for i in range(1, 6)]
for idx, valor in enumerate(potencias, start=1):
    print(f"2^{idx} = {valor}")

print("Soma total:", sum(potencias))
`,
  },
  javascript: {
    id: 'javascript',
    name: 'JavaScript',
    shortName: 'JS',
    extension: '.js',
    defaultFileName: 'main.js',
    accent: '#FACC15',
    accentSoft: 'rgba(250, 204, 21, 0.14)',
    category: 'wasm-vm-local',
    categoryLabel: 'WebAssembly Sandbox VM (Offline)',
    offlineEngineName: 'QuickJS WASM (Sandbox com Limite de Memória)',
    license: 'MIT',
    summary: 'ES2023 moderno em máquina virtual QuickJS WebAssembly isolada, com limite real de memória e interrupção segura.',
    auxKeys: ['const ', 'let ', 'function ', '=>', 'console.log()', 'input()', '{}', '()', '[]', '""', ';', '===', '&&', '||'],
    starterCode: `// THEODORO CODE LAB — JavaScript ES2023 (QuickJS WASM Sandbox)
console.log("=== THEODORO CODE LAB (JavaScript) ===");
const nome = input("Qual e o seu nome? ");
console.log(\`Ola, \${nome}! Calculando sequencia de Fibonacci:\`);

function fibonacci(n) {
  const seq = [0, 1];
  for (let i = 2; i < n; i++) {
    seq.push(seq[i - 1] + seq[i - 2]);
  }
  return seq.slice(0, n);
}

console.log("Primeiros 8 termos:", fibonacci(8).join(", "));
`,
  },
  java: {
    id: 'java',
    name: 'Java',
    shortName: 'JAVA',
    extension: '.java',
    defaultFileName: 'Main.java',
    accent: '#F97316',
    accentSoft: 'rgba(249, 115, 22, 0.14)',
    category: 'vm-local-or-native-compiled',
    categoryLabel: 'VM Local Offline / OpenJDK 21 Compilado',
    offlineEngineName: 'Theodoro Java VM (Offline)',
    nativeEngineName: 'OpenJDK 21 (javac + java via Ponte Local)',
    license: 'MIT / OpenJDK Local',
    summary: 'Executa localmente offline na Theodoro Java VM e compila nativamente com OpenJDK 21 quando a Ponte Local está ativa.',
    auxKeys: ['public ', 'static ', 'void ', 'class ', 'System.out.println()', 'Scanner', '{}', '()', '[]', '""', ';', '==', '!='],
    starterCode: `// THEODORO CODE LAB — Java
import java.util.Scanner;

public class Main {
    static int fatorial(int n) {
        int res = 1;
        for (int i = 2; i <= n; i++) {
            res = res * i;
        }
        return res;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.println("=== THEODORO CODE LAB (Java) ===");
        System.out.print("Qual e o seu nome? ");
        String nome = sc.nextLine();
        System.out.println("Ola, " + nome + "!");
        for (int n = 1; n <= 6; n++) {
            System.out.println(n + "! = " + fatorial(n));
        }
    }
}
`,
  },
  c: {
    id: 'c',
    name: 'C',
    shortName: 'C',
    extension: '.c',
    defaultFileName: 'main.c',
    accent: '#6366F1',
    accentSoft: 'rgba(99, 102, 241, 0.14)',
    category: 'interpreted-local-or-native-compiled',
    categoryLabel: 'Interpretada Offline (JSCPP) / GCC Local',
    offlineEngineName: 'JSCPP C/C++ Engine (Offline)',
    nativeEngineName: 'GCC (Ponte Local)',
    license: 'MIT',
    summary: 'Linguagem C com stdio.h, printf, scanf, ponteiros, structs, arrays e funções executando localmente em Web Worker.',
    auxKeys: ['#include ', 'printf()', 'scanf()', 'int ', 'return ', '{}', '()', '[]', '""', ';', '&', '*', '->', '%d'],
    starterCode: `/* THEODORO CODE LAB — Linguagem C */
#include <stdio.h>

int somaAte(int n) {
    int total = 0;
    for (int i = 1; i <= n; i++) {
        total += i;
    }
    return total;
}

int main() {
    int limite = 10;
    printf("=== THEODORO CODE LAB (C) ===\\n");
    printf("Digite um numero inteiro (ex: 10): ");
    if (scanf("%d", &limite) != 1) {
        limite = 10;
    }
    printf("Soma de 1 ate %d = %d\\n", limite, somaAte(limite));
    return 0;
}
`,
  },
  cpp: {
    id: 'cpp',
    name: 'C++',
    shortName: 'C++',
    extension: '.cpp',
    defaultFileName: 'main.cpp',
    accent: '#A855F7',
    accentSoft: 'rgba(168, 85, 247, 0.14)',
    category: 'interpreted-local-or-native-compiled',
    categoryLabel: 'Interpretada Offline (JSCPP) / G++ Local',
    offlineEngineName: 'JSCPP C/C++ Engine (Offline)',
    nativeEngineName: 'G++ (Ponte Local)',
    license: 'MIT',
    summary: 'C++ com iostream, cin, cout, funções, structs, ponteiros e algoritmos executando 100% offline no navegador.',
    auxKeys: ['#include ', 'cout << ', 'cin >> ', 'endl', 'int ', 'for ', '{}', '()', '[]', '""', ';', '<<', '>>', '::'],
    starterCode: `// THEODORO CODE LAB — Linguagem C++
#include <iostream>
using namespace std;

int maximo(int a, int b) {
    return (a > b) ? a : b;
}

int main() {
    int x = 12, y = 27;
    cout << "=== THEODORO CODE LAB (C++) ===" << endl;
    cout << "Digite dois numeros inteiros: ";
    if (cin >> x >> y) {
        cout << "Maior valor entre " << x << " e " << y << " = " << maximo(x, y) << endl;
    } else {
        cout << "Maior valor padrao = " << maximo(12, 27) << endl;
    }
    return 0;
}
`,
  },
};

export const LANGUAGE_LIST: LanguageSpec[] = [
  LANGUAGES.basic,
  LANGUAGES.python,
  LANGUAGES.javascript,
  LANGUAGES.java,
  LANGUAGES.c,
  LANGUAGES.cpp,
];

export function detectLanguageFromFileName(fileName: string): LanguageId {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.bas')) return 'basic';
  if (lower.endsWith('.py')) return 'python';
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) return 'javascript';
  if (lower.endsWith('.java')) return 'java';
  if (lower.endsWith('.cpp') || lower.endsWith('.cc') || lower.endsWith('.cxx') || lower.endsWith('.hpp')) return 'cpp';
  if (lower.endsWith('.c') || lower.endsWith('.h')) return 'c';
  return 'python';
}

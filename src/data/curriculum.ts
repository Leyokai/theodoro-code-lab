import type { DemoProjectSpec, LearningLesson } from '../types/lab';

export const LEARNING_LESSONS: LearningLesson[] = [
  {
    id: 'lesson_01_hello',
    title: '1. Primeiro Programa e Saida no Console',
    level: 'Iniciante',
    category: 'Fundamentos',
    summary: 'Aprenda como cada linguagem envia texto formatado para o console padrao (stdout).',
    conceptExplanation:
      'Todo programa comeca comunicando resultados ao usuario. Em BASIC usamos PRINT, em Python print(), em JavaScript console.log(), em Java System.out.println(), em C printf() e em C++ cout <<. Apesar das sintaxes diferentes, todos escrevem no fluxo padrao de saida (stdout).',
    challengePrompt:
      'Imprima a saudacao "Ola, Theodoro Code Lab!" seguida pelo resultado da expressao 7 * 6.',
    expectedOutputContains: ['Theodoro Code Lab', '42'],
    solutions: {
      basic: `PRINT "Ola, Theodoro Code Lab!"
PRINT "Resultado: "; 7 * 6
`,
      python: `print("Ola, Theodoro Code Lab!")
print("Resultado:", 7 * 6)
`,
      javascript: `console.log("Ola, Theodoro Code Lab!");
console.log("Resultado:", 7 * 6);
`,
      java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Ola, Theodoro Code Lab!");
        System.out.println("Resultado: " + (7 * 6));
    }
}
`,
      c: `#include <stdio.h>

int main() {
    printf("Ola, Theodoro Code Lab!\\n");
    printf("Resultado: %d\\n", 7 * 6);
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Ola, Theodoro Code Lab!" << endl;
    cout << "Resultado: " << (7 * 6) << endl;
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_02_conditionals',
    title: '2. Decisoes e Condicionais (Par ou Impar)',
    level: 'Iniciante',
    category: 'Lógica',
    summary: 'Use estruturas IF/ELSE e o operador de resto da divisao (modulo) para tomar decisoes.',
    conceptExplanation:
      'Condicionais permitem que o computador escolha caminhos diferentes conforme os dados. Para saber se um numero inteiro e par, verificamos se o resto da divisao por 2 e igual a zero (MOD em BASIC, % nas linguagens da familia C/Python/Java/JS).',
    challengePrompt:
      'Leia um numero inteiro da entrada (teste com 18) e imprima "PAR" se for divisivel por 2 ou "IMPAR" caso contrario.',
    sampleStdin: '18',
    expectedOutputContains: ['PAR'],
    solutions: {
      basic: `INPUT "Numero: ", n
IF n MOD 2 = 0 THEN
  PRINT n; " e PAR"
ELSE
  PRINT n; " e IMPAR"
END IF
`,
      python: `n = int(input("Numero: "))
if n % 2 == 0:
    print(f"{n} e PAR")
else:
    print(f"{n} e IMPAR")
`,
      javascript: `const n = Number(input("Numero: "));
if (n % 2 === 0) {
  console.log(n + " e PAR");
} else {
  console.log(n + " e IMPAR");
}
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        if (n % 2 == 0) {
            System.out.println(n + " e PAR");
        } else {
            System.out.println(n + " e IMPAR");
        }
    }
}
`,
      c: `#include <stdio.h>

int main() {
    int n;
    scanf("%d", &n);
    if (n % 2 == 0) {
        printf("%d e PAR\\n", n);
    } else {
        printf("%d e IMPAR\\n", n);
    }
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    if (n % 2 == 0) {
        cout << n << " e PAR" << endl;
    } else {
        cout << n << " e IMPAR" << endl;
    }
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_03_loops',
    title: '3. Lacos de Repeticao e Soma Acumulada',
    level: 'Iniciante',
    category: 'Laços',
    summary: 'Automatize repeticoes com FOR para somar os numeros de 1 ate 100.',
    conceptExplanation:
      'Computadores brilham em repeticoes rapidas. Com um laco FOR e uma variavel acumuladora (soma), calculamos 1 + 2 + ... + 100 = 5050 em menos de 1 milissegundo em qualquer linguagem.',
    challengePrompt:
      'Calcule a soma de todos os inteiros de 1 ate 100 usando um laco FOR e imprima o resultado 5050.',
    expectedOutputContains: ['5050'],
    solutions: {
      basic: `soma = 0
FOR i = 1 TO 100
  soma = soma + i
NEXT i
PRINT "Soma de 1 a 100 = "; soma
`,
      python: `soma = 0
for i in range(1, 101):
    soma += i
print("Soma de 1 a 100 =", soma)
`,
      javascript: `let soma = 0;
for (let i = 1; i <= 100; i++) {
  soma += i;
}
console.log("Soma de 1 a 100 =", soma);
`,
      java: `public class Main {
    public static void main(String[] args) {
        int soma = 0;
        for (int i = 1; i <= 100; i++) {
            soma += i;
        }
        System.out.println("Soma de 1 a 100 = " + soma);
    }
}
`,
      c: `#include <stdio.h>

int main() {
    int soma = 0;
    for (int i = 1; i <= 100; i++) {
        soma += i;
    }
    printf("Soma de 1 a 100 = %d\\n", soma);
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    int soma = 0;
    for (int i = 1; i <= 100; i++) {
        soma += i;
    }
    cout << "Soma de 1 a 100 = " << soma << endl;
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_04_functions',
    title: '4. Funcoes e Recursao (Fatorial)',
    level: 'Intermediário',
    category: 'Funções',
    summary: 'Organize logica reutilizavel em funcoes e observe como uma funcao pode chamar a si mesma.',
    conceptExplanation:
      'Funcoes dividem problemas complexos em blocos nomeados e reutilizaveis. Na recursao, uma funcao resolve um caso base (0! = 1) e reduz o problema (n! = n * (n - 1)!). Compare a assinatura de funcoes em linguagens dinamicas (Python/JS/BASIC) e estaticamente tipadas (Java/C/C++).',
    challengePrompt: 'Implemente uma funcao recursiva fatorial(n) e exiba fatorial(6) = 720.',
    expectedOutputContains: ['720'],
    solutions: {
      basic: `FUNCTION Fatorial(n)
  IF n <= 1 THEN
    Fatorial = 1
  ELSE
    Fatorial = n * Fatorial(n - 1)
  END IF
END FUNCTION

PRINT "6! = "; Fatorial(6)
`,
      python: `def fatorial(n):
    if n <= 1:
        return 1
    return n * fatorial(n - 1)

print("6! =", fatorial(6))
`,
      javascript: `function fatorial(n) {
  if (n <= 1) return 1;
  return n * fatorial(n - 1);
}

console.log("6! =", fatorial(6));
`,
      java: `public class Main {
    static int fatorial(int n) {
        if (n <= 1) return 1;
        return n * fatorial(n - 1);
    }

    public static void main(String[] args) {
        System.out.println("6! = " + fatorial(6));
    }
}
`,
      c: `#include <stdio.h>

int fatorial(int n) {
    if (n <= 1) return 1;
    return n * fatorial(n - 1);
}

int main() {
    printf("6! = %d\\n", fatorial(6));
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int fatorial(int n) {
    if (n <= 1) return 1;
    return n * fatorial(n - 1);
}

int main() {
    cout << "6! = " << fatorial(6) << endl;
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_05_arrays',
    title: '5. Vetores, Listas e Busca do Maior Elemento',
    level: 'Intermediário',
    category: 'Estruturas',
    summary: 'Armazene colecoes de valores em arrays/listas e encontre o maior valor e a media.',
    conceptExplanation:
      'Estruturas de dados agrupam multiplos valores sob um unico nome. Em BASIC usamos DIM notas(5), em Python listas [...], em JavaScript arrays, e em Java/C/C++ arrays tipados int[]. Percorrer a colecao mantendo o maior valor encontrado e um padrao classico da ciencia da computacao.',
    challengePrompt:
      'Armazene as notas [7, 10, 8, 9, 6], encontre a maior nota (10) e calcule a media (8).',
    expectedOutputContains: ['10', '8'],
    solutions: {
      basic: `DIM notas(5)
notas(1) = 7
notas(2) = 10
notas(3) = 8
notas(4) = 9
notas(5) = 6

maior = notas(1)
soma = 0
FOR i = 1 TO 5
  IF notas(i) > maior THEN maior = notas(i)
  soma = soma + notas(i)
NEXT i

PRINT "Maior nota: "; maior
PRINT "Media: "; soma / 5
`,
      python: `notas = [7, 10, 8, 9, 6]
maior = max(notas)
media = sum(notas) / len(notas)
print("Maior nota:", maior)
print("Media:", media)
`,
      javascript: `const notas = [7, 10, 8, 9, 6];
let maior = notas[0];
let soma = 0;
for (const n of notas) {
  if (n > maior) maior = n;
  soma += n;
}
console.log("Maior nota:", maior);
console.log("Media:", soma / notas.length);
`,
      java: `public class Main {
    public static void main(String[] args) {
        int[] notas = {7, 10, 8, 9, 6};
        int maior = notas[0];
        int soma = 0;
        for (int n : notas) {
            if (n > maior) maior = n;
            soma += n;
        }
        System.out.println("Maior nota: " + maior);
        System.out.println("Media: " + (soma / (double) notas.length));
    }
}
`,
      c: `#include <stdio.h>

int main() {
    int notas[5] = {7, 10, 8, 9, 6};
    int maior = notas[0];
    int soma = 0;
    for (int i = 0; i < 5; i++) {
        if (notas[i] > maior) maior = notas[i];
        soma += notas[i];
    }
    printf("Maior nota: %d\\n", maior);
    printf("Media: %.1f\\n", soma / 5.0);
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    int notas[5] = {7, 10, 8, 9, 6};
    int maior = notas[0];
    int soma = 0;
    for (int i = 0; i < 5; i++) {
        if (notas[i] > maior) maior = notas[i];
        soma += notas[i];
    }
    cout << "Maior nota: " << maior << endl;
    cout << "Media: " << (soma / 5.0) << endl;
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_06_primes',
    title: '6. Desafio: Detector de Numeros Primos',
    level: 'Avançado',
    category: 'Desafios',
    summary: 'Combine funcoes, lacos otimizados e condicionais para listar todos os primos ate 30.',
    conceptExplanation:
      'Um numero primo maior que 1 so e divisivel por 1 e por ele mesmo. Em vez de testar divisores ate n-1, basta testar ate a raiz quadrada de n (d * d <= n), reduzindo drasticamente o numero de operacoes!',
    challengePrompt: 'Liste todos os numeros primos de 2 ate 30 (deve incluir 2, 13, 29).',
    expectedOutputContains: ['2', '13', '29'],
    solutions: {
      basic: `FUNCTION EhPrimo(n)
  IF n < 2 THEN
    EhPrimo = 0
    EXIT FUNCTION
  END IF
  d = 2
  WHILE d * d <= n
    IF n MOD d = 0 THEN
      EhPrimo = 0
      EXIT FUNCTION
    END IF
    d = d + 1
  WEND
  EhPrimo = 1
END FUNCTION

PRINT "Primos ate 30:"
FOR k = 2 TO 30
  IF EhPrimo(k) = 1 THEN PRINT k; " ";
NEXT k
PRINT ""
`,
      python: `def eh_primo(n):
    if n < 2:
        return False
    d = 2
    while d * d <= n:
        if n % d == 0:
            return False
        d += 1
    return True

primos = [n for n in range(2, 31) if eh_primo(n)]
print("Primos ate 30:", primos)
`,
      javascript: `function ehPrimo(n) {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) return false;
  }
  return true;
}

const primos = [];
for (let n = 2; n <= 30; n++) {
  if (ehPrimo(n)) primos.push(n);
}
console.log("Primos ate 30:", primos.join(", "));
`,
      java: `public class Main {
    static boolean ehPrimo(int n) {
        if (n < 2) return false;
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        System.out.print("Primos ate 30: ");
        for (int n = 2; n <= 30; n++) {
            if (ehPrimo(n)) System.out.print(n + " ");
        }
        System.out.println();
    }
}
`,
      c: `#include <stdio.h>

int ehPrimo(int n) {
    if (n < 2) return 0;
    for (int d = 2; d * d <= n; d++) {
        if (n % d == 0) return 0;
    }
    return 1;
}

int main() {
    printf("Primos ate 30: ");
    for (int n = 2; n <= 30; n++) {
        if (ehPrimo(n)) printf("%d ", n);
    }
    printf("\\n");
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

bool ehPrimo(int n) {
    if (n < 2) return false;
    for (int d = 2; d * d <= n; d++) {
        if (n % d == 0) return false;
    }
    return true;
}

int main() {
    cout << "Primos ate 30: ";
    for (int n = 2; n <= 30; n++) {
        if (ehPrimo(n)) cout << n << " ";
    }
    cout << endl;
    return 0;
}
`,
    },
  },
];

export const DEMO_PROJECTS: DemoProjectSpec[] = [
  {
    id: 'demo_basic_rfo_android',
    title: 'Assistente Falante + Grafico (BASIC! Android/PC)',
    description: 'Demonstra TTS (voz real), som musical (tone), popup e circulo no Canvas 2D (gr.*) compativeis com Android e PC.',
    language: 'basic',
    fileName: 'assistente_rfo.bas',
    code: `% Exemplo original compativel com BASIC! (Android) e PC
tts.init
tts.speak "Ola! Laboratorio Theodoro pronto para falar e desenhar."
tone 528, 180
tone 660, 180
tone 784, 240
popup ("Voz e grafico acionados com sucesso!")

gr.open 255, 10, 18, 36
gr.screen w, h
gr.color 255, 56, 189, 248
gr.circle c1, w / 2, h / 2, 70
gr.color 255, 245, 158, 11
gr.text.size 22
gr.text.draw t1, 55, 80, "THEODORO LAB!"
gr.render
tts.stop
`,
  },
  {
    id: 'demo_basic_cipher',
    title: 'Codificador de Cesar (BASIC)',
    description: 'Criptografa uma palavra deslocando letras com ASC e CHR$.',
    language: 'basic',
    fileName: 'cifra_cesar.bas',
    code: `' Cifra de Cesar em BASIC
PRINT "=== CIFRA DE CESAR ==="
texto$ = "THEODORO"
desloc = 3
saida$ = ""

FOR i = 1 TO LEN(texto$)
  c$ = MID$(texto$, i, 1)
  codigo = ASC(c$) - 65
  novo = (codigo + desloc) MOD 26
  saida$ = saida$ + CHR$(novo + 65)
NEXT i

PRINT "Original:    "; texto$
PRINT "Criptograf.: "; saida$
`,
  },
  {
    id: 'demo_py_stats',
    title: 'Analisador de Telemetria (Python)',
    description: 'Calcula media, mediana, minimo e maximo de leituras de sensores.',
    language: 'python',
    fileName: 'telemetria.py',
    code: `# Analisador de Telemetria em Python (MicroPython WASM)
leituras = [22.4, 23.1, 21.8, 25.0, 24.3, 22.9, 23.7]
ordenadas = sorted(leituras)
meio = len(ordenadas) // 2
mediana = ordenadas[meio]

print("=== RELATORIO DE TELEMETRIA ===")
print("Amostras:", len(leituras))
print(f"Minimo:  {min(leituras):.1f} C")
print(f"Maximo:  {max(leituras):.1f} C")
print(f"Media:   {sum(leituras)/len(leituras):.2f} C")
print(f"Mediana: {mediana:.1f} C")
`,
  },
  {
    id: 'demo_js_rpn',
    title: 'Avaliador de Expressoes RPN (JavaScript)',
    description: 'Usa uma pilha (stack) para avaliar expressoes em notacao polonesa reversa.',
    language: 'javascript',
    fileName: 'pilha_rpn.js',
    code: `// Avaliador de Notacao Polonesa Reversa (Pilha)
function avaliarRPN(expr) {
  const pilha = [];
  for (const token of expr.split(" ")) {
    if (["+", "-", "*", "/"].includes(token)) {
      const b = pilha.pop();
      const a = pilha.pop();
      if (token === "+") pilha.push(a + b);
      if (token === "-") pilha.push(a - b);
      if (token === "*") pilha.push(a * b);
      if (token === "/") pilha.push(a / b);
    } else {
      pilha.push(Number(token));
    }
  }
  return pilha.pop();
}

const expressao = "5 1 2 + 4 * + 3 -";
console.log("Expressao RPN:", expressao);
console.log("Resultado:", avaliarRPN(expressao));
`,
  },
  {
    id: 'demo_java_oop',
    title: 'Robo Explorador POO (Java)',
    description: 'Demonstra classes, construtores, estado interno e metodos em Java.',
    language: 'java',
    fileName: 'RoboDemo.java',
    code: `// Demonstracao de Orientacao a Objetos em Java
class Robo {
    String nome;
    int energia;
    int passos;

    Robo(String nome, int energiaInicial) {
        this.nome = nome;
        this.energia = energiaInicial;
        this.passos = 0;
    }

    void explorar(int distancia) {
        if (this.energia >= distancia * 2) {
            this.passos += distancia;
            this.energia -= distancia * 2;
            System.out.println(this.nome + " avancou " + distancia + "m (energia: " + this.energia + "%)");
        } else {
            System.out.println(this.nome + ": energia insuficiente!");
        }
    }
}

public class Main {
    public static void main(String[] args) {
        Robo r = new Robo("TheoBot-01", 100);
        r.explorar(15);
        r.explorar(20);
        System.out.println("Total percorrido: " + r.passos + " metros.");
    }
}
`,
  },
  {
    id: 'demo_c_pointers',
    title: 'Troca com Ponteiros e Vetor (C)',
    description: 'Demonstra enderecos de memoria, ponteiros e inversao de vetor em C.',
    language: 'c',
    fileName: 'ponteiros.c',
    code: `/* Inversao de vetor usando ponteiros em C */
#include <stdio.h>

void trocar(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int main() {
    int v[6] = {10, 20, 30, 40, 50, 60};
    for (int i = 0; i < 3; i++) {
        trocar(&v[i], &v[5 - i]);
    }
    printf("Vetor invertido: ");
    for (int i = 0; i < 6; i++) {
        printf("%d ", v[i]);
    }
    printf("\\n");
    return 0;
}
`,
  },
  {
    id: 'demo_cpp_sort',
    title: 'Ordenacao Bubble Sort (C++)',
    description: 'Implementacao classica de ordenacao crescente com contagem de trocas.',
    language: 'cpp',
    fileName: 'bubble_sort.cpp',
    code: `// Bubble Sort em C++
#include <iostream>
using namespace std;

int main() {
    int dados[6] = {42, 7, 19, 3, 28, 11};
    int n = 6, trocas = 0;

    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (dados[j] > dados[j + 1]) {
                int tmp = dados[j];
                dados[j] = dados[j + 1];
                dados[j + 1] = tmp;
                trocas++;
            }
        }
    }

    cout << "Ordenado: ";
    for (int i = 0; i < n; i++) cout << dados[i] << " ";
    cout << endl << "Total de trocas: " << trocas << endl;
    return 0;
}
`,
  },
];

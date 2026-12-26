import type { DemoProjectSpec, LearningLesson } from '../types/lab';

export const BOOK_COMPANION_URL = 'https://www.livroprogramacaociranda.com.br/';

export const THEODORO_CAVERNA_CORRIGIDA_BAS = `' === A CAVERNA DO TESOURO ===
' Criado por Theodoro (versao corrigida e pronta para expandir!)
PRINT "=== A CAVERNA DO TESOURO ==="
PRINT "Qual é o nome do herói?"
INPUT heroi$

pontos = 0

PRINT ""
PRINT "Bem-vindo, " + heroi$ + "! Você encontrou duas portas."
PRINT "Digite 1 para a Porta de Ouro ou 2 para a Porta de Madeira:"
PRINT "Dica: nem tudo que reluz é ouro!"
INPUT escolha1

IF escolha1 = 1 THEN
  PRINT "Era uma armadilha! Você perdeu 5 pontos."
  pontos = pontos - 5
ELSEIF escolha1 = 2 THEN
  PRINT "Boa! Você achou um baú com moedas! +10 pontos."
  pontos = pontos + 10
ELSE
  PRINT "Você ficou indeciso e tropeçou na pedra! 0 pontos."
END IF

PRINT ""
PRINT "Agora um dragão bloqueia a saída!"
PRINT "Digite 1 para lutar ou 2 para oferecer comida:"
INPUT escolha2

IF escolha2 = 1 THEN
  PRINT "O dragão era muito forte! Você fugiu por pouco. +5 pontos."
  pontos = pontos + 5
ELSEIF escolha2 = 2 THEN
  PRINT "O dragão adorou e virou seu amigo! +20 pontos."
  pontos = pontos + 20
ELSE
  PRINT "O dragão bocejou e deixou você passar. +0 pontos."
END IF

PRINT ""
PRINT "VOCÊ PASSOU PELA PORTA, MAS DENTRO DA SALA TINHAM MAIS 2 PORTAS!"
PRINT "Escolha 1 para a Porta de Cristal ou 2 para a Porta de Papelão:"
INPUT escolha3

IF escolha3 = 1 THEN
  PRINT "É uma armadilha! Você perdeu 5 pontos."
  pontos = pontos - 5
ELSEIF escolha3 = 2 THEN
  PRINT "Você encontrou um baú secreto com moedas! +20 pontos."
  pontos = pontos + 20
ELSE
  PRINT "Você saiu pelos fundos sem abrir nenhuma porta. +0 pontos."
END IF

PRINT ""
PRINT "=== FIM DA AVENTURA ==="
PRINT "Herói: " + heroi$
PRINT "Pontuação final: "; pontos

IF pontos >= 40 THEN
  PRINT "INCRÍVEL! VOCÊ É UMA LENDA — MESTRE SUPREMO DA CAVERNA!"
ELSEIF pontos >= 25 THEN
  PRINT "VOCÊ É UMA LENDA!"
ELSE
  PRINT "Boa aventura! Tente de novo para fazer mais pontos."
END IF
`;

export const LEARNING_LESSONS: LearningLesson[] = [
  {
    id: 'lesson_01_hello',
    title: '1. Oi, Computador! (Escrevendo na Tela)',
    level: 'Iniciante',
    category: 'Fundamentos',
    bookTopic: 'Primeiros Passos',
    summary: 'Faca o computador mostrar mensagens e fazer contas rapidinhas na tela.',
    conceptExplanation:
      'Programar e dar ordens passo a passo para um robo muito obediente! O primeiro superpoder e mandar o computador escrever na tela. Tudo que fica entre aspas ("assim") ele escreve igualzinho; contas sem aspas (como 7 * 6) ele calcula sozinho!',
    commandGlossary: [
      { cmd: 'PRINT "..."', desc: 'Escreve uma frase ou conta na tela (BASIC)' },
      { cmd: 'print("...")', desc: 'Escreve na tela em Python' },
      { cmd: '7 * 6', desc: 'O asterisco (*) significa multiplicar' },
    ],
    challengePrompt:
      'Complete o codigo para mostrar "Ola, Theodoro Code Lab!" em uma linha e o resultado de 7 * 6 (que da 42) na outra linha.',
    hints: [
      'Dica 1: Para mostrar um texto, coloque a frase dentro de aspas, por exemplo: PRINT "Ola, Theodoro Code Lab!"',
      'Dica 2: Para mostrar o resultado da multiplicacao, escreva 7 * 6 SEM aspas em volta da conta!',
    ],
    expectedOutputContains: ['Theodoro Code Lab', '42'],
    starterCode: {
      basic: `' Complete as duas linhas abaixo!
PRINT "Escreva a saudacao aqui"
PRINT "Resultado: "; 0
`,
      python: `# Complete as duas linhas abaixo!
print("Escreva a saudacao aqui")
print("Resultado:", 0)
`,
      javascript: `// Complete as duas linhas abaixo!
console.log("Escreva a saudacao aqui");
console.log("Resultado:", 0);
`,
      java: `public class Main {
    public static void main(String[] args) {
        // Troque o texto e o numero 0 por 7 * 6
        System.out.println("Escreva a saudacao aqui");
        System.out.println("Resultado: " + 0);
    }
}
`,
      c: `#include <stdio.h>

int main() {
    // Troque o texto e o 0 por 7 * 6
    printf("Escreva a saudacao aqui\\n");
    printf("Resultado: %d\\n", 0);
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    // Troque o texto e o 0 por (7 * 6)
    cout << "Escreva a saudacao aqui" << endl;
    cout << "Resultado: " << 0 << endl;
    return 0;
}
`,
    },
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
    id: 'lesson_02_tts_voice',
    title: '2. O Robo Falante (Voz e Conversa)',
    level: 'Iniciante',
    category: 'Jogos & Livro',
    bookTopic: 'O Celular Falante (TTS)',
    summary: 'Use TTS em BASIC (ou print nas outras linguagens) para fazer o aparelho conversar com voce!',
    conceptExplanation:
      'TTS significa Text-To-Speech (Texto para Fala). Em BASIC para Android e PC, usamos tts.init para ligar a voz, tts.speak para falar uma frase e tts.stop para desligar. Tambem podemos guardar o nome da pessoa numa caixinha chamada variavel (como nome$)!',
    commandGlossary: [
      { cmd: 'tts.init', desc: 'Liga o sintetizador de voz do aparelho' },
      { cmd: 'tts.speak "..."', desc: 'Faz o celular ou PC falar o texto em voz alta' },
      { cmd: 'INPUT "...", nome$', desc: 'Pergunta algo e guarda a resposta na caixinha nome$' },
      { cmd: 'tts.stop', desc: 'Encerra a fala com seguranca' },
    ],
    challengePrompt:
      'Leia o nome do jogador (teste com "Theodoro") e cumprimente dizendo "Bom dia, Theodoro" (em BASIC use tts.speak!).',
    hints: [
      'Dica 1: Primeiro guarde o nome com INPUT "", nome$ (ou input() em Python).',
      'Dica 2: Junte o texto com o sinal de + assim: tts.speak "Bom dia, " + nome$',
    ],
    sampleStdin: 'Theodoro',
    expectedOutputContains: ['Bom dia', 'Theodoro'],
    starterCode: {
      basic: `tts.init
INPUT "Qual o seu nome? ", nome$
' Faca o robo falar "Bom dia, " + nome$ abaixo:
tts.speak "Ola"
tts.stop
`,
      python: `nome = input("Qual o seu nome? ")
# Troque a frase para cumprimentar com "Bom dia, " + nome
print("Ola")
`,
      javascript: `const nome = input("Qual o seu nome? ");
// Troque a frase para cumprimentar com "Bom dia, " + nome
console.log("Ola");
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String nome = sc.nextLine();
        System.out.println("Ola");
    }
}
`,
      c: `#include <stdio.h>

int main() {
    char nome[40];
    scanf("%s", nome);
    // Troque para imprimir "Bom dia, %s\\n"
    printf("Ola\\n");
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    char nome[40];
    cin >> nome;
    // Troque para imprimir "Bom dia, " << nome
    cout << "Ola" << endl;
    return 0;
}
`,
    },
    solutions: {
      basic: `tts.init
INPUT "Qual o seu nome? ", nome$
tts.speak "Bom dia, " + nome$
tts.stop
`,
      python: `nome = input("Qual o seu nome? ")
print("Bom dia, " + nome)
`,
      javascript: `const nome = input("Qual o seu nome? ");
console.log("Bom dia, " + nome);
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String nome = sc.nextLine();
        System.out.println("Bom dia, " + nome);
    }
}
`,
      c: `#include <stdio.h>

int main() {
    char nome[40];
    scanf("%s", nome);
    printf("Bom dia, %s\\n", nome);
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    char nome[40];
    cin >> nome;
    cout << "Bom dia, " << nome << endl;
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_03_variables_boxes',
    title: '3. Caixinhas de Memoria (Variaveis e Pontos)',
    level: 'Iniciante',
    category: 'Fundamentos',
    bookTopic: 'Desafio Matemático',
    summary: 'Aprenda a somar pontos sem apagar os pontos que voce ja tinha ganhado!',
    conceptExplanation:
      'Imagine que uma variavel e uma caixinha com etiqueta (por exemplo: pontos). Se voce escrever pontos = 20, voce JOGA FORA o que estava la dentro e coloca 20. Mas se escrever pontos = pontos + 20, voce PEGA o que ja tinha e SOMA mais 20! Essa e a regra de ouro dos videogames.',
    commandGlossary: [
      { cmd: 'pontos = 0', desc: 'Cria a caixinha pontos comecando em zero' },
      { cmd: 'pontos = pontos + 10', desc: 'Soma 10 ao valor que ja estava na caixinha' },
      { cmd: 'pontos = pontos - 5', desc: 'Tira 5 pontos sem zerar o resto' },
    ],
    challengePrompt:
      'Um heroi comeca com 10 pontos, ganha +20 no bau e perde -5 na armadilha. Corrija o codigo para que o resultado final seja 25!',
    hints: [
      'Dica 1: Olhe bem a linha que tira 5 pontos! Ela esta escrevendo pontos = -5 em vez de subtrair do total.',
      'Dica 2: Troque por pontos = pontos - 5 para manter os 30 pontos anteriores e ficar com 25!',
    ],
    expectedOutputContains: ['25'],
    starterCode: {
      basic: `pontos = 10
pontos = pontos + 20
' OPS! Ache e corrija o bug nesta linha:
pontos = -5
PRINT "Pontuacao final: "; pontos
`,
      python: `pontos = 10
pontos = pontos + 20
# OPS! Ache e corrija o bug nesta linha:
pontos = -5
print("Pontuacao final:", pontos)
`,
      javascript: `let pontos = 10;
pontos = pontos + 20;
// OPS! Ache e corrija o bug nesta linha:
pontos = -5;
console.log("Pontuacao final:", pontos);
`,
      java: `public class Main {
    public static void main(String[] args) {
        int pontos = 10;
        pontos = pontos + 20;
        // OPS! Corrija a linha abaixo:
        pontos = -5;
        System.out.println("Pontuacao final: " + pontos);
    }
}
`,
      c: `#include <stdio.h>

int main() {
    int pontos = 10;
    pontos = pontos + 20;
    /* OPS! Corrija a linha abaixo: */
    pontos = -5;
    printf("Pontuacao final: %d\\n", pontos);
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    int pontos = 10;
    pontos = pontos + 20;
    // OPS! Corrija a linha abaixo:
    pontos = -5;
    cout << "Pontuacao final: " << pontos << endl;
    return 0;
}
`,
    },
    solutions: {
      basic: `pontos = 10
pontos = pontos + 20
pontos = pontos - 5
PRINT "Pontuacao final: "; pontos
`,
      python: `pontos = 10
pontos = pontos + 20
pontos = pontos - 5
print("Pontuacao final:", pontos)
`,
      javascript: `let pontos = 10;
pontos = pontos + 20;
pontos = pontos - 5;
console.log("Pontuacao final:", pontos);
`,
      java: `public class Main {
    public static void main(String[] args) {
        int pontos = 10;
        pontos = pontos + 20;
        pontos = pontos - 5;
        System.out.println("Pontuacao final: " + pontos);
    }
}
`,
      c: `#include <stdio.h>

int main() {
    int pontos = 10;
    pontos = pontos + 20;
    pontos = pontos - 5;
    printf("Pontuacao final: %d\\n", pontos);
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    int pontos = 10;
    pontos = pontos + 20;
    pontos = pontos - 5;
    cout << "Pontuacao final: " << pontos << endl;
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_04_theodoro_cave',
    title: '4. Missao Especial: A Caverna do Tesouro (Jogo do Theodoro!)',
    level: 'Iniciante',
    category: 'Jogos & Livro',
    bookTopic: 'Projeto Autoral do Theodoro',
    summary: 'Cace o bug escondido na Sala 3 do jogo criado pelo Theodoro para somar 50 pontos!',
    conceptExplanation:
      'Este e o jogo de aventura que o proprio Theodoro inventou! Ele tem 3 salas cheias de escolhas (Porta de Ouro ou Madeira, Dragao e Porta de Cristal ou Papelao). Na Sala 3 existe um bug famoso de programadores: em vez de somar ou diminuir os pontos acumulados, o codigo estava substituindo tudo!',
    commandGlossary: [
      { cmd: 'IF escolha = 2 THEN', desc: 'Testa qual porta o jogador escolheu' },
      { cmd: 'pontos = pontos + 20', desc: 'Soma 20 pontos aos pontos que voce ja conquistou' },
      { cmd: 'pontos = pontos - 5', desc: 'Desconta 5 pontos se cair na armadilha' },
    ],
    challengePrompt:
      'Conserte o bug da Sala 3 (linhas com pontos = -5 e pontos = +20) para que o heroi que escolher 2, 2 e 2 termine com 50 pontos e vire uma LENDA!',
    hints: [
      'Dica 1: Procure na Sala 3 onde esta escrito "pontos = - 5" e "pontos = + 20".',
      'Dica 2: Troque para "pontos = pontos - 5" e "pontos = pontos + 20". Assim 10 + 20 + 20 vai dar 50!',
    ],
    sampleStdin: 'Theodoro\n2\n2\n2',
    expectedOutputContains: ['Theodoro', '50', 'LENDA'],
    starterCode: {
      basic: `' === A CAVERNA DO TESOURO (Jogo do Theodoro) ===
PRINT "=== A CAVERNA DO TESOURO ==="
INPUT "Qual e o nome do heroi? ", heroi$
pontos = 0

PRINT "Sala 1: 1-Porta de Ouro ou 2-Porta de Madeira:"
INPUT escolha1
IF escolha1 = 1 THEN pontos = pontos - 5
IF escolha1 = 2 THEN pontos = pontos + 10

PRINT "Sala 2: Dragao! 1-Lutar ou 2-Oferecer comida:"
INPUT escolha2
IF escolha2 = 1 THEN pontos = pontos + 5
IF escolha2 = 2 THEN pontos = pontos + 20

PRINT "Sala 3: 1-Porta de Cristal ou 2-Porta de Papelao:"
INPUT escolha3
' >>> CACA AO BUG! Corrija as 2 linhas abaixo:
IF escolha3 = 1 THEN pontos = - 5
IF escolha3 = 2 THEN pontos = + 20

PRINT "=== FIM DA AVENTURA ==="
PRINT "Heroi: " + heroi$
PRINT "Pontuacao final: "; pontos
IF pontos >= 25 THEN PRINT "VOCE E UMA LENDA!"
`,
      python: `# === A CAVERNA DO TESOURO (Versao Python) ===
heroi = input("Qual e o nome do heroi? ")
pontos = 0
e1 = int(input("Sala 1 (1-Ouro / 2-Madeira): "))
if e1 == 1: pontos = pontos - 5
if e1 == 2: pontos = pontos + 10

e2 = int(input("Sala 2 (1-Lutar / 2-Comida): "))
if e2 == 1: pontos = pontos + 5
if e2 == 2: pontos = pontos + 20

e3 = int(input("Sala 3 (1-Cristal / 2-Papelao): "))
# >>> CACA AO BUG! Corrija as 2 linhas abaixo:
if e3 == 1: pontos = -5
if e3 == 2: pontos = +20

print("Heroi:", heroi)
print("Pontuacao final:", pontos)
if pontos >= 25: print("VOCE E UMA LENDA!")
`,
      javascript: `// === A CAVERNA DO TESOURO (Versao JS) ===
const heroi = input("Qual e o nome do heroi? ");
let pontos = 0;
const e1 = Number(input("Sala 1: "));
if (e1 === 1) pontos -= 5;
if (e1 === 2) pontos += 10;

const e2 = Number(input("Sala 2: "));
if (e2 === 1) pontos += 5;
if (e2 === 2) pontos += 20;

const e3 = Number(input("Sala 3: "));
// >>> CACA AO BUG! Corrija as 2 linhas abaixo:
if (e3 === 1) pontos = -5;
if (e3 === 2) pontos = 20;

console.log("Heroi:", heroi);
console.log("Pontuacao final:", pontos);
if (pontos >= 25) console.log("VOCE E UMA LENDA!");
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String heroi = sc.nextLine();
        int pontos = 0;
        int e1 = sc.nextInt();
        if (e1 == 1) pontos -= 5;
        if (e1 == 2) pontos += 10;
        int e2 = sc.nextInt();
        if (e2 == 1) pontos += 5;
        if (e2 == 2) pontos += 20;
        int e3 = sc.nextInt();
        // >>> Corrija as 2 linhas abaixo:
        if (e3 == 1) pontos = -5;
        if (e3 == 2) pontos = 20;
        System.out.println("Heroi: " + heroi);
        System.out.println("Pontuacao final: " + pontos);
        if (pontos >= 25) System.out.println("VOCE E UMA LENDA!");
    }
}
`,
      c: `#include <stdio.h>

int main() {
    char heroi[40];
    int e1, e2, e3, pontos = 0;
    scanf("%s %d %d %d", heroi, &e1, &e2, &e3);
    if (e1 == 1) pontos -= 5;
    if (e1 == 2) pontos += 10;
    if (e2 == 1) pontos += 5;
    if (e2 == 2) pontos += 20;
    /* >>> Corrija as 2 linhas abaixo: */
    if (e3 == 1) pontos = -5;
    if (e3 == 2) pontos = 20;
    printf("Heroi: %s\\nPontuacao final: %d\\n", heroi, pontos);
    if (pontos >= 25) printf("VOCE E UMA LENDA!\\n");
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    char heroi[40];
    int e1, e2, e3, pontos = 0;
    cin >> heroi >> e1 >> e2 >> e3;
    if (e1 == 1) pontos -= 5;
    if (e1 == 2) pontos += 10;
    if (e2 == 1) pontos += 5;
    if (e2 == 2) pontos += 20;
    // >>> Corrija as 2 linhas abaixo:
    if (e3 == 1) pontos = -5;
    if (e3 == 2) pontos = 20;
    cout << "Heroi: " << heroi << endl;
    cout << "Pontuacao final: " << pontos << endl;
    if (pontos >= 25) cout << "VOCE E UMA LENDA!" << endl;
    return 0;
}
`,
    },
    solutions: {
      basic: THEODORO_CAVERNA_CORRIGIDA_BAS,
      python: `heroi = input("Qual e o nome do heroi? ")
pontos = 0
e1 = int(input("Sala 1 (1-Ouro / 2-Madeira): "))
if e1 == 1: pontos = pontos - 5
if e1 == 2: pontos = pontos + 10

e2 = int(input("Sala 2 (1-Lutar / 2-Comida): "))
if e2 == 1: pontos = pontos + 5
if e2 == 2: pontos = pontos + 20

e3 = int(input("Sala 3 (1-Cristal / 2-Papelao): "))
if e3 == 1: pontos = pontos - 5
if e3 == 2: pontos = pontos + 20

print("Heroi:", heroi)
print("Pontuacao final:", pontos)
if pontos >= 25: print("VOCE E UMA LENDA!")
`,
      javascript: `const heroi = input("Qual e o nome do heroi? ");
let pontos = 0;
const e1 = Number(input("Sala 1: "));
if (e1 === 1) pontos -= 5;
if (e1 === 2) pontos += 10;

const e2 = Number(input("Sala 2: "));
if (e2 === 1) pontos += 5;
if (e2 === 2) pontos += 20;

const e3 = Number(input("Sala 3: "));
if (e3 === 1) pontos -= 5;
if (e3 === 2) pontos += 20;

console.log("Heroi:", heroi);
console.log("Pontuacao final:", pontos);
if (pontos >= 25) console.log("VOCE E UMA LENDA!");
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String heroi = sc.nextLine();
        int pontos = 0;
        int e1 = sc.nextInt();
        if (e1 == 1) pontos -= 5;
        if (e1 == 2) pontos += 10;
        int e2 = sc.nextInt();
        if (e2 == 1) pontos += 5;
        if (e2 == 2) pontos += 20;
        int e3 = sc.nextInt();
        if (e3 == 1) pontos -= 5;
        if (e3 == 2) pontos += 20;
        System.out.println("Heroi: " + heroi);
        System.out.println("Pontuacao final: " + pontos);
        if (pontos >= 25) System.out.println("VOCE E UMA LENDA!");
    }
}
`,
      c: `#include <stdio.h>

int main() {
    char heroi[40];
    int e1, e2, e3, pontos = 0;
    scanf("%s %d %d %d", heroi, &e1, &e2, &e3);
    if (e1 == 1) pontos -= 5;
    if (e1 == 2) pontos += 10;
    if (e2 == 1) pontos += 5;
    if (e2 == 2) pontos += 20;
    if (e3 == 1) pontos -= 5;
    if (e3 == 2) pontos += 20;
    printf("Heroi: %s\\nPontuacao final: %d\\n", heroi, pontos);
    if (pontos >= 25) printf("VOCE E UMA LENDA!\\n");
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    char heroi[40];
    int e1, e2, e3, pontos = 0;
    cin >> heroi >> e1 >> e2 >> e3;
    if (e1 == 1) pontos -= 5;
    if (e1 == 2) pontos += 10;
    if (e2 == 1) pontos += 5;
    if (e2 == 2) pontos += 20;
    if (e3 == 1) pontos -= 5;
    if (e3 == 2) pontos += 20;
    cout << "Heroi: " << heroi << endl;
    cout << "Pontuacao final: " << pontos << endl;
    if (pontos >= 25) cout << "VOCE E UMA LENDA!" << endl;
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_05_conditionals',
    title: '5. Decisoes Inteligentes (Par ou Impar)',
    level: 'Iniciante',
    category: 'Lógica',
    bookTopic: 'Cara ou Coroa / Decisões',
    summary: 'Ensine o computador a decidir sozinho se um numero e PAR ou IMPAR.',
    conceptExplanation:
      'Com o comando IF ("SE"), o computador escolhe caminhos diferentes! Para descobrir se um numero e PAR, a gente divide por 2 e olha o RESTO: se o resto for 0, e PAR! Se sobrar 1, e IMPAR. Em BASIC o resto se escreve MOD; nas outras linguagens usamos %.',
    commandGlossary: [
      { cmd: 'IF ... THEN ... ELSE', desc: 'SE for verdade faca isso, SENAO faca aquilo' },
      { cmd: 'n MOD 2 = 0', desc: 'Resto da divisao por 2 igual a zero (BASIC)' },
      { cmd: 'n % 2 == 0', desc: 'Resto da divisao por 2 igual a zero (Python/JS/Java/C/C++)' },
    ],
    challengePrompt:
      'Complete a condicao do IF para que, ao digitar 18, o programa responda "PAR" (e para numeros impares, responda "IMPAR").',
    hints: [
      'Dica 1: Um numero e par quando o resto da divisao por 2 e igual a 0.',
      'Dica 2: Em BASIC escreva: IF n MOD 2 = 0 THEN. Em Python escreva: if n % 2 == 0:',
    ],
    sampleStdin: '18',
    expectedOutputContains: ['PAR'],
    starterCode: {
      basic: `INPUT "Numero: ", n
' Troque 1 = 0 pela condicao que testa se n e par:
IF 1 = 0 THEN
  PRINT n; " e PAR"
ELSE
  PRINT n; " e IMPAR"
END IF
`,
      python: `n = int(input("Numero: "))
# Troque False pela condicao que testa se n e par:
if False:
    print(f"{n} e PAR")
else:
    print(f"{n} e IMPAR")
`,
      javascript: `const n = Number(input("Numero: "));
// Troque false pela condicao de numero par:
if (false) {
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
        if (false) {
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
    if (0) {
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
    if (false) {
        cout << n << " e PAR" << endl;
    } else {
        cout << n << " e IMPAR" << endl;
    }
    return 0;
}
`,
    },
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
    id: 'lesson_06_countdown',
    title: '6. Contagem Regressiva do Foguete!',
    level: 'Iniciante',
    category: 'Laços',
    bookTopic: 'Contagem Regressiva',
    summary: 'Use um laco de repeticao decrescente para contar de 5 ate 1 e decolar o foguete!',
    conceptExplanation:
      'Em vez de escrever 5 vezes o comando PRINT, usamos um laco FOR para contar de tras para frente! Em BASIC, usamos STEP -1 para diminuir 1 a cada volta. Em Python usamos range(5, 0, -1).',
    commandGlossary: [
      { cmd: 'FOR t = 5 TO 1 STEP -1', desc: 'Conta de 5 ate 1 diminuindo 1 (BASIC)' },
      { cmd: 'range(5, 0, -1)', desc: 'Conta 5, 4, 3, 2, 1 em Python' },
      { cmd: 'tone 600, 120', desc: 'Toca um bip musical de contagem (BASIC)' },
    ],
    challengePrompt:
      'Complete a contagem regressiva de 5 ate 1 e imprima "DECOLAR!" no final.',
    hints: [
      'Dica 1: O laco deve comecar em 5 e ir diminuindo de 1 em 1 ate chegar em 1.',
      'Dica 2: Depois que o laco terminar, imprima a palavra "DECOLAR!".',
    ],
    expectedOutputContains: ['5', '4', '3', '2', '1', 'DECOLAR'],
    starterCode: {
      basic: `' Complete o laco para contar de 5 ate 1:
FOR t = 5 TO 5 STEP -1
  PRINT t
NEXT t
PRINT "Aguardando..."
`,
      python: `# Ajuste o range para contar de 5 ate 1:
for t in range(5, 4, -1):
    print(t)
print("Aguardando...")
`,
      javascript: `// Ajuste o laco para contar de 5 ate 1:
for (let t = 5; t >= 5; t--) {
  console.log(t);
}
console.log("Aguardando...");
`,
      java: `public class Main {
    public static void main(String[] args) {
        for (int t = 5; t >= 5; t--) {
            System.out.println(t);
        }
        System.out.println("Aguardando...");
    }
}
`,
      c: `#include <stdio.h>

int main() {
    for (int t = 5; t >= 5; t--) {
        printf("%d\\n", t);
    }
    printf("Aguardando...\\n");
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    for (int t = 5; t >= 5; t--) {
        cout << t << endl;
    }
    cout << "Aguardando..." << endl;
    return 0;
}
`,
    },
    solutions: {
      basic: `FOR t = 5 TO 1 STEP -1
  PRINT t
NEXT t
PRINT "DECOLAR!"
`,
      python: `for t in range(5, 0, -1):
    print(t)
print("DECOLAR!")
`,
      javascript: `for (let t = 5; t >= 1; t--) {
  console.log(t);
}
console.log("DECOLAR!");
`,
      java: `public class Main {
    public static void main(String[] args) {
        for (int t = 5; t >= 1; t--) {
            System.out.println(t);
        }
        System.out.println("DECOLAR!");
    }
}
`,
      c: `#include <stdio.h>

int main() {
    for (int t = 5; t >= 1; t--) {
        printf("%d\\n", t);
    }
    printf("DECOLAR!\\n");
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    for (int t = 5; t >= 1; t--) {
        cout << t << endl;
    }
    cout << "DECOLAR!" << endl;
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_07_loops_sum',
    title: '7. Super Calculadora: Soma de 1 ate 100',
    level: 'Iniciante',
    category: 'Laços',
    bookTopic: 'Laços de Repetição',
    summary: 'Faca o computador somar 1 + 2 + 3 + ... + 100 em um piscar de olhos!',
    conceptExplanation:
      'Somar todos os numeros de 1 ate 100 na mao demoraria bastante, mas um computador faz isso em menos de 1 milissegundo! Basta criar uma caixinha soma = 0 e, dentro de um laco FOR de 1 ate 100, ir fazendo soma = soma + i.',
    commandGlossary: [
      { cmd: 'soma = 0', desc: 'Caixinha vazia para acumular o total' },
      { cmd: 'FOR i = 1 TO 100', desc: 'Repete 100 vezes com i valendo 1, 2, 3... 100' },
      { cmd: 'soma = soma + i', desc: 'Adiciona o numero atual i ao total' },
    ],
    challengePrompt:
      'Altere o limite do laco para ir ate 100 e some i em cada volta para imprimir 5050.',
    hints: [
      'Dica 1: O laco no modelo inicial so vai ate 10. Troque para 100 (em Python, range(1, 101)!).',
      'Dica 2: Dentro do laco, acumule com soma = soma + i (ou soma += i).',
    ],
    expectedOutputContains: ['5050'],
    starterCode: {
      basic: `soma = 0
FOR i = 1 TO 10
  ' Some i na variavel soma aqui:
NEXT i
PRINT "Soma de 1 a 100 = "; soma
`,
      python: `soma = 0
for i in range(1, 11):
    # Some i em soma e mude o limite para 101:
    pass
print("Soma de 1 a 100 =", soma)
`,
      javascript: `let soma = 0;
for (let i = 1; i <= 10; i++) {
  // Some i em soma e mude o limite para 100
}
console.log("Soma de 1 a 100 =", soma);
`,
      java: `public class Main {
    public static void main(String[] args) {
        int soma = 0;
        for (int i = 1; i <= 10; i++) {
            // Some i em soma e mude o limite para 100
        }
        System.out.println("Soma de 1 a 100 = " + soma);
    }
}
`,
      c: `#include <stdio.h>

int main() {
    int soma = 0;
    for (int i = 1; i <= 10; i++) {
        /* Some i em soma e mude o limite para 100 */
    }
    printf("Soma de 1 a 100 = %d\\n", soma);
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    int soma = 0;
    for (int i = 1; i <= 10; i++) {
        // Some i em soma e mude o limite para 100
    }
    cout << "Soma de 1 a 100 = " << soma << endl;
    return 0;
}
`,
    },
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
    id: 'lesson_08_secret_code',
    title: '8. Agente Secreto: Decifrando Mensagens!',
    level: 'Intermediário',
    category: 'Jogos & Livro',
    bookTopic: 'Vick, o Agente Secreto',
    summary: 'Use o codigo ASCII das letras para transformar "UIFPEP" em uma mensagem secreta!',
    conceptExplanation:
      'Para o computador, cada letra tem um numero secreto chamado codigo ASCII: A = 65, B = 66, C = 67... Se alguem somou +1 em cada letra de uma palavra secreta, nos podemos decifrar tirando -1 do numero de cada letra com ascii() e chr$() (ou ord() e chr() em Python)!',
    commandGlossary: [
      { cmd: 'ascii(m$, i)', desc: 'Pega o numero da letra na posicao i (BASIC)' },
      { cmd: 'chr$(numero)', desc: 'Transforma o numero de volta em letra' },
      { cmd: 'ord(letra)', desc: 'Pega o numero da letra em Python' },
    ],
    challengePrompt:
      'Decifre a palavra "UIFPEP" tirando 1 do codigo de cada letra para revelar "THEODO"!',
    hints: [
      'Dica 1: A letra U menos 1 vira T! A letra I menos 1 vira H!',
      'Dica 2: Troque "+ 0" por "- 1" no calculo do codigo da letra.',
    ],
    expectedOutputContains: ['THEODO'],
    starterCode: {
      basic: `m$ = "UIFPEP"
saida$ = ""
FOR i = 1 TO LEN(m$)
  ' Troque + 0 por - 1 para voltar 1 letra no alfabeto!
  codigo = ascii(m$, i) + 0
  saida$ = saida$ + chr$(codigo)
NEXT i
PRINT "Mensagem decifrada: " + saida$
`,
      python: `m = "UIFPEP"
saida = ""
for letra in m:
    # Troque + 0 por - 1 para decifrar!
    saida = saida + chr(ord(letra) + 0)
print("Mensagem decifrada:", saida)
`,
      javascript: `const m = "UIFPEP";
let saida = "";
for (let i = 0; i < m.length; i++) {
  // Troque + 0 por - 1
  saida += String.fromCharCode(m.charCodeAt(i) + 0);
}
console.log("Mensagem decifrada:", saida);
`,
      java: `public class Main {
    public static void main(String[] args) {
        String m = "UIFPEP";
        String out = "";
        for (int i = 0; i < m.length(); i++) {
            out = out + m.charAt(i);
        }
        System.out.println("Mensagem decifrada: " + out);
    }
}
`,
      c: `#include <stdio.h>

int main() {
    char m[] = "UIFPEP";
    for (int i = 0; i < 6; i++) {
        /* Troque + 0 por - 1 */
        printf("%c", m[i] + 0);
    }
    printf("\\n");
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    char m[] = "UIFPEP";
    for (int i = 0; i < 6; i++) {
        // Troque + 0 por - 1
        cout << (char)(m[i] + 0);
    }
    cout << endl;
    return 0;
}
`,
    },
    solutions: {
      basic: `m$ = "UIFPEP"
saida$ = ""
FOR i = 1 TO LEN(m$)
  codigo = ascii(m$, i) - 1
  saida$ = saida$ + chr$(codigo)
NEXT i
PRINT "Mensagem decifrada: " + saida$
`,
      python: `m = "UIFPEP"
saida = ""
for letra in m:
    saida = saida + chr(ord(letra) - 1)
print("Mensagem decifrada:", saida)
`,
      javascript: `const m = "UIFPEP";
let saida = "";
for (let i = 0; i < m.length; i++) {
  saida += String.fromCharCode(m.charCodeAt(i) - 1);
}
console.log("Mensagem decifrada:", saida);
`,
      java: `public class Main {
    public static void main(String[] args) {
        String alfa = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        String m = "UIFPEP";
        String out = "";
        for (int i = 0; i < m.length(); i++) {
            int pos = alfa.indexOf(m.substring(i, i + 1));
            out = out + alfa.substring(pos - 1, pos);
        }
        System.out.println("Mensagem decifrada: " + out);
    }
}
`,
      c: `#include <stdio.h>

int main() {
    char m[] = "UIFPEP";
    for (int i = 0; i < 6; i++) {
        printf("%c", m[i] - 1);
    }
    printf("\\n");
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    char m[] = "UIFPEP";
    for (int i = 0; i < 6; i++) {
        cout << (char)(m[i] - 1);
    }
    cout << endl;
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_09_music_notes',
    title: '9. Laboratorio Musical (Notas e Frequencias)',
    level: 'Intermediário',
    category: 'Jogos & Livro',
    bookTopic: 'Notas Musicais',
    summary: 'Toque a escala Do-Re-Mi usando frequencias em Hertz com o comando tone!',
    conceptExplanation:
      'Som e vibracao no ar! Quanto maior a frequencia (em Hertz), mais agudo e o som. A nota Do tem cerca de 528 Hz, Re tem 592 Hz e Mi tem 660 Hz. Em BASIC usamos tone frequencia, tempo para tocar cada nota de verdade!',
    commandGlossary: [
      { cmd: 'tone 528, 200', desc: 'Toca nota Do (528 Hz) por 200 milissegundos' },
      { cmd: 'pause 100', desc: 'Faz uma pequena pausa antes da proxima nota' },
    ],
    challengePrompt:
      'Complete a sequencia musical imprimindo "DO", "RE", "MI" (e em BASIC tocando cada nota com tone!).',
    hints: [
      'Dica 1: Falta adicionar a nota MI (660 Hz) logo abaixo da nota RE!',
      'Dica 2: Escreva PRINT "MI" e tone 660, 180 (em BASIC).',
    ],
    expectedOutputContains: ['DO', 'RE', 'MI'],
    starterCode: {
      basic: `PRINT "DO"
tone 528, 120
PRINT "RE"
tone 592, 120
' Adicione a nota MI (660 Hz) abaixo!
`,
      python: `notas = [("DO", 528), ("RE", 592)]
# Adicione ("MI", 660) na lista!
for nome, hz in notas:
    print(f"{nome} ({hz} Hz)")
`,
      javascript: `const notas = [["DO", 528], ["RE", 592]];
// Adicione ["MI", 660] no array!
for (const [nome, hz] of notas) {
  console.log(nome + " (" + hz + " Hz)");
}
`,
      java: `public class Main {
    public static void main(String[] args) {
        System.out.println("DO (528 Hz)");
        System.out.println("RE (592 Hz)");
        // Imprima MI (660 Hz) aqui!
    }
}
`,
      c: `#include <stdio.h>

int main() {
    printf("DO (528 Hz)\\n");
    printf("RE (592 Hz)\\n");
    /* Imprima MI (660 Hz) aqui! */
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "DO (528 Hz)" << endl;
    cout << "RE (592 Hz)" << endl;
    // Imprima MI (660 Hz) aqui!
    return 0;
}
`,
    },
    solutions: {
      basic: `PRINT "DO"
tone 528, 120
PRINT "RE"
tone 592, 120
PRINT "MI"
tone 660, 120
`,
      python: `notas = [("DO", 528), ("RE", 592), ("MI", 660)]
for nome, hz in notas:
    print(f"{nome} ({hz} Hz)")
`,
      javascript: `const notas = [["DO", 528], ["RE", 592], ["MI", 660]];
for (const [nome, hz] of notas) {
  console.log(nome + " (" + hz + " Hz)");
}
`,
      java: `public class Main {
    public static void main(String[] args) {
        System.out.println("DO (528 Hz)");
        System.out.println("RE (592 Hz)");
        System.out.println("MI (660 Hz)");
    }
}
`,
      c: `#include <stdio.h>

int main() {
    printf("DO (528 Hz)\\n");
    printf("RE (592 Hz)\\n");
    printf("MI (660 Hz)\\n");
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "DO (528 Hz)" << endl;
    cout << "RE (592 Hz)" << endl;
    cout << "MI (660 Hz)" << endl;
    return 0;
}
`,
    },
  },
  {
    id: 'lesson_10_functions',
    title: '10. Criando Superpoderes (Funcoes e Fatorial)',
    level: 'Intermediário',
    category: 'Funções',
    bookTopic: 'Organizando Códigos',
    summary: 'Crie sua propria funcao reutilizavel para calcular 6! = 720.',
    conceptExplanation:
      'Uma funcao e como ensinar um truque novo para o computador e dar um nome a ele! Depois voce pode chamar esse truque quantas vezes quiser. O fatorial de 6 (escrito 6!) e 6 x 5 x 4 x 3 x 2 x 1 = 720.',
    commandGlossary: [
      { cmd: 'FUNCTION Fatorial(n)', desc: 'Define uma nova funcao chamada Fatorial (BASIC)' },
      { cmd: 'def fatorial(n):', desc: 'Define uma nova funcao em Python' },
      { cmd: 'return', desc: 'Devolve a resposta calculada pela funcao' },
    ],
    challengePrompt:
      'Complete a funcao Fatorial(n) para multiplicar n pelo fatorial de (n - 1) e exibir 6! = 720.',
    hints: [
      'Dica 1: Quando n <= 1, a resposta e 1 (caso base).',
      'Dica 2: Quando n > 1, retorne n * Fatorial(n - 1)!',
    ],
    expectedOutputContains: ['720'],
    starterCode: {
      basic: `FUNCTION Fatorial(n)
  IF n <= 1 THEN
    Fatorial = 1
  ELSE
    ' Troque 1 por n * Fatorial(n - 1)
    Fatorial = 1
  END IF
END FUNCTION

PRINT "6! = "; Fatorial(6)
`,
      python: `def fatorial(n):
    if n <= 1:
        return 1
    # Troque 1 por n * fatorial(n - 1)
    return 1

print("6! =", fatorial(6))
`,
      javascript: `function fatorial(n) {
  if (n <= 1) return 1;
  // Troque 1 por n * fatorial(n - 1)
  return 1;
}

console.log("6! =", fatorial(6));
`,
      java: `public class Main {
    static int fatorial(int n) {
        if (n <= 1) return 1;
        return 1;
    }

    public static void main(String[] args) {
        System.out.println("6! = " + fatorial(6));
    }
}
`,
      c: `#include <stdio.h>

int fatorial(int n) {
    if (n <= 1) return 1;
    return 1;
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
    return 1;
}

int main() {
    cout << "6! = " << fatorial(6) << endl;
    return 0;
}
`,
    },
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
    id: 'lesson_11_arrays',
    title: '11. Bau de Notas (Vetores e Listas)',
    level: 'Intermediário',
    category: 'Estruturas',
    bookTopic: 'Usando Listas e Vetores',
    summary: 'Guarde 5 notas em uma lista, encontre a maior nota (10) e calcule a media (8).',
    conceptExplanation:
      'Quando temos varios valores parecidos (como 5 notas de uma prova), em vez de criar 5 variaveis soltas, guardamos tudo numa "prateleira numerada" chamada vetor ou lista! Assim podemos percorrer todas com um unico laco FOR.',
    commandGlossary: [
      { cmd: 'DIM notas(5)', desc: 'Cria uma prateleira com 5 espacos (BASIC)' },
      { cmd: 'notas = [7, 10, ...]', desc: 'Cria uma lista com 5 notas em Python' },
      { cmd: 'soma / 5', desc: 'Divide a soma pela quantidade para achar a media' },
    ],
    challengePrompt:
      'Complete a busca do maior numero nas notas [7, 10, 8, 9, 6] para exibir Maior nota: 10 e Media: 8.',
    hints: [
      'Dica 1: Compare cada nota com a variavel maior: se a nota for maior, atualize maior!',
      'Dica 2: A media e a soma de todas as 5 notas dividida por 5.',
    ],
    expectedOutputContains: ['10', '8'],
    starterCode: {
      basic: `DIM notas(5)
notas(1) = 7
notas(2) = 10
notas(3) = 8
notas(4) = 9
notas(5) = 6

maior = notas(1)
soma = 0
FOR i = 1 TO 5
  ' Atualize maior se notas(i) > maior
  soma = soma + notas(i)
NEXT i

PRINT "Maior nota: "; maior
PRINT "Media: "; soma / 5
`,
      python: `notas = [7, 10, 8, 9, 6]
# Troque 0 por max(notas) e calcule sum(notas) / len(notas)
maior = 0
media = 0
print("Maior nota:", maior)
print("Media:", media)
`,
      javascript: `const notas = [7, 10, 8, 9, 6];
let maior = notas[0];
let soma = 0;
for (const n of notas) {
  // Atualize maior quando n > maior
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
    int maior = notas[0], soma = 0;
    for (int i = 0; i < 5; i++) {
        soma += notas[i];
    }
    printf("Maior nota: %d\\nMedia: %.1f\\n", maior, soma / 5.0);
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    int notas[5] = {7, 10, 8, 9, 6};
    int maior = notas[0], soma = 0;
    for (int i = 0; i < 5; i++) {
        soma += notas[i];
    }
    cout << "Maior nota: " << maior << endl;
    cout << "Media: " << (soma / 5.0) << endl;
    return 0;
}
`,
    },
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
    id: 'lesson_12_primes',
    title: '12. Desafio Mestre: Detector de Numeros Primos',
    level: 'Avançado',
    category: 'Desafios',
    bookTopic: 'Desafio Extra de Lógica',
    summary: 'Combine funcoes, lacos e condicionais para descobrir todos os numeros primos ate 30!',
    conceptExplanation:
      'Um numero primo (maior que 1) e um numero especial que so pode ser dividido exatamente por 1 e por ele mesmo (como 2, 3, 5, 7, 11, 13...). Se encontrarmos qualquer divisor d entre 2 e a raiz quadrada de n, ja sabemos que ele NAO e primo!',
    commandGlossary: [
      { cmd: 'WHILE d * d <= n', desc: 'Testa divisores apenas ate a raiz quadrada de n' },
      { cmd: 'n MOD d = 0', desc: 'Verifica se d divide n sem deixar resto' },
    ],
    challengePrompt:
      'Complete o teste de divisor dentro da funcao para listar todos os primos de 2 ate 30 (incluindo 2, 13 e 29).',
    hints: [
      'Dica 1: Se n dividido por d tiver resto 0, entao n NAO e primo (retorne 0 / False).',
      'Dica 2: Nao esqueca de aumentar d = d + 1 em cada volta do laco!',
    ],
    expectedOutputContains: ['2', '13', '29'],
    starterCode: {
      basic: `FUNCTION EhPrimo(n)
  IF n < 2 THEN
    EhPrimo = 0
    EXIT FUNCTION
  END IF
  d = 2
  WHILE d * d <= n
    ' Se n MOD d = 0 entao EhPrimo = 0 e EXIT FUNCTION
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
        # Se n % d == 0 retorne False
        d += 1
    return True

print("Primos ate 30:", [n for n in range(2, 31) if eh_primo(n)])
`,
      javascript: `function ehPrimo(n) {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) {
    // Se n % d === 0 retorne false
  }
  return true;
}

const primos = [];
for (let n = 2; n <= 30; n++) if (ehPrimo(n)) primos.push(n);
console.log("Primos ate 30:", primos.join(", "));
`,
      java: `public class Main {
    static boolean ehPrimo(int n) {
        if (n < 2) return false;
        for (int d = 2; d * d <= n; d++) {
            // Se n % d == 0 retorne false
        }
        return true;
    }

    public static void main(String[] args) {
        System.out.print("Primos ate 30: ");
        for (int n = 2; n <= 30; n++) if (ehPrimo(n)) System.out.print(n + " ");
        System.out.println();
    }
}
`,
      c: `#include <stdio.h>

int ehPrimo(int n) {
    if (n < 2) return 0;
    for (int d = 2; d * d <= n; d++) {
        /* Se n % d == 0 retorne 0 */
    }
    return 1;
}

int main() {
    printf("Primos ate 30: ");
    for (int n = 2; n <= 30; n++) if (ehPrimo(n)) printf("%d ", n);
    printf("\\n");
    return 0;
}
`,
      cpp: `#include <iostream>
using namespace std;

bool ehPrimo(int n) {
    if (n < 2) return false;
    for (int d = 2; d * d <= n; d++) {
        // Se n % d == 0 retorne false
    }
    return true;
}

int main() {
    cout << "Primos ate 30: ";
    for (int n = 2; n <= 30; n++) if (ehPrimo(n)) cout << n << " ";
    cout << endl;
    return 0;
}
`,
    },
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
    id: 'demo_theodoro_caverna',
    title: 'A Caverna do Tesouro — Jogo do Theodoro (BASIC)',
    description: 'Aventura interativa criada pelo Theodoro (versao corrigida com pontuacao acumulada e 3 finais!).',
    language: 'basic',
    fileName: 'caverna_do_tesouro.bas',
    code: THEODORO_CAVERNA_CORRIGIDA_BAS,
  },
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

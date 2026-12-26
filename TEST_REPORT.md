# TEST REPORT — THEODORO CODE LAB

**Data da Execução:** 2026-12-26  
**Versão Validada:** 1.2.0  
**Ambiente:** Windows x64 | Node.js v22.24.0 | Vitest 3.2.7 | Vite 6.4.6 | Python 3.10.11 | OpenJDK 21.0.12 LTS | Navegador Chromium (1280×800 Desktop & 390×844 Mobile)

---

## 1. Resumo Executivo

| Categoria de Validação | Executados | PASS | FAIL | BLOCKED | Status Geral |
|---|---:|---:|---:|---:|---|
| Matriz 10×6 de Linguagens (Vitest) | 60 | 60 | 0 | 0 | **PASS** |
| RFO BASIC! Android + Jogo do Theodoro + Companheiro do Livro (`tests/basic_rfo_android.test.ts`) | 10 | 10 | 0 | 0 | **PASS** |
| Curriculo Poliglota (12 missões × 6 linguagens) | 72 | 72 | 0 | 0 | **PASS** |
| Jogos & Demos (8 demos — incluindo *A Caverna do Tesouro* e RFO Android+PC) | 8 | 8 | 0 | 0 | **PASS** |
| Persistência, CRUD, Import/Export e Recuperação | 4 | 4 | 0 | 0 | **PASS** |
| Segurança, Sandbox, Memória e Flood | 5 | 5 | 0 | 0 | **PASS** |
| Ponte Local Nativa (`server/local_runner.py` — OpenJDK 21 + CPython 3) | 2 | 2 | 0 | 0 | **PASS** |
| Build de Produção (`tsc --noEmit` + `vite build`) | 1 | 1 | 0 | 0 | **PASS** |
| E2E Navegador Real — Desktop & Mobile + 6 Web Workers + Device Panel + Learning Lab v1.2 (Anti-Spoiler + Companheiro do Livro) | 20 | 20 | 0 | 0 | **PASS** |
| Publicação Remota no GitHub (`origin/main` + tags `v1.0.0`, `v1.1.0`, `v1.2.0`) | 1 | 1 | 0 | 0 | **PASS** |

**Total automatizado Vitest:** **159 / 159 PASS** (duração ~2,8s).

---

## 2. Matriz 10×6 — Validação Detalhada por Linguagem

Critérios obrigatórios da Seção 10 validados em `tests/engines.test.ts` e revalidados em Web Workers reais no navegador:

| # | Cenário Obrigatório | BASIC | Python (MicroPython WASM) | JavaScript (QuickJS WASM) | Java (Theodoro Java VM) | C (JSCPP) | C++ (JSCPP) |
|---|---|---|---|---|---|---|---|
| 1 | Hello World | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** |
| 2 | Entrada de dados (`stdin`) | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** |
| 3 | Operações matemáticas | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** |
| 4 | Condicionais | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** |
| 5 | Laços | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** |
| 6 | Funções / Recursão | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** |
| 7 | Estruturas de dados | **PASS** (`DIM`) | **PASS** (`list`/`dict`) | **PASS** (`Array`/`Map`) | **PASS** (`ArrayList`/POO) | **PASS** (vetores/matrizes 2D) | **PASS** (arrays) |
| 8 | Erros de sintaxe + diagnóstico | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** |
| 9 | Erros de execução | **PASS** (`/0`) | **PASS** (`ZeroDivisionError`) | **PASS** (`ReferenceError`) | **PASS** (`ArithmeticException`) | **PASS** (ponteiro nulo) | **PASS** (ponteiro nulo) |
| 10 | Interrupção / Proteção de loop | **PASS** | **PASS** *(cooperativa + Worker kill)* | **PASS** (`interruptHandler`) | **PASS** (limite passos) | **PASS** (`maxTimeout` + Worker kill) | **PASS** (`maxTimeout` + Worker kill) |

> **Limitação conhecida documentada (JSCPP v2.0.9):** Na engine offline de C/C++ (`JSCPP`), `struct` definida pelo usuário não é suportada pelo parser do JSCPP (vetores, matrizes 2D, strings C e ponteiros funcionam integralmente). Além disso, o formatador interno do JSCPP pode compactar espaços imediatamente adjacentes a parênteses/vírgulas em `printf`. Para código C/C++ que exija `struct` ou STL completa, a Ponte Local Nativa suporta `gcc`/`g++` quando instalados no sistema operacional.

---

## 3. Validação Ao Vivo no Navegador (Produção `dist/` em `http://127.0.0.1:4173/`)

| Verificação | Resultado | Evidência Real |
|---|---|---|
| Dashboard Desktop (1280×800), Dark Theme padrão | **PASS** | 6 cards de linguagem, 4 métricas, projetos recentes, histórico, 0 erros de página |
| Alternância de Tema (Dark ↔ Light) | **PASS** | `<html data-theme="light">` e retorno para `dark` validados |
| Lição 1 em Web Worker — BASIC | **PASS** | `Desafio validado com sucesso em BASIC (1 ms)!` |
| Lição 1 em Web Worker — Python (MicroPython WASM) | **PASS** | `Desafio validado com sucesso em Python (21 ms)!` |
| Lição 1 em Web Worker — JavaScript (QuickJS WASM) | **PASS** | `Desafio validado com sucesso em JavaScript (27 ms)!` |
| Lição 1 em Web Worker — Java (Theodoro Java VM) | **PASS** | `Desafio validado com sucesso em Java (2 ms)!` |
| Lição 1 em Web Worker — C (JSCPP) | **PASS** *(após fix de shim)* | `Desafio validado com sucesso em C (12 ms)!` |
| Lição 1 em Web Worker — C++ (JSCPP) | **PASS** | `Desafio validado com sucesso em C++ (12 ms)!` |
| Comparador Poliglota lado a lado | **PASS** | Dois painéis paralelos renderizados lado a lado (`BASIC` e `Python`) |
| IDE + `stdin` interativo (`ola_mundo.bas` e `soma.c`) | **PASS** | Prompt interativo -> entrada `Theodoro` (`Dobro de 21 = 42`, 1 ms) e `10` (`Soma de 1 ate 10 = 55`, 17 ms) |
| Responsividade Mobile (390×844) | **PASS** | Navegação inferior, abas mobile (`Arquivos`/`Editor`/`Console`), teclado auxiliar de programação, largura exata `390px` sem overflow horizontal |

---

## 4. Testes de Persistência, Segurança e Ponte Local

- **Persistência e Recuperação (`tests/workspace.test.ts`):** **PASS** (4/4) — Save/reload fiel, CRUD completo de projetos/pastas/arquivos, exportação/reimportação `.tclab.json`, recuperação segura de JSON corrompido.
- **Segurança e Sandbox (`tests/security.test.ts`):** **PASS** (5/5) — QuickJS WASM comprovou ausência de `fetch`, `window`, `process`, `WebSocket` e `localStorage`; aplicou limite real de memória de 2 MB (`InternalError: out of memory`); BASIC e Java VM impediram estouro de recursão; flood de saída truncado automaticamente.
- **Ponte Local Nativa (`server/local_runner.py`):** **PASS** (2/2) — OpenJDK `21.0.12.1 LTS` compilou e executou `Main.java` (`OpenJDK 21 OK: 42`, 619 ms); CPython `3.10.11` leu `stdin` e retornou `CPython OK: 42` (53 ms).

---

## 5. Defeitos Encontrados e Corrigidos Durante a Validação

1. **MicroPython WASM JSPI:** O pacote preview `@micropython/micropython-webassembly-browser@1.30.0-preview.323` exigia JSPI (incompatível com Safari/Firefox/Node padrão). **Corrigido:** substituído por `@micropython/micropython-webassembly-pyscript@1.29.0-6` (MIT, WebAssembly padrão, 449 KB).
2. **Loop infinito vazio no JSCPP:** Loops com corpo vazio (`while(1){}`) não cediam passo no generator do JSCPP. **Corrigido:** injeção de passo mínimo no pré-processador de `cppEngine.ts` + hard-kill do Web Worker no navegador.
3. **Resolução de URL do MicroPython dentro de Web Worker empacotado:** `location.href` dentro de `dist/assets/runner.worker-*.js` apontava para `/assets/`. **Corrigido:** passagem explícita de `baseUrl` do orquestrador ao Worker.
4. **`printf` do JSCPP no bundle de navegador (`stream`/`util`):** Vite externalizou `stream`, quebrando `instanceof Stream` em C no navegador. **Corrigido:** adicionados `src/shims/stream.ts` e `src/shims/util.ts` no `vite.config.ts` e revalidado ao vivo no navegador (**PASS**).
5. **Service Worker cache de HTML em deploys:** Atualizado `public/sw.js` para estratégia *Network-First* em navegações HTML e *Cache-First* em assets/WASM.

---

## 6. Publicação e Distribuição

- **Repositório GitHub:** **PASS** — Publicado em `https://github.com/Leyokai/theodoro-code-lab.git` (branch `main`, tag `v1.0.0`, CI + deploy automático para GitHub Pages em `.github/workflows/deploy-pages.yml`).
- **Pendências (`BLOCKED`):** Nenhuma.

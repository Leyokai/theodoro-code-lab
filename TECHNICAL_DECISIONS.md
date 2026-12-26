# TECHNICAL DECISIONS (ADR) — THEODORO CODE LAB

Registro das principais decisões arquiteturais tomadas autonomamente durante o desenvolvimento do **Theodoro Code Lab**, com alternativas avaliadas, justificativas técnicas e implicações de licenciamento.

---

## ADR-001: Plataforma Principal — PWA (React + TypeScript + Vite) em vez de APK Nativo Exclusivo

- **Status:** Aceita
- **Alternativas avaliadas:**
  1. Aplicativo Android nativo (Kotlin / Android Studio / Chaquopy) — rejeitado como plataforma única por restringir uso a Android, não funcionar nativamente em desktop/iOS e exigir Android SDK/emulador (não instalados no ambiente).
  2. Flutter / React Native — rejeitado porque ainda exigiria toolchain mobile pesada e complicaria execução de múltiplos runtimes WASM/JS embarcados com a mesma agilidade multiplataforma.
  3. **PWA Multiplataforma (React + Vite + TypeScript + Service Worker)** — **Escolhida**.
- **Justificativa:**
  - Funciona em **smartphones Android, iPhones, tablets e desktops (Windows/Linux/macOS)** com uma única base de código.
  - Instalável diretamente na tela inicial como aplicativo nativo (mesmo padrão validado nos projetos de referência *Memory Eater* e *Portal FECIT 2026*).
  - Executa 100% offline via Service Worker + Cache API após o primeiro carregamento, ou via servidor local.
  - Experiência mobile deliberadamente desenhada (navegação inferior/abas dedicadas, botões >= 44px, teclado auxiliar de símbolos de programação).

---

## ADR-002: Editor de Código — CodeMirror 6 em vez de Monaco Editor ou Ace

- **Status:** Aceita
- **Alternativas avaliadas:**
  1. **Monaco Editor** (MIT) — excelente em desktop, porém historicamente problemático em teclados virtuais móveis (Android IME/Gboard, seleção por toque) e bundle significativamente maior.
  2. **Ace Editor / Acode core** (BSD/MIT) — maduro, mas arquitetura legada menos modular.
  3. **CodeMirror 6** (MIT) — **Escolhida**.
- **Justificativa:**
  - Projetado desde a raiz para **dispositivos móveis touchscreen e acessibilidade**, além de desktop de alta performance.
  - Modular: pacotes oficiais MIT para Python, JavaScript, Java, C/C++, autocompletar, busca/substituição, diagnóstico inline (`@codemirror/lint`), undo/redo e suporte a linguagem customizada (StreamLanguage para BASIC).
  - Bundle enxuto e compatível com modo offline completo.

---

## ADR-003: Engines de Execução — 100% Locais e Offline com Licenças Permissivas (MIT)

- **Status:** Aceita
- **Decisões por linguagem:**
  1. **JavaScript → `quickjs-emscripten` (MIT):** Em vez de `eval()`/`new Function()` no navegador (inseguro e sem limite real de memória), QuickJS compilado para WebAssembly provê isolamento real de memória (`setMemoryLimit`), interrupção nativa (`setInterruptHandler`) e zero acesso a APIs do navegador (DOM, `fetch`, `localStorage`).
  2. **Python → `@micropython/micropython-webassembly-pyscript` (MIT):** Em vez de depender de Pyodide (~15–30 MB externos sob MPL-2.0), servidor remoto ou builds experimentais que exigem JSPI, MicroPython WASM (variante PyScript, ~430 KB, MIT, WebAssembly padrão compatível com todos os navegadores modernos) é empacotado localmente para inicialização em milissegundos e execução real de Python 3 100% offline.
  3. **C e C++ → `JSCPP` (MIT):** Em vez de Clang WASM (~25–60 MB difíceis em smartphones com pouca RAM) ou compilador em nuvem, JSCPP oferece execução local instantânea (MIT, < 200 KB) de C e C++ educacional (`stdio.h`, `iostream`, ponteiros, arrays, structs, funções, recursão) dentro de Web Worker isolado.
  4. **BASIC → Theodoro BASIC Engine (MIT, própria):** Evita GPLv3 do SmallBASIC (incompatível com distribuição MIT permissiva sem copyleft forte) e entrega um interpretador completo de BASIC clássico e estruturado com `INPUT` assíncrono interativo, arrays `DIM`, `SUB`/`FUNCTION`, diagnósticos precisos de linha/coluna e controle rígido de passos.
  5. **Java → Theodoro Java VM (MIT, própria) + OpenJDK 21 opcional via Ponte Local:** CheerpJ possui restrições comerciais/CDN para redistribuição autônoma; DoppioJVM tem footprint pesado e manutenção limitada. A combinação de uma VM educacional Java 100% offline no navegador (suportando classes, métodos, `Scanner`, `System.out`, arrays, coleções, loops, condicionais, exceções) + integração automática com o **OpenJDK 21 (`javac`/`java`)** local via `server/local_runner.py` garante Java real tanto offline no celular quanto compilado nativamente no PC.

---

## ADR-004: Isolamento via Web Workers + Hard Termination

- **Status:** Aceita
- **Justificativa:** Executar código do usuário na thread principal trava a UI em loops infinitos. Executar toda engine dentro de um `Worker` dedicado permite:
  - Manter 60fps na interface mesmo em cálculos pesados.
  - Interromper instantaneamente qualquer programa (inclusive `while(true){}` em WASM ou JS) via `worker.terminate()`.
  - Aplicar limite de tempo configurável, limite de passos/instruções, limite de memória (QuickJS WASM) e teto de saída (`stdout`/`stderr`) contra travamento do DOM.

---

## ADR-005: Persistência Local Estruturada com Backup Portátil

- **Status:** Aceita
- **Justificativa:** Projetos, arquivos, pastas, histórico do console e progresso no Laboratório de Aprendizagem são salvos automaticamente no armazenamento local do navegador com versionamento de schema e recuperação segura contra corrupção de JSON, além de exportação/importação de arquivos individuais (`.bas`, `.py`, `.js`, `.java`, `.c`, `.cpp`) e pacotes completos `.tclab.json`.

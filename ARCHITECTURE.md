# ARCHITECTURE — THEODORO CODE LAB

**Versão:** 1.0.0  
**Data:** 2026-12-25  

---

## 1. Visão Geral da Arquitetura

O **Theodoro Code Lab** adota uma arquitetura **Offline-First Progressive Web App (PWA)** baseada em **React + TypeScript + Vite + CodeMirror 6**, desacoplada por uma camada padronizada de **Execution Runners** rodando em **Web Workers isolados**, complementada por uma **Ponte Local Nativa opcional (`server/local_runner.py`)** para compilação nativa em desktop quando o usuário desejar usar ferramentas do sistema operacional (como OpenJDK 21 `javac`/`java`, CPython 3 ou GCC/G++).

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        THEODORO CODE LAB (PWA UI)                          │
│  ┌──────────────┐  ┌─────────────────────────┐  ┌────────────────────────┐ │
│  │  Dashboard   │  │    IDE (CodeMirror 6)   │  │  Laboratório Educac.   │ │
│  │  & Progresso │  │ Abas + Lint + Aux Kbd   │  │  Desafios + Poliglota  │ │
│  └──────┬───────┘  └────────────┬────────────┘  └───────────┬────────────┘ │
│         │                       │                           │              │
│  ┌──────┴───────────────────────┴───────────────────────────┴────────────┐ │
│  │         Workspace Store (IndexedDB / LocalStorage + Import/Export)     │ │
│  └──────────────────────────────┬────────────────────────────────────────┘ │
│                                 │                                          │
│  ┌──────────────────────────────┴────────────────────────────────────────┐ │
│  │        Execution Orchestrator (Timeouts, Stdin Bridge, Hard Kill)     │ │
│  └──────────────┬───────────────────────────────────────┬────────────────┘ │
└─────────────────┼───────────────────────────────────────┼──────────────────┘
                  │ (Padrão: 100% Local & Offline)        │ (Opcional: Desktop)
                  ▼                                       ▼
┌─────────────────────────────────────────┐  ┌──────────────────────────────┐
│     ISOLATED WEB WORKER SANDBOXES       │  │  LOCAL NATIVE BRIDGE (HTTP)  │
│  • BASIC  → Theodoro BASIC AST/VM (TS)  │  │  server/local_runner.py      │
│  • Python → MicroPython WASM (MIT)      │  │  (127.0.0.1 only, opt-in)    │
│  • JS     → QuickJS WASM (MIT, mem cap) │  │  • OpenJDK 21 (javac + java) │
│  • C/C++  → JSCPP Interpreter (MIT)     │  │  • CPython 3 (python)        │
│  • Java   → Theodoro Java AST/VM (TS)   │  │  • GCC / G++ (se disponível) │
└─────────────────────────────────────────┘  └──────────────────────────────┘
```

---

## 2. Estrutura de Diretórios

```
Theodoro Code Lab/
├── index.html                  # Entrada da PWA + metadados mobile/viewport
├── package.json                # Dependências (MIT / Apache-2.0 / ISC) e scripts
├── vite.config.ts              # Build Vite + headers COOP/COEP dev + PWA
├── tsconfig.json               # TypeScript strict
├── public/
│   ├── manifest.json           # Web App Manifest (instalável Android/iOS/PC)
│   ├── sw.js                   # Service Worker Cache-First para uso offline
│   ├── icons/                  # Ícones SVG/PNG da identidade Theodoro Code Lab
│   └── runtimes/               # Binários WASM empacotados localmente (offline)
├── src/
│   ├── main.tsx                # Bootstrap React + registro Service Worker
│   ├── App.tsx                 # Shell principal, navegação modular e temas
│   ├── styles/
│   │   ├── tokens.css          # Design tokens (Dark Obsidian + Light FECIT)
│   │   └── app.css             # Layout responsivo Desktop + Tablet + Mobile
│   ├── types/
│   │   └── lab.ts              # Tipos centrais (Project, FileNode, RunResult, etc.)
│   ├── data/
│   │   ├── languages.ts        # Metadados, templates e badges de cada linguagem
│   │   └── curriculum.ts       # Exemplos, exercícios, desafios e comparador poliglota
│   ├── store/
│   │   └── workspaceStore.ts   # Persistência local (localStorage/IndexedDB), CRUD, Import/Export
│   ├── engines/
│   │   ├── types.ts            # Contrato comum ExecutionRequest / ExecutionEvent
│   │   ├── basic/
│   │   │   └── basicEngine.ts  # Lexer, Parser AST e VM assíncrona de BASIC (classic + structured)
│   │   ├── java/
│   │   │   └── javaEngine.ts   # Lexer, Parser AST e VM educacional de Java
│   │   ├── cpp/
│   │   │   └── cppEngine.ts    # Adaptador JSCPP para C e C++ com stdio/iostream + limites
│   │   ├── python/
│   │   │   └── pythonEngine.ts # Adaptador MicroPython WASM offline
│   │   ├── javascript/
│   │   │   └── jsEngine.ts     # Adaptador QuickJS WASM sandboxed (memory + interrupt limits)
│   │   ├── worker/
│   │   │   └── runner.worker.ts# Web Worker isolado com timeout, step-guard e stdin interativo
│   │   ├── localBridge.ts      # Cliente opcional para Ponte Local Nativa (127.0.0.1)
│   │   └── orchestrator.ts     # Orquestrador: cria Worker, gere stdin, cronômetro e hard-kill
│   ├── components/
│   │   ├── TopBar.tsx          # Cabeçalho com telemetria de status, tema, modo offline e PWA
│   │   ├── Dashboard.tsx       # Painel inicial: atalhos, recentes, métricas e linguagens
│   │   ├── CodeEditor.tsx      # CodeMirror 6 + sintaxe + lint + busca + tema dark/light
│   │   ├── MobileAuxKeyboard.tsx # Teclado auxiliar de programação tátil para celular/tablet
│   │   ├── ConsolePanel.tsx    # stdout, stderr, stdin interativo, histórico, tempo e Stop
│   │   ├── ProjectSidebar.tsx  # Árvore de arquivos/pastas, CRUD, importar/exportar
│   │   ├── IdeWorkspace.tsx    # Layout responsivo (split desktop / abas inteligentes mobile)
│   │   └── LearningLab.tsx     # Exemplos, desafios com auto-teste e comparador poliglota
├── server/
│   └── local_runner.py         # Servidor local opcional (127.0.0.1) para OpenJDK 21 / Python / GCC
├── tests/
│   ├── engines.test.ts         # Matriz 10x6 (60+ testes automatizados em todas as linguagens)
│   ├── workspace.test.ts       # Testes de persistência, CRUD, import/export e recuperação
│   └── security.test.ts        # Testes de isolamento, limites de loop, memória e interrupção
└── docs/ (na raiz conforme governança)
    ├── PROJECT_MASTER_CONTEXT.md
    ├── ARCHITECTURE.md
    ├── TECHNICAL_DECISIONS.md
    ├── SECURITY.md
    ├── LICENSES_AND_ATTRIBUTIONS.md
    ├── ROADMAP.md
    ├── CHANGELOG.md
    ├── TEST_REPORT.md
    └── README.md
```

---

## 3. Contrato de Execução e I/O Interativo (`stdin` / `stdout` / `stderr`)

Cada execução roda sob um protocolo de mensagens entre o **Orchestrator** (thread de UI) e o **Web Worker** (thread isolada):

1. `RUN`: `{ runId, language, code, stdinQueue, limits: { timeoutMs, maxSteps, maxMemoryBytes, maxOutputBytes } }`
2. `STDOUT` / `STDERR` / `SYSTEM`: Streaming incremental para o Console em tempo real.
3. `STDIN_REQUEST`: Quando um programa chama `INPUT` (BASIC), `input()` (Python/JS), `Scanner.next*` (Java), `scanf`/`cin` (C/C++):
   - Se houver linha pré-enfileirada em `stdinQueue`, consome imediatamente.
   - Se o canal síncrono (`SharedArrayBuffer` + `Atomics.wait`) estiver ativo (localhost / servidor com headers COOP/COEP), a thread do Worker bloqueia de forma limpa esperando a digitação do usuário no Console sem travar a UI.
   - Nas engines assíncronas nativas (BASIC e Java VM), o Worker aguarda `STDIN_RESPONSE` via `Promise` — funcionando interativamente **mesmo sem COOP/COEP** (ex.: GitHub Pages ou hospedagem estática simples).
   - Em engines WASM/síncronas sem COOP/COEP (MicroPython WASM, QuickJS WASM, JSCPP), se o programa exigir entrada adicional além do buffer `stdin`, o orquestrador solicita a linha interativamente na barra do Console e reexecuta de forma transparente com o buffer completo, exibindo claramente o prompt ao usuário.
4. `DIAGNOSTIC`: Erros de sintaxe ou execução com `{ line, column, message, severity }` exibidos tanto no Console quanto diretamente como marcadores no CodeMirror 6.
5. `STOP` / **Hard Kill**: Ao clicar em **Parar** ou atingir o timeout configurado, o Orchestrator chama `worker.terminate()` imediatamente — interrompendo inclusive loops infinitos em código nativo/WASM — e recria um Worker limpo para a próxima execução.

---

## 4. Extensibilidade para Novas Linguagens

Para adicionar uma nova linguagem (ex.: Lua, Rust WASM, SQL, TypeScript, Go):
1. Registrar os metadados em `src/data/languages.ts` (ID, extensões, cor, template inicial, modo CodeMirror).
2. Implementar a interface `LanguageEngine` em `src/engines/<lang>/`.
3. Registrar o adaptador no dispatcher de `src/engines/worker/runner.worker.ts`.
4. Adicionar os 10 casos padrão da matriz de validação em `tests/engines.test.ts`.
5. Opcionalmente incluir lições comparativas em `src/data/curriculum.ts`.

Nenhuma alteração no Dashboard, Console ou Gerenciador de Projetos é necessária.

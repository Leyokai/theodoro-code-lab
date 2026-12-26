# LICENSES AND ATTRIBUTIONS — THEODORO CODE LAB

Este projeto é licenciado sob a **MIT License** (ver arquivo [LICENSE](./LICENSE)).

Todos os componentes de terceiros incorporados ao **Theodoro Code Lab** foram auditados antes da integração quanto à licença, obrigações de redistribuição e compatibilidade com distribuição aberta permissiva. Nenhum código proprietário, sem licença ou incompatível foi incorporado.

---

## 1. Dependências de Produção e Engines de Execução

| Componente | Versão | Finalidade | Licença | Compatibilidade |
|---|---|---|---|---|
| **React** (`react`, `react-dom`) | ^19.1.0 | Interface de usuário reativa | MIT | Compatível com MIT |
| **CodeMirror 6** (`codemirror`, `@codemirror/*`) | ^6.x | Editor de código mobile/desktop, sintaxe, lint, busca e autocomplete | MIT | Compatível com MIT |
| **Lucide React** (`lucide-react`) | ^0.511.0 | Conjunto de ícones vetoriais coerentes | ISC | Compatível com MIT |
| **quickjs-emscripten** | ^0.32.0 | Engine JavaScript ES2023 (QuickJS por Fabrice Bellard & Charlie Gordon) compilada para WebAssembly com sandbox de memória | MIT | Compatível com MIT |
| **@micropython/micropython-webassembly-pyscript** | ^1.29.0-6 | Port oficial WebAssembly do MicroPython (Damien P. George e contribuidores) para execução offline de Python 3 | MIT | Compatível com MIT |
| **JSCPP** | ^2.0.9 | Interpretador C/C++ em JavaScript (Felix Hao e contribuidores) para execução local offline | MIT | Compatível com MIT |

## 2. Dependências de Desenvolvimento e Build

| Componente | Versão | Finalidade | Licença |
|---|---|---|---|
| **TypeScript** (`typescript`) | ^5.8.3 | Checagem estática de tipos | Apache-2.0 |
| **Vite** (`vite`, `@vitejs/plugin-react`) | ^6.3.5 | Bundler e servidor de desenvolvimento | MIT |
| **Vitest** (`vitest`) | ^3.1.4 | Framework de testes automatizados | MIT |
| **@types/react`, `@types/react-dom`, `@types/node** | ^19 / ^22 | Definições de tipos TypeScript | MIT |

## 3. Módulos Próprios Desenvolvidos para o Projeto (MIT)

- **Theodoro BASIC Engine** (`src/engines/basic/basicEngine.ts`) — Lexer, parser e interpretador de BASIC clássico e estruturado desenvolvido originalmente para o Theodoro Code Lab.
- **Theodoro Java VM** (`src/engines/java/javaEngine.ts`) — Parser AST e máquina virtual educacional de Java desenvolvida originalmente para execução offline no navegador.
- **Ponte Local Nativa Opcional** (`server/local_runner.py`) — Utilitário opcional em Python 3 (stdlib) que invoca ferramentas já instaladas pelo usuário no sistema operacional (ex.: OpenJDK 21 `javac`/`java`, CPython 3, GCC/G++) sem redistribuir esses binários.

## 4. Projetos Pesquisados e Avaliados na Etapa 0 (Não Incorporados por Decisão Técnica ou de Licença)

- **SmallBASIC** (GPLv3) — Não incorporado diretamente para evitar copyleft forte GPLv3; inspirou a sintaxe estruturada da *Theodoro BASIC Engine*.
- **CodeDroid** (GPLv3) — Analisado como referência de ergonomia mobile; não incorporado.
- **CheerpJ** (Licença comercial / Community Tier com restrições de redistribuição e CDN) — Não incorporado para garantir autonomia total offline e licenciamento 100% livre.
- **Pyodide** (MPL-2.0) — Avaliado; preterido na v1.0 em favor do MicroPython WASM (~430 KB, MIT) para boot instantâneo em smartphones e empacotamento 100% offline.

## 5. Preservação de Direitos Autorais

Todos os avisos de copyright originais das bibliotecas npm permanecem preservados em `node_modules/*/LICENSE` e documentados nesta matriz.

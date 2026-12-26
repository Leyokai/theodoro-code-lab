# PROJECT MASTER CONTEXT — THEODORO CODE LAB

**Versão do Documento:** 1.0.0  
**Data:** 2026-12-25  
**Produto:** THEODORO CODE LAB — Laboratório Portátil de Programação Educacional  
**Licença do Produto:** MIT License  

---

## 1. Visão e Propósito

O **Theodoro Code Lab** é um ambiente completo, moderno, acessível e multiplataforma de programação educacional criado para proporcionar a Theodoro (e a qualquer estudante) uma experiência autêntica de desenvolvimento de software — escrever, editar, organizar, compilar/interpretar, executar, depurar e aprender programação em múltiplas linguagens, com execução **local e offline** em smartphones, tablets e computadores.

---

## 2. Descoberta do Ambiente e Referências (Etapa 0)

### 2.1. Ambiente de Desenvolvimento Detectado
- **SO:** Windows (x64)
- **Workspace:** `D:\T-Gamer2\Arquivos\Renato\Projetos\Theodoro Code Lab`
- **Ferramentas pré-instaladas:** Python 3.10.11, OpenJDK 21.0.12 LTS (`javac` + `java`), Git 2.55.0, Google Chrome, Microsoft Edge, `winget`, `pip`.
- **Toolchain adicionada (gratuita, oficial, escopo de usuário):** Node.js v22 LTS portátil (`%LOCALAPPDATA%\Programs\nodejs`) para build Vite + TypeScript + CodeMirror 6 + Vitest.
- **GitHub CLI (`gh`):** Não instalado no ambiente; identidade Git configurada localmente (`LeYokai`). O repositório local será totalmente inicializado, versionado e deixado pronto para publicação assim que houver autorização de push remoto.

### 2.2. Referências Visuais Inspecionadas
Ambas as referências solicitadas foram localizadas e inspecionadas diretamente no ecossistema de projetos do usuário:

1. **Memory Eater** (`../FECIT 2026/01_Projeto_Julia_e_Maria_Alice/06_Jogo_Memory_Eater/`):
   - Inspiração aproveitada: Barra superior de alto contraste com identidade visual marcante e badges em âmbar/dourado, botões táteis amigáveis para celular (`min-height >= 44px`), feedback visual claro de progresso e prontidão, suporte nativo a instalação PWA (`manifest.json` + `sw.js`), transições sutis e foco deliberado em ergonomia móvel.
2. **Portal do Diário de Bordo — V FECIT 2026** (`../FECIT 2026/01_Projeto_Julia_e_Maria_Alice/04_Portal_Diario_de_Bordo/Atual/Portal_Diario_de_Bordo_v3/`):
   - Inspiração aproveitada: Barra de status institucional escura (`#0b132b`) com indicador luminoso de estado em tempo real, cabeçalhos com brilho radial atmosférico, cards funcionais modulares com codificação cromática por área, hierarquia tipográfica rigorosa, pílulas translúcidas (`backdrop-filter`) e arquitetura clara de módulos.

### 2.3. Identidade Visual Original — Theodoro Code Lab
- **Tema Escuro Padrão ("Obsidian Telemetry Lab"):** Fundo espacial profundo (`#070B14`, `#0C1324`, `#121C33`), bordas translúcidas de precisão, acentos em ciano elétrico (`#06B6D4`), cobalto (`#3B82F6`) e âmbar de laboratório (`#F59E0B`).
- **Tema Claro Alternativo ("FECIT Clean Lab"):** Superfícies limpas (`#F8FAFC`, `#FFFFFF`), tinta azul-marinho profunda (`#0F172A`) e acentos institucionais em azul e dourado.
- **Codificação cromática por linguagem:**
  - `BASIC`: Âmbar (`#F59E0B`)
  - `Python`: Ciano (`#38BDF8`)
  - `JavaScript`: Amarelo Solar (`#FACC15`)
  - `Java`: Laranja Chama (`#F97316`)
  - `C`: Índigo Cobalto (`#6366F1`)
  - `C++`: Violeta Néon (`#A855F7`)

---

## 3. Decisão de Plataforma e Estratégia de Execução

**Plataforma escolhida:** **Progressive Web App (PWA) em TypeScript + React + Vite + CodeMirror 6**, com **Web Workers isolados + Engines WebAssembly/Interpretadores 100% offline**, acompanhada de uma **Ponte Local Nativa opcional (`server/local_runner.py`)** para compilação/execução nativa (OpenJDK 21 `javac`/`java`, CPython 3, GCC/G++ quando disponíveis no computador).

### 3.1. Matriz de Linguagens Prioritárias (Todas as 6 Executáveis Localmente e Offline)

| # | Linguagem | Engine Offline no Navegador (Padrão) | Tipo de Execução | Ponte Local Opcional (Desktop) | Licença da Engine |
|---|-----------|--------------------------------------|------------------|-------------------------------|-------------------|
| 1 | **BASIC** | Theodoro BASIC Engine (AST + VM TS em Web Worker) | Interpretada (local/offline) | N/A (nativo em browser) | MIT (própria) |
| 2 | **Python** | MicroPython WebAssembly (`@micropython/micropython-webassembly-pyscript` em Web Worker) | WebAssembly / VM (local/offline) | CPython 3 nativo | MIT |
| 3 | **JavaScript** | QuickJS WebAssembly (`quickjs-emscripten` em Web Worker) | WebAssembly / VM sandboxed (local/offline) | N/A (QuickJS WASM já é completo) | MIT |
| 4 | **C** | JSCPP (em Web Worker isolado + extensões C stdio/math) | Interpretada (local/offline) | GCC nativo (se instalado) | MIT |
| 5 | **C++** | JSCPP (em Web Worker isolado + iostream/cstdio/cmath) | Interpretada (local/offline) | G++ nativo (se instalado) | MIT |
| 6 | **Java** | Theodoro Java VM (AST Parser + VM TS em Web Worker) | Interpretada / VM educacional (local/offline) | **OpenJDK 21 (`javac` + `java`)** compilado nativamente | MIT (própria) / GPLv2+CE (JDK local do usuário) |

> **Transparência técnica:** Nenhuma linguagem depende obrigatoriamente de servidores externos ou APIs pagas. Todas as 6 linguagens executam localmente e offline dentro de Web Workers isolados, com identificação explícita na interface de qual engine está ativa e de suas capacidades e limites.

---

## 4. Módulos do Produto

1. **Dashboard:** Identidade do laboratório, métricas de progresso, projetos recentes, seletor rápido de linguagens, trilha de atividades e atalhos de criação.
2. **IDE Completa (CodeMirror 6):** Destaque de sintaxe para todas as 6 linguagens, numeração de linhas, autoindentação, autocomplete, busca e substituição, múltiplas abas, desfazer/refazer, diagnóstico de erros em linha, salvamento automático (`IndexedDB` + `localStorage`) e **Teclado Auxiliar de Programação para dispositivos móveis**.
3. **Console Interativo:** `stdout`, `stderr`, `stdin` interativo em tempo real, mensagens de compilação/análise, histórico de execuções, cronômetro de execução em milissegundos e botão de interrupção imediata (hard-kill de Web Worker).
4. **Gerenciador de Projetos:** Criar, abrir, salvar, renomear, duplicar, excluir, importar (`.bas`, `.py`, `.js`, `.java`, `.c`, `.cpp`, `.json`), exportar (arquivo individual e pacote JSON do projeto) e organizar arquivos/pastas em árvore.
5. **Laboratório de Aprendizagem:** Exemplos práticos, exercícios progressivos com verificação automática de saída, desafios, projetos demonstrativos, explicações conceituais e **Comparador Poliglota** (o mesmo problema resolvido lado a lado em BASIC, Python, JavaScript, Java, C e C++, executável com 1 clique).

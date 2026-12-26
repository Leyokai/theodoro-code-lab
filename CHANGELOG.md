# CHANGELOG — THEODORO CODE LAB

Todas as mudanças relevantes deste projeto são documentadas neste arquivo seguindo [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-25

### Adicionado
- **Arquitetura & Governança:** `PROJECT_MASTER_CONTEXT.md`, `ARCHITECTURE.md`, `TECHNICAL_DECISIONS.md`, `SECURITY.md`, `ROADMAP.md`, `LICENSES_AND_ATTRIBUTIONS.md`, `TEST_REPORT.md` e `README.md`.
- **Identidade Visual Original:** Tema escuro padrão (*Obsidian Telemetry Lab*) e tema claro alternativo (*FECIT Clean Lab*) inspirados nos projetos *Memory Eater* e *Portal do Diário de Bordo — V FECIT 2026*.
- **PWA Offline-First:** `manifest.json`, ícones vetoriais e `sw.js` com cache local de assets e runtimes WebAssembly.
- **Dashboard Modular:** Visão geral de progresso, acesso rápido às 6 linguagens, projetos recentes, histórico de atividades e criação imediata de projetos.
- **IDE Completa (CodeMirror 6):** Destaque de sintaxe para BASIC, Python, JavaScript, Java, C e C++, numeração de linhas, autoindentação, autocomplete, busca/substituição, múltiplas abas, desfazer/refazer, diagnóstico de erros em linha, salvamento automático e teclado auxiliar de programação para dispositivos móveis.
- **Console Interativo:** `stdout`, `stderr`, `stdin` interativo, histórico de execuções, cronômetro de execução e interrupção imediata (hard-kill do Worker).
- **Gerenciador de Projetos:** CRUD completo de projetos, arquivos e pastas, duplicação, renomeação, importação e exportação em formatos nativos e pacote `.tclab.json`.
- **6 Engines Reais Locais e Offline:**
  - BASIC (Theodoro BASIC AST/VM em Web Worker).
  - Python (MicroPython WebAssembly empacotado localmente em Web Worker).
  - JavaScript (QuickJS WebAssembly com limite de memória e interrupção em Web Worker).
  - C e C++ (JSCPP em Web Worker).
  - Java (Theodoro Java AST/VM em Web Worker + Ponte Local Opcional com OpenJDK 21 `javac`/`java`).
- **Laboratório de Aprendizagem:** Exemplos práticos, exercícios progressivos com avaliação automática de saída, desafios, projetos demonstrativos e Comparador Poliglota entre linguagens.
- **Ponte Local Nativa Opcional:** `server/local_runner.py` em `127.0.0.1` para compilação nativa de OpenJDK 21, CPython 3 e GCC/G++.
- **Suíte Automatizada de Testes:** Validação 10×6 de linguagens, testes de workspace e testes de segurança/isolamento com Vitest.

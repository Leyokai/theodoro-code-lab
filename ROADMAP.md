# ROADMAP — THEODORO CODE LAB

## Versão 1.0.0 — Fundação e Laboratório Completo (Entregue e Validado)
- [x] **Etapa 0 — Descoberta:** Inspeção do ambiente, análise das referências (*Memory Eater* e *Portal V FECIT 2026*) e pesquisa de engines/licenças.
- [x] **Etapa 1 — Arquitetura:** Definição de PWA + CodeMirror 6 + Web Workers + engines locais MIT + Ponte Local opcional.
- [x] **Etapa 2 — Fundação:** Design system Obsidian Dark + FECIT Light, navegação modular, responsividade mobile/tablet/desktop, manifesto PWA e Service Worker.
- [x] **Etapa 3 — IDE:** CodeMirror 6 com 6 linguagens, múltiplas abas, busca/substituição, autocomplete, lint/diagnóstico, auto-save, gerenciador de projetos/pastas, teclado auxiliar mobile e console interativo.
- [x] **Etapa 4 — Linguagens:** Integração real e validada de BASIC, Python (MicroPython WASM), JavaScript (QuickJS WASM), C (JSCPP), C++ (JSCPP) e Java (Theodoro Java VM + OpenJDK 21 opcional via ponte local).
- [x] **Etapa 5 — Aprendizagem:** Exemplos práticos, exercícios progressivos com validação automática, desafios, projetos demonstrativos e Comparador Poliglota.
- [x] **Etapa 6 — Segurança:** Isolamento em Web Worker, bloqueio de rede, limites de tempo/passos/memória/output e hard-kill.
- [x] **Etapa 7 — Validação:** Matriz completa de testes 10×6 (111 testes Vitest), testes de persistência, segurança, Ponte Local e E2E ao vivo no navegador (desktop + mobile).
- [x] **Etapa 8 — Publicação:** Documentação completa, verificação de licenças, build de produção `dist/` e repositório Git local versionado (`v1.0.0`, pronto para push remoto).

## Versão 1.1.0 — Expansão Pedagógica (Planejado)
- Depuração passo a passo visual (breakpoints e inspeção de variáveis em BASIC e Java VM).
- Exportação de projetos em `.zip` e importação de diretórios completos.
- Novos módulos de desafios: Algoritmos Clássicos, Matemática Computacional e Estruturas de Dados.
- Suporte opcional ao pacote Pyodide sob demanda (para NumPy/gráficos em dispositivos com >= 4 GB RAM).

## Versão 1.2.0 — Novas Linguagens e Empacotamento (Planejado)
- Integração de SQL (SQLite WASM) e Lua (Wasmoon) aproveitando a arquitetura extensível de engines.
- Empacotamento opcional como aplicativo Android TWA/Capacitor e executável Desktop Tauri a partir do mesmo build web.

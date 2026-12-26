# CHANGELOG — THEODORO CODE LAB

Todas as mudanças relevantes deste projeto são documentadas neste arquivo seguindo [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Semantic Versioning](https://semver.org/).

## [1.1.0] - 2026-12-26

### Adicionado
- **BASIC Híbrido (PC + RFO BASIC! Android):** Upgrade completo da `Theodoro BASIC Engine` para executar de forma nativa tanto código clássico de PC (`QBasic`/`SmallBASIC`) quanto código **RFO BASIC! 1.91 (BASIC! da Mougino)** usado em toda a Parte 1 de *Meu Primeiro Livro de Programação*.
- **Seletor de Dialeto BASIC na IDE:** `Híbrido (PC + Android)` *(padrão)*, `RFO Android (Livro)` e `Clássico (PC)`, além de destaque de sintaxe e autocomplete para todos os comandos com ponto.
- **Device Capabilities Bridge (Android Real + Bancada Virtual no PC):**
  - **Voz (`tts.init`, `tts.speak`, `tts.stop`)** via Web Speech API em PT-BR no Android e no PC.
  - **Áudio & Háptica (`tone`, `vibrate`, `pause`)** via Web Audio API + `navigator.vibrate`.
  - **Gráficos 2D e Toque (`gr.open`, `gr.screen`, `gr.color`, `gr.set.stroke`, `gr.point`, `gr.circle`, `gr.line`, `gr.rect`, `gr.text.draw`, `gr.hide`, `gr.show`, `gr.touch`, `gr.render`, `gr.cls`, `gr.close`)** em Canvas 2D interativo (toque + mouse).
  - **Sensores (`sensors.list`, `sensors.open`, `sensors.read`, `sensors.close`, `array.length`)** com `DeviceMotionEvent` real no Android + **Simulador de Sensores (presets + sliders X/Y/Z)** no PC.
  - **GPS (`gps.open`, `gps.latitude`, `gps.longitude`, `gps.speed`, `gps.close`)** com Geolocation real + **GPS Virtual** com controles N/S/L/O para uso indoor e PC.
  - **Interface & Simulação Segura (`dialog.message`, `popup`, `clipboard.put`, `kb.show`, `inkey$`, `cls`, `wakelock`, `sms.send`, `sms.rcv.init`, `sms.rcv.next`, `phone.call`, `encode$`, `decode$`, `ascii`, `trim$` 2 args, `floor`, `clock`)**.
  - **Sintaxe RFO completa:** `do ... until <cond>` (sem `loop`), `while ... repeat`, `if ... endif` sem `then` obrigatório, operadores `&`/`|`/`!`, comentários `%`/`!!`, vetores `s$[i]` e normalização automática de aspas tipográficas (`“ ”`).
- **Suíte de Testes v1.1 (`tests/basic_rfo_android.test.ts`):** +8 suítes completas elevando o total automatizado para **120 / 120 PASS**.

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

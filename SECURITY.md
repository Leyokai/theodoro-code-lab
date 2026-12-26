# SECURITY — THEODORO CODE LAB

Este documento descreve as garantias reais de segurança, os mecanismos de isolamento implementados e as limitações conhecidas do **Theodoro Code Lab**. Tratamento de erros **não** é confundido com sandbox.

---

## 1. Modelo de Ameaças

Um ambiente de programação educacional executa código arbitrário escrito ou colado pelo estudante. Os principais riscos são:
1. **Loops infinitos / recursão infinita** travando o dispositivo ou a aba do navegador.
2. **Consumo excessivo de memória** (ex.: alocação de listas/arrays gigantes).
3. **Flood de saída (`stdout`/`stderr`)** congelando o navegador por excesso de nós DOM.
4. **Acesso indevido a arquivos do dispositivo ou rede** (exfiltração de dados, requisições não autorizadas).
5. **Injeção de HTML/XSS** via saída do programa impressa no Console.

---

## 2. Garantias Reais Implementadas

### 2.1. Execução no Navegador (Modo Padrão — Offline)
- **Isolamento de Thread (Web Worker):** Todo código do usuário executa fora da thread principal da UI, sem acesso a `window`, `document`, `DOM`, `localStorage` ou `IndexedDB` da aplicação.
- **Restrição de Rede no Worker:** Antes de executar código do usuário, o Worker neutraliza/bloqueia referências de rede (`fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts`) para código interpretado, e o **QuickJS WASM** executa em uma VM WebAssembly completamente destituída de qualquer API de rede ou sistema de arquivos.
- **Limites de Execução (Timeout + Step Budget):**
  - Timeout rígido padrão configurável (ex.: **5.000 ms** por execução, extensível até 15.000 ms para programas legítimos; pausado enquanto o usuário digita em `stdin`).
  - Limite de passos/operações em interpretadores AST (BASIC, Java VM, JSCPP) e `interruptHandler` nativo no QuickJS WASM.
  - **Hard Kill:** Caso o programa não responda (ex.: loop infinito em WASM), o orquestrador executa `worker.terminate()`, encerrando imediatamente a thread do sistema operacional alocada pelo navegador.
- **Limites de Memória:**
  - **QuickJS WASM:** `runtime.setMemoryLimit(16 * 1024 * 1024)` (16 MB) e `setMaxStackSize(512 * 1024)` (512 KB) aplicados diretamente pelo alocador C do QuickJS.
  - **MicroPython WASM:** Heap fixo isolado na memória linear do módulo WebAssembly.
  - **BASIC / Java VM / JSCPP:** Limites de profundidade de pilha de chamadas (recursion guard, máx. 256 quadros), limite de tamanho de arrays e limite de passos.
- **Proteção contra Output Flood:** O console trunca com aviso claro após **200 KB** ou **2.000 linhas** por execução, impedindo travamento de renderização.
- **Proteção contra XSS:** Toda saída `stdout`/`stderr` é renderizada como texto puro via React (nunca `dangerouslySetInnerHTML`).
- **Acesso a Arquivos:** Código executado no navegador **não** tem acesso ao sistema de arquivos do host; somente arquivos explicitamente importados pelo usuário entram no workspace virtual.

### 2.2. Ponte Local Nativa Opcional (`server/local_runner.py`)
Quando o usuário inicia voluntariamente a ponte local no computador desktop:
- **Bind estrito em loopback:** Escuta exclusivamente em `127.0.0.1` (nunca `0.0.0.0`), não acessível pela rede externa.
- **Diretório temporário efêmero:** Cada execução ocorre em uma pasta temporária isolada (`tempfile.TemporaryDirectory`) excluída imediatamente após o término.
- **Timeout de processo:** `subprocess.run(..., timeout=8)` com encerramento forçado da árvore de processo em caso de estouro de tempo.
- **Limite de saída:** Captura truncada em 200 KB.
- **Sem shell interpolation:** Todos os comandos (`javac`, `java`, `python`, `gcc`, `g++`) são invocados com lista de argumentos (`shell=False`), evitando command injection.

---

## 3. Limitações Conhecidas e Transparência

1. **Web Worker não substitui isolamento de kernel (VM/Container):** A proteção no navegador depende da sandbox de processos do próprio navegador (Chrome/Edge/Firefox/Safari).
2. **Ponte Local Nativa (`server/local_runner.py`):** No Windows sem containers/AppContainer, processos filhos locais (`java`, `python`, `gcc`) rodam com os privilégios do usuário atual do sistema operacional (embora em diretório temporário efêmero e com timeout). Por isso a ponte local é **estritamente opcional (desativada por padrão)** e recomendada apenas para código próprio do estudante em ambiente educacional controlado.
3. **Memória em interpretadores JS puros (BASIC, Java VM, JSCPP):** JavaScript no navegador não expõe um limite exato em bytes por objeto, por isso a contenção de memória nessas 3 engines é feita por limites de passos, tamanho máximo de arrays, profundidade de pilha e hard-kill por timeout.

---

## 4. Privacidade e Segredos

- Nenhum código do usuário é enviado para servidores externos.
- Nenhuma chave de API, token ou credencial é necessária ou armazenada pela aplicação.
- Todos os dados de projetos permanecem exclusivamente no dispositivo do usuário.

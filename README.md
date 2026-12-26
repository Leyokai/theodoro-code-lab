# THEODORO CODE LAB

**Laboratório Portátil, Moderno e Offline-First de Programação Educacional**

[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b.svg)](./LICENSE)
[![Languages](https://img.shields.io/badge/Linguagens-BASIC%20%7C%20Python%20%7C%20JS%20%7C%20Java%20%7C%20C%20%7C%20C%2B%2B-38bdf8.svg)](#linguagens-e-engines-reais)
[![Mode](https://img.shields.io/badge/Execu%C3%A7%C3%A3o-100%25%20Local%20%26%20Offline-10b981.svg)](#arquitetura-e-seguran%C3%A7a)

O **Theodoro Code Lab** é um ambiente completo de programação (PWA multiplataforma para smartphones, tablets e computadores) projetado para proporcionar uma experiência real de desenvolvimento de software — escrever, organizar, executar, depurar e comparar programas em **6 linguagens reais** com execução local, isolada e offline.

---

## Principais Funcionalidades

- **Dashboard Modular:** Identidade do laboratório, indicadores de progresso, acesso rápido às 6 linguagens, projetos recentes e histórico de atividades.
- **IDE Completa (CodeMirror 6):** Destaque de sintaxe para BASIC, Python, JavaScript, Java, C e C++, numeração de linhas, autoindentação, autocomplete, busca e substituição (`Ctrl+F` / `Ctrl+H`), múltiplas abas, desfazer/refazer, diagnóstico de erros em linha, auto-save e **Teclado Auxiliar de Programação** projetado deliberadamente para telas sensíveis ao toque.
- **Console Interativo:** `stdout`, `stderr`, `stdin` interativo em tempo real (e buffer em lote), mensagens de compilação, cronômetro em milissegundos, histórico de execuções e interrupção imediata (*hard-kill* de Web Worker).
- **Gerenciador de Projetos:** Criar, abrir, renomear, duplicar, excluir, organizar em pastas, importar (`.bas`, `.py`, `.js`, `.java`, `.c`, `.cpp`, `.tclab.json`) e exportar arquivos individuais ou pacotes completos do projeto.
- **Laboratório de Aprendizagem Poliglota:** 6 lições progressivas com validação automática de saída em todas as 6 linguagens, **Comparador Poliglota** lado a lado e 6 projetos demonstrativos executáveis.
- **Temas Dark & Light:** Tema escuro padrão (*Obsidian Telemetry Lab*) e tema claro alternativo (*FECIT Clean Lab*), inspirados em *Memory Eater* e *Portal do Diário de Bordo — V FECIT 2026*.
- **PWA Instalável & Offline-First:** Manifesto web e Service Worker empacotando interface e runtimes WebAssembly localmente.

---

## Linguagens e Engines Reais

Todas as linguagens anunciadas executam código real localmente — nenhuma é simulada ou depende de API externa:

| Linguagem | Extensão | Engine Offline Padrão (Web Worker) | Classificação | Ponte Local Opcional (Desktop) |
|---|---|---|---|---|
| **BASIC** | `.bas` | Theodoro BASIC Híbrido (PC + RFO BASIC! Android: TTS, GR.*, Sensores, GPS, Áudio, SMS simulado) | Interpretada (local/offline) | — |
| **Python** | `.py` | MicroPython WebAssembly (`micropython.wasm`) | Executada em WebAssembly (local/offline) | CPython 3 nativo |
| **JavaScript** | `.js` | QuickJS WebAssembly (`quickjs-emscripten`) | Máquina Virtual WASM sandboxed (local/offline) | — |
| **Java** | `.java` | Theodoro Java VM (AST/VM TS) | Máquina Virtual educacional (local/offline) | **OpenJDK 21 (`javac` + `java`)** compilado |
| **C** | `.c` | JSCPP Engine | Interpretada localmente (offline) | GCC nativo (se instalado) |
| **C++** | `.cpp` | JSCPP Engine | Interpretada localmente (offline) | G++ nativo (se instalado) |

---

## Instalação e Desenvolvimento

### Pré-requisitos
- **Node.js 20+** (LTS recomendado) e `npm`.
- *(Opcional — para Ponte Local Nativa no desktop)*: Python 3.10+ e/ou OpenJDK (`javac`/`java`), GCC/G++.

### Passo a Passo

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar ambiente de desenvolvimento (com headers COOP/COEP para SharedArrayBuffer)
npm run dev

# 3. Executar suíte completa de testes automatizados (111 testes)
npm test

# 4. Gerar build de produção (dist/)
npm run build

# 5. Visualizar o build de produção localmente
npm run preview
```

### Ponte Local Nativa Opcional (Compilação OpenJDK / CPython / GCC no PC)

Para ativar compilação nativa real com `javac`/`java` (OpenJDK) ou `python` locais no computador (escutando apenas em `127.0.0.1:47821`):

```bash
npm run bridge
# ou:
python server/local_runner.py
```

A IDE detecta a ponte automaticamente e libera o seletor de engine na barra superior. Sem a ponte, todas as 6 linguagens continuam funcionando 100% offline no navegador.

---

## Arquitetura e Segurança

- Execução isolada em **Web Workers** fora da thread principal da interface.
- **QuickJS WASM** com limite explícito de memória (16 MB) e `interruptHandler`, sem acesso a `fetch`, `window`, `document` ou `localStorage`.
- Proteção contra loops infinitos via contagem de passos, timeout configurável e `worker.terminate()` imediato.
- Truncamento automático de flood de saída (`stdout`/`stderr`) e renderização segura sem `innerHTML`.

Consulte os documentos de governança para detalhes completos:

- [PROJECT_MASTER_CONTEXT.md](./PROJECT_MASTER_CONTEXT.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [TECHNICAL_DECISIONS.md](./TECHNICAL_DECISIONS.md)
- [SECURITY.md](./SECURITY.md)
- [LICENSES_AND_ATTRIBUTIONS.md](./LICENSES_AND_ATTRIBUTIONS.md)
- [TEST_REPORT.md](./TEST_REPORT.md)
- [ROADMAP.md](./ROADMAP.md)
- [CHANGELOG.md](./CHANGELOG.md)

---

## Licença

Distribuído sob a **MIT License**. Consulte [LICENSE](./LICENSE) e [LICENSES_AND_ATTRIBUTIONS.md](./LICENSES_AND_ATTRIBUTIONS.md).

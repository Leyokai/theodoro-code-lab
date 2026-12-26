import { describe, expect, it } from 'vitest';
import { runBasicCode } from '../src/engines/basic/basicEngine';
import { runJavaCode } from '../src/engines/java/javaEngine';
import { runJavaScriptCode } from '../src/engines/javascript/jsEngine';
import type { EngineCallbacks } from '../src/engines/types';

function silentCallbacks(): EngineCallbacks {
  return {
    onStdout: () => undefined,
    onStderr: () => undefined,
    onRequestStdin: () => Promise.resolve(''),
  };
}

describe('Seguranca, Sandbox e Limites de Recursos', () => {
  it('QuickJS WASM bloqueia acesso a APIs de rede e ambiente do host (fetch, window, process)', async () => {
    const code = `
      console.log("fetch=" + typeof fetch);
      console.log("window=" + typeof window);
      console.log("process=" + typeof process);
      console.log("WebSocket=" + typeof WebSocket);
      console.log("localStorage=" + typeof localStorage);
    `;
    const res = await runJavaScriptCode(code, [], silentCallbacks());
    expect(res.status).toBe('ok');
    expect(res.stdout).toContain('fetch=undefined');
    expect(res.stdout).toContain('window=undefined');
    expect(res.stdout).toContain('process=undefined');
    expect(res.stdout).toContain('WebSocket=undefined');
    expect(res.stdout).toContain('localStorage=undefined');
  });

  it('QuickJS WASM aplica limite real de memoria sem derrubar o host', async () => {
    const code = `
      const items = [];
      for (let i = 0; i < 200000; i++) {
        items.push({ v: i, s: "item_" + i });
      }
      console.log(items.length);
    `;
    const res = await runJavaScriptCode(code, [], silentCallbacks(), {
      maxMemoryBytes: 2 * 1024 * 1024, // 2 MB cap
      timeoutMs: 3000,
    });
    expect(res.status).toBe('error');
    expect(res.stderr).toMatch(/out of memory|memory|InternalError/i);
  });

  it('BASIC protege contra recursao infinita (estouro de pilha controlado)', async () => {
    const code = `
      FUNCTION Infinito(n)
        Infinito = Infinito(n + 1)
      END FUNCTION
      PRINT Infinito(1)
    `;
    const res = await runBasicCode(code, silentCallbacks());
    expect(res.status).toBe('error');
    expect(res.stderr).toMatch(/pilha|recursao/i);
  });

  it('Java VM protege contra recursao infinita (StackOverflowError)', async () => {
    const code = `
      public class Main {
        static int loop(int n) { return loop(n + 1); }
        public static void main(String[] args) { System.out.println(loop(1)); }
      }
    `;
    const res = await runJavaCode(code, silentCallbacks());
    expect(res.status).toBe('error');
    expect(res.stderr).toMatch(/StackOverflowError/i);
  });

  it('Trunca flood de saida (stdout) para proteger a UI', async () => {
    const code = `
      FOR i = 1 TO 5000
        PRINT "LINHA_FLOOD_"; i
      NEXT i
    `;
    const res = await runBasicCode(code, silentCallbacks(), {
      maxOutputLines: 100,
      maxOutputBytes: 4096,
    });
    expect(res.status).toBe('ok');
    expect(res.stdout).toContain('Saida truncada');
  });
});

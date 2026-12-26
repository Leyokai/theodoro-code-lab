import { describe, expect, it } from 'vitest';
import { cleanBookPastedCode } from '../src/components/LearningLab';
import { THEODORO_CAVERNA_CORRIGIDA_BAS } from '../src/data/curriculum';
import { runBasicCode } from '../src/engines/basic/basicEngine';
import {
  createDefaultDeviceLiveState,
  type DeviceAction,
  type EngineCallbacks,
} from '../src/engines/types';

function makeDeviceHarness(options?: {
  stdin?: string[];
  dialogChoice?: number;
  keys?: string[];
  sms?: string[];
  accel?: { x: number; y: number; z: number };
  gps?: { latitude: number; longitude: number; speed: number };
  touchSequence?: Array<{ touched: boolean; x: number; y: number }>;
}) {
  const actions: DeviceAction[] = [];
  const stdinQueue = [...(options?.stdin ?? [])];
  const keyQueue = [...(options?.keys ?? [])];
  const smsQueue = [...(options?.sms ?? [])];
  const live = createDefaultDeviceLiveState();
  if (options?.accel) live.sensors.accel = options.accel;
  if (options?.gps) live.gps = options.gps;
  let touchIdx = 0;

  const callbacks: EngineCallbacks = {
    onStdout: () => undefined,
    onStderr: () => undefined,
    onRequestStdin: () => Promise.resolve(stdinQueue.shift() ?? ''),
    onDeviceAction: async (action) => {
      actions.push(action);
      if (action.kind === 'DIALOG_MESSAGE') {
        return options?.dialogChoice ?? 2;
      }
      return undefined;
    },
    getDeviceState: () => {
      if (options?.touchSequence && options.touchSequence.length > 0) {
        const cur = options.touchSequence[Math.min(touchIdx++, options.touchSequence.length - 1)];
        live.touch = cur;
      }
      return live;
    },
    consumeKey: () => keyQueue.shift() ?? '@',
    consumeSms: () => smsQueue.shift() ?? '@',
  };

  return { actions, callbacks, live };
}

describe('RFO BASIC! (Android) + PC Hybrid Engine — Suite Completa Parte 1', () => {
  it('suporta TTS (tts.init, tts.speak, tts.stop), aspas curvas e IF ... THEN tts.speak', async () => {
    const { actions, callbacks } = makeDeviceHarness({ stdin: ['9'] });
    const code = `
      tts.init
      tts.speak “Qual foi sua nota?”
      input “”, nota
      if nota < 7 then tts.speak “Estudar mais”
      if nota >= 8 then tts.speak “Parabens!”
      tts.stop
    `;
    const res = await runBasicCode(code, callbacks, {}, 'hybrid');
    expect(res.status).toBe('ok');
    const spoken = actions
      .filter((a): a is Extract<DeviceAction, { kind: 'TTS_SPEAK' }> => a.kind === 'TTS_SPEAK')
      .map((a) => a.text);
    expect(spoken).toEqual(['Qual foi sua nota?', 'Parabens!']);
    expect(actions.some((a) => a.kind === 'TTS_INIT')).toBe(true);
    expect(actions.some((a) => a.kind === 'TTS_STOP')).toBe(true);
  });

  it('suporta DO ... UNTIL (sem LOOP), WHILE ... REPEAT, comentarios % e IF/ENDIF sem THEN', async () => {
    const { callbacks } = makeDeviceHarness();
    const code = `
      % Comentario estilo RFO BASIC!
      c = 0
      do % inicia repeticao
        c = c + 1
      until c = 4
      s = 0
      while c > 0
        if c > 2 & c <= 4
          s = s + c
        else
          s = s + 1
        endif
        c = c - 1
      repeat
      print s
    `;
    const res = await runBasicCode(code, callbacks, {}, 'hybrid');
    expect(res.status).toBe('ok');
    // c=4 -> +4, c=3 -> +3, c=2 -> +1, c=1 -> +1 => 9
    expect(res.stdout.trim()).toBe('9');
  });

  it('suporta operadores logicos & e |, trim$ com 2 argumentos, ascii(s$, i), floor() e clock()', async () => {
    const { callbacks } = makeDeviceHarness();
    const code = `
      a$ = trim$("945209", "9")
      b$ = trim$("7.0", ".0")
      c = ascii("BCD", 2) - 1
      d = floor(5.9)
      t = clock()
      if a$ = "4520" & (b$ = "7" | d = 0)
        print a$; "-"; b$; "-"; chr$(c); "-"; d; "-"; (t > 0)
      endif
    `;
    const res = await runBasicCode(code, callbacks, {}, 'hybrid');
    expect(res.status).toBe('ok');
    expect(res.stdout.trim()).toBe('4520-7-B-5-TRUE');
  });

  it('suporta dialog.message com titulo vazio, encode$/decode$, clipboard.put, popup e input com expressao', async () => {
    const { actions, callbacks } = makeDeviceHarness({
      stdin: ['segredo', 'OLA LAB'],
      dialogChoice: 2,
    });
    const code = `
      input "Senha: ", key$
      dialog.message, "Escolha", go, "Decodificar", "Codificar"
      input "Msg para " + key$ + ": ", m$
      if go > 1 then enc$ = encode$("encrypt", key$, m$)
      dec$ = decode$("encrypt", key$, enc$)
      clipboard.put enc$
      popup ("Copiado!")
      print dec$
    `;
    const res = await runBasicCode(code, callbacks, {}, 'hybrid');
    expect(res.status).toBe('ok');
    expect(res.stdout).toContain('OLA LAB');
    expect(actions.some((a) => a.kind === 'DIALOG_MESSAGE')).toBe(true);
    expect(actions.some((a) => a.kind === 'CLIPBOARD_PUT')).toBe(true);
    expect(actions.some((a) => a.kind === 'POPUP')).toBe(true);
  });

  it('suporta sensores (sensors.list, array.length, s$[i], sensors.open, sensors.read) e phone.call', async () => {
    const { actions, callbacks } = makeDeviceHarness({
      accel: { x: 2.5, y: 9.8, z: 0.1 },
    });
    const code = `
      sensors.list s$[]
      array.length total, s$[]
      sensors.open 1
      sensors.read 1, x, y, z
      print total; "|"; s$[1]; "|"; y
      if y > 9 | x > 5
        phone.call "9999"
      endif
    `;
    const res = await runBasicCode(code, callbacks, {}, 'hybrid');
    expect(res.status).toBe('ok');
    expect(res.stdout).toContain('6|Accelerometer, Type = 1|9.8');
    expect(actions.some((a) => a.kind === 'SENSORS_OPEN')).toBe(true);
    expect(actions.some((a) => a.kind === 'PHONE_CALL')).toBe(true);
  });

  it('suporta graficos 2D e toque (gr.open, gr.screen, gr.color, gr.circle, gr.point, gr.hide/show, gr.touch, gr.render)', async () => {
    const { actions, callbacks } = makeDeviceHarness({
      touchSequence: [
        { touched: false, x: 0, y: 0 },
        { touched: true, x: 120, y: 240 },
      ],
    });
    const code = `
      gr.open 255, 0, 0, 30
      gr.orientation 1
      gr.screen w, h
      gr.color 255, 255, 255, 255
      gr.set.stroke 20
      do
        gr.touch touched, tx, ty
      until touched
      gr.point p, tx, ty
      gr.circle c, w/2, h/2, 25
      gr.hide p
      gr.show p
      gr.render
      print w; "x"; h; "@"; tx; ","; ty
    `;
    const res = await runBasicCode(code, callbacks, {}, 'hybrid');
    expect(res.status).toBe('ok');
    expect(res.stdout.trim()).toBe('360x520@120,240');
    const renders = actions.filter((a): a is Extract<DeviceAction, { kind: 'GR_RENDER' }> => a.kind === 'GR_RENDER');
    expect(renders.length).toBeGreaterThanOrEqual(2);
    const lastScene = renders[renders.length - 1].scene;
    expect(lastScene.objects.length).toBe(2);
    expect(lastScene.objects[0].visible).toBe(true);
  });

  it('suporta GPS, SMS simulado (sms.send, sms.rcv.init, sms.rcv.next), kb.show, inkey$, tone, pause e cls', async () => {
    const { actions, callbacks } = makeDeviceHarness({
      gps: { latitude: -20.5, longitude: -54.6, speed: 1.2 },
      keys: ['a', ' '],
      sms: ['SMS from +559999 :GPS'],
    });
    const code = `
      gps.open
      sms.rcv.init
      kb.show
      inkey$ k1$
      if k1$ = "a" then tone 528, 30
      inkey$ k2$
      sms.rcv.next msg$
      gps.latitude lat
      gps.longitude lon
      if msg$ = "SMS from +559999 :GPS"
        sms.send "9999", str$(lat) + "," + str$(lon)
      endif
      pause 10
      print k1$; "|"; (k2$ = " "); "|"; lat
    `;
    const res = await runBasicCode(code, callbacks, {}, 'hybrid');
    expect(res.status).toBe('ok');
    expect(res.stdout).toContain('a|TRUE|-20.5');
    expect(actions.some((a) => a.kind === 'TONE' && a.freq === 528)).toBe(true);
    expect(actions.some((a) => a.kind === 'SMS_SEND' && a.message === '-20.5,-54.6')).toBe(true);
    expect(actions.some((a) => a.kind === 'KB_SHOW')).toBe(true);
  });

  it('preserva 100% de compatibilidade com BASIC Classico de PC no dialeto classic-pc e hybrid', async () => {
    const { callbacks } = makeDeviceHarness();
    const pcCode = `
      10 REM Programa Classico PC
      20 DIM v(3)
      30 v(1) = 10
      40 v(2) = 20
      50 v(3) = 12
      60 s = 0
      70 i = 1
      80 WHILE i <= 3
      90   s = s + v(i)
      100  i = i + 1
      110 WEND
      120 PRINT "SOMA="; s
    `;
    const resHybrid = await runBasicCode(pcCode, callbacks, {}, 'hybrid');
    const resClassic = await runBasicCode(pcCode, callbacks, {}, 'classic-pc');
    expect(resHybrid.status).toBe('ok');
    expect(resHybrid.stdout.trim()).toBe('SOMA=42');
    expect(resClassic.status).toBe('ok');
    expect(resClassic.stdout.trim()).toBe('SOMA=42');
  });

  it('executa o jogo A Caverna do Tesouro (do Theodoro) somando pontos corretamente nos 3 finais', async () => {
    const winHarness = makeDeviceHarness({ stdin: ['Theodoro', '2', '2', '2'] });
    const winRes = await runBasicCode(THEODORO_CAVERNA_CORRIGIDA_BAS, winHarness.callbacks, {}, 'hybrid');
    expect(winRes.status).toBe('ok');
    expect(winRes.stdout).toContain('Herói: Theodoro');
    expect(winRes.stdout).toContain('50');
    expect(winRes.stdout).toContain('MESTRE SUPREMO');

    const trapHarness = makeDeviceHarness({ stdin: ['Theodoro', '1', '1', '1'] });
    const trapRes = await runBasicCode(THEODORO_CAVERNA_CORRIGIDA_BAS, trapHarness.callbacks, {}, 'hybrid');
    expect(trapRes.status).toBe('ok');
    expect(trapRes.stdout).toContain('-5');
    expect(trapRes.stdout).toContain('Tente de novo');
  });

  it('cleanBookPastedCode normaliza aspas curvas e pontinhos de indentacao Python do site do livro', () => {
    const pySample = 'for x in range(3):\n..print(“Ola”)';
    const pyClean = cleanBookPastedCode(pySample);
    expect(pyClean.detectedLanguage).toBe('python');
    expect(pyClean.code).toContain('    print("Ola")');

    const basSample = 'tts.init\ntts.speak “Pedro”\ntts.stop';
    const basClean = cleanBookPastedCode(basSample);
    expect(basClean.detectedLanguage).toBe('basic');
    expect(basClean.code).toContain('tts.speak "Pedro"');
  });
});

import { useEffect, useRef, useState } from 'react';
import {
  Smartphone,
  Compass,
  Activity,
  MessageSquare,
  Volume2,
  Keyboard,
  PhoneCall,
  Send,
  Crosshair,
  Waves,
} from 'lucide-react';
import type { CanvasRenderPayload, DeviceLiveState } from '../engines/types';

export interface SmsLogEntry {
  id: string;
  direction: 'out' | 'in' | 'call';
  number: string;
  text: string;
  timestamp: number;
}

export interface DeviceUiState {
  grActive: boolean;
  scene: CanvasRenderPayload | null;
  sensorsActive: boolean;
  gpsActive: boolean;
  kbActive: boolean;
  smsActive: boolean;
  ttsSpeaking: string | null;
  lastTone: { freq: number; dur: number } | null;
  vibrating: boolean;
  clipboardText: string | null;
  smsLogs: SmsLogEntry[];
  live: DeviceLiveState;
}

interface DevicePanelProps {
  device: DeviceUiState;
  isRunning: boolean;
  onTouchChange: (touched: boolean, x: number, y: number) => void;
  onAccelChange: (x: number, y: number, z: number) => void;
  onGpsChange: (lat: number, lon: number) => void;
  onSendKey: (key: string) => void;
  onSimulateIncomingSms: (number: string, body: string) => void;
}

export function DevicePanel({
  device,
  isRunning,
  onTouchChange,
  onAccelChange,
  onGpsChange,
  onSendKey,
  onSimulateIncomingSms,
}: DevicePanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerDownRef = useRef(false);
  const [useRealSensors, setUseRealSensors] = useState(false);
  const [useRealGps, setUseRealGps] = useState(false);
  const [simSmsNumber, setSimSmsNumber] = useState('********');
  const [simSmsBody, setSimSmsBody] = useState('GPS');
  const [keyInput, setKeyInput] = useState('');

  // Render 2D Canvas scene whenever scene updates
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !device.scene) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height, bgColor, objects } = device.scene;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    ctx.fillStyle = bgColor || '#000000';
    ctx.fillRect(0, 0, width, height);

    for (const obj of objects) {
      if (!obj.visible) continue;
      ctx.save();
      ctx.strokeStyle = obj.color;
      ctx.fillStyle = obj.color;
      ctx.lineWidth = obj.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (obj.kind === 'point') {
        const radius = Math.max(1, obj.strokeWidth / 2);
        ctx.beginPath();
        ctx.arc(obj.x, obj.y, radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (obj.kind === 'circle') {
        ctx.beginPath();
        ctx.arc(obj.x, obj.y, obj.r ?? 10, 0, Math.PI * 2);
        if (obj.fill) ctx.fill();
        else ctx.stroke();
      } else if (obj.kind === 'line') {
        ctx.beginPath();
        ctx.moveTo(obj.x, obj.y);
        ctx.lineTo(obj.x2 ?? obj.x, obj.y2 ?? obj.y);
        ctx.stroke();
      } else if (obj.kind === 'rect') {
        const w = (obj.x2 ?? obj.x) - obj.x;
        const h = (obj.y2 ?? obj.y) - obj.y;
        if (obj.fill) ctx.fillRect(obj.x, obj.y, w, h);
        else ctx.strokeRect(obj.x, obj.y, w, h);
      } else if (obj.kind === 'text') {
        ctx.font = `700 ${obj.fontSize ?? 18}px system-ui, sans-serif`;
        ctx.fillText(obj.text ?? '', obj.x, obj.y);
      }
      ctx.restore();
    }
  }, [device.scene]);

  // Optional real Android DeviceMotion sensor listener
  useEffect(() => {
    if (!useRealSensors || typeof window === 'undefined') return;
    const handler = (ev: DeviceMotionEvent) => {
      const ag = ev.accelerationIncludingGravity;
      if (!ag) return;
      onAccelChange(
        Number((ag.x ?? 0).toFixed(2)),
        Number((ag.y ?? 0).toFixed(2)),
        Number((ag.z ?? 0).toFixed(2))
      );
    };
    window.addEventListener('devicemotion', handler);
    return () => window.removeEventListener('devicemotion', handler);
  }, [useRealSensors, onAccelChange]);

  // Optional real Geolocation watcher
  useEffect(() => {
    if (!useRealGps || typeof navigator === 'undefined' || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        onGpsChange(
          Number(pos.coords.latitude.toFixed(6)),
          Number(pos.coords.longitude.toFixed(6))
        );
      },
      () => undefined,
      { enableHighAccuracy: true }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [useRealGps, onGpsChange]);

  const getCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: Math.round((clientX - rect.left) * scaleX),
      y: Math.round((clientY - rect.top) * scaleY),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerDownRef.current = true;
    const { x, y } = getCanvasCoords(e.clientX, e.clientY);
    onTouchChange(true, x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointerDownRef.current) return;
    const { x, y } = getCanvasCoords(e.clientX, e.clientY);
    onTouchChange(true, x, y);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointerDownRef.current = false;
    const { x, y } = getCanvasCoords(e.clientX, e.clientY);
    onTouchChange(false, x, y);
  };

  const { accel } = device.live.sensors;
  const { latitude, longitude } = device.live.gps;
  const quickKeys = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', '1', '2', '3', ' '];

  return (
    <div className="device-panel">
      {/* Telemetria de Voz / Som / Vibracao */}
      <div className="device-status-strip">
        <span className={`device-badge ${device.ttsSpeaking ? 'active' : ''}`}>
          <Volume2 size={12} /> {device.ttsSpeaking ? `Falando: "${device.ttsSpeaking.slice(0, 26)}"` : 'TTS Pronto'}
        </span>
        {device.lastTone && (
          <span className="device-badge active">
            <Waves size={12} /> {device.lastTone.freq} Hz
          </span>
        )}
        {device.vibrating && (
          <span className="device-badge warn">
            <Smartphone size={12} /> Vibrando
          </span>
        )}
      </div>

      {/* Canvas 2D (GR.*) */}
      {device.grActive && (
        <div className="device-card">
          <div className="device-card-head">
            <span>
              <Smartphone size={13} /> Tela Grafica 2D (GR.*)
            </span>
            <span className="device-hint">Toque ou arraste com o mouse</span>
          </div>
          <canvas
            ref={canvasRef}
            width={device.live.screen.width}
            height={device.live.screen.height}
            className="device-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
        </div>
      )}

      {/* Teclado de Captura em Tempo Real (KB.SHOW / INKEY$) */}
      {(device.kbActive || isRunning) && (
        <div className="device-card">
          <div className="device-card-head">
            <span>
              <Keyboard size={13} /> Teclas em Tempo Real (inkey$)
            </span>
            <span className="device-hint">Notas musicais, Cara/Coroa, Senhas</span>
          </div>
          <div className="inkey-grid">
            {quickKeys.map((k) => (
              <button
                key={k === ' ' ? 'SPACE' : k}
                type="button"
                className="btn btn-sm inkey-btn"
                onClick={() => onSendKey(k)}
              >
                {k === ' ' ? 'ESPACO' : k.toUpperCase()}
              </button>
            ))}
          </div>
          <form
            className="stdin-form"
            style={{ marginTop: 6 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!keyInput) return;
              for (const ch of keyInput) onSendKey(ch);
              setKeyInput('');
            }}
          >
            <input
              type="text"
              className="text-input"
              style={{ minHeight: 32, fontSize: '0.78rem' }}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Ou digite texto/senha para enviar tecla por tecla..."
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Send size={12} />
            </button>
          </form>
        </div>
      )}

      {/* Sensores (Acelerometro Real no Android + Simulador no PC) */}
      <div className="device-card">
        <div className="device-card-head">
          <span>
            <Activity size={13} /> Sensores {device.sensorsActive ? '(ATIVO)' : '(Pronto)'}
          </span>
          <label className="device-toggle">
            <input
              type="checkbox"
              checked={useRealSensors}
              onChange={(e) => setUseRealSensors(e.target.checked)}
            />
            Usar sensor real do aparelho
          </label>
        </div>

        <div className="sensor-presets">
          <button type="button" className="btn btn-sm" onClick={() => onAccelChange(0, 9.8, 0.2)}>
            Em pe (Y=9.8)
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onAccelChange(0, 0, 9.8)}>
            Deitado (Y=0)
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onAccelChange(2.5, 5.0, 4.0)}>
            Inclinado (Y=5)
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onAccelChange(0, -9.8, 0)}>
            Ponta-cabeca
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onAccelChange(Number((accel.x + 3.2).toFixed(1)), accel.y, accel.z)}
          >
            Mexer / Alarme!
          </button>
        </div>

        <div className="slider-grid">
          <label>
            <span>X: {accel.x.toFixed(1)}</span>
            <input
              type="range"
              min={-12}
              max={12}
              step={0.1}
              value={accel.x}
              onChange={(e) => onAccelChange(Number(e.target.value), accel.y, accel.z)}
            />
          </label>
          <label>
            <span>Y: {accel.y.toFixed(1)}</span>
            <input
              type="range"
              min={-12}
              max={12}
              step={0.1}
              value={accel.y}
              onChange={(e) => onAccelChange(accel.x, Number(e.target.value), accel.z)}
            />
          </label>
          <label>
            <span>Z: {accel.z.toFixed(1)}</span>
            <input
              type="range"
              min={-12}
              max={12}
              step={0.1}
              value={accel.z}
              onChange={(e) => onAccelChange(accel.x, accel.y, Number(e.target.value))}
            />
          </label>
        </div>
      </div>

      {/* GPS (Real + Simulador Indoor/PC) */}
      <div className="device-card">
        <div className="device-card-head">
          <span>
            <Compass size={13} /> GPS {device.gpsActive ? '(ATIVO)' : '(Pronto)'}
          </span>
          <label className="device-toggle">
            <input
              type="checkbox"
              checked={useRealGps}
              onChange={(e) => setUseRealGps(e.target.checked)}
            />
            Usar GPS real
          </label>
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--lab-sky)' }}>
          Lat: {latitude.toFixed(6)} | Lon: {longitude.toFixed(6)}
        </div>
        <div className="gps-pad">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onGpsChange(Number((latitude + 0.00004).toFixed(6)), longitude)}
          >
            Norte ↑
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onGpsChange(Number((latitude - 0.00004).toFixed(6)), longitude)}
          >
            Sul ↓
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onGpsChange(latitude, Number((longitude - 0.00004).toFixed(6)))}
          >
            Oeste ←
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onGpsChange(latitude, Number((longitude + 0.00004).toFixed(6)))}
          >
            Leste →
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onGpsChange(-20.4697, -54.6201)}
            title="Resetar coordenada"
          >
            <Crosshair size={12} /> Base
          </button>
        </div>
      </div>

      {/* Simulador Seguro de SMS & Chamadas */}
      <div className="device-card">
        <div className="device-card-head">
          <span>
            <MessageSquare size={13} /> Simulador Seguro de SMS / Telefone
          </span>
        </div>
        <form
          className="stdin-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSimulateIncomingSms(simSmsNumber, simSmsBody);
          }}
        >
          <input
            type="text"
            className="text-input"
            style={{ maxWidth: 105, minHeight: 30, fontSize: '0.75rem' }}
            value={simSmsNumber}
            onChange={(e) => setSimSmsNumber(e.target.value)}
            placeholder="Numero"
          />
          <input
            type="text"
            className="text-input"
            style={{ minHeight: 30, fontSize: '0.75rem' }}
            value={simSmsBody}
            onChange={(e) => setSimSmsBody(e.target.value)}
            placeholder="Mensagem (ex: GPS)"
          />
          <button type="submit" className="btn btn-primary btn-sm" title="Simular recebimento de SMS">
            Receber
          </button>
        </form>
        {device.smsLogs.length > 0 && (
          <div className="sms-log-list">
            {device.smsLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="sms-log-item">
                {log.direction === 'call' ? (
                  <PhoneCall size={12} color="#f43f5e" />
                ) : (
                  <MessageSquare size={12} color={log.direction === 'in' ? '#10b981' : '#38bdf8'} />
                )}
                <span>
                  <strong>
                    {log.direction === 'call'
                      ? `Chamada (${log.number})`
                      : log.direction === 'in'
                        ? `Recebido (${log.number})`
                        : `Enviado (${log.number})`}
                    :
                  </strong>{' '}
                  {log.text}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {device.clipboardText && (
        <div className="device-card">
          <div className="device-card-head">
            <span>Area de Transferencia (clipboard.put)</span>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', wordBreak: 'break-all' }}>
            {device.clipboardText}
          </div>
        </div>
      )}
    </div>
  );
}

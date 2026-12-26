import { useEffect, useRef, useState } from 'react';
import {
  Terminal,
  History,
  Trash2,
  Send,
  Square,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Smartphone,
} from 'lucide-react';
import { LANGUAGES } from '../data/languages';
import type { ConsoleLine, ExecutionHistoryEntry } from '../types/lab';
import { DevicePanel, type DeviceUiState } from './DevicePanel';

interface ConsolePanelProps {
  lines: ConsoleLine[];
  isRunning: boolean;
  waitingForStdin: boolean;
  stdinPrompt: string;
  prequeuedStdin: string;
  lastDurationMs: number | null;
  history: ExecutionHistoryEntry[];
  device: DeviceUiState;
  activeTabOverride?: 'terminal' | 'device' | 'history' | null;
  onClearTabOverride?: () => void;
  onPrequeuedStdinChange: (value: string) => void;
  onSubmitStdin: (value: string) => void;
  onTouchChange: (touched: boolean, x: number, y: number) => void;
  onAccelChange: (x: number, y: number, z: number) => void;
  onGpsChange: (lat: number, lon: number) => void;
  onSendKey: (key: string) => void;
  onSimulateIncomingSms: (number: string, body: string) => void;
  onClear: () => void;
  onStop: () => void;
}

export function ConsolePanel({
  lines,
  isRunning,
  waitingForStdin,
  stdinPrompt,
  prequeuedStdin,
  lastDurationMs,
  history,
  device,
  activeTabOverride,
  onClearTabOverride,
  onPrequeuedStdinChange,
  onSubmitStdin,
  onTouchChange,
  onAccelChange,
  onGpsChange,
  onSendKey,
  onSimulateIncomingSms,
  onClear,
  onStop,
}: ConsolePanelProps) {
  const [tab, setTab] = useState<'terminal' | 'device' | 'history'>('terminal');
  const [stdinValue, setStdinValue] = useState('');
  const [showPrequeue, setShowPrequeue] = useState(false);
  const outputEndRef = useRef<HTMLDivElement | null>(null);
  const stdinInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (activeTabOverride) {
      setTab(activeTabOverride);
      onClearTabOverride?.();
    }
  }, [activeTabOverride, onClearTabOverride]);

  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  useEffect(() => {
    if (waitingForStdin) {
      setTab('terminal');
      setTimeout(() => stdinInputRef.current?.focus(), 40);
    }
  }, [waitingForStdin]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitStdin(stdinValue);
    setStdinValue('');
  };

  const deviceHot =
    device.grActive ||
    device.sensorsActive ||
    device.gpsActive ||
    device.kbActive ||
    device.smsActive ||
    Boolean(device.ttsSpeaking);

  return (
    <aside className="console-pane" aria-label="Console de Execucao">
      <div className="console-head">
        <div className="console-tabs">
          <button
            type="button"
            className={`console-tab ${tab === 'terminal' ? 'active' : ''}`}
            onClick={() => setTab('terminal')}
          >
            <Terminal size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Console
          </button>
          <button
            type="button"
            className={`console-tab ${tab === 'device' ? 'active' : ''}`}
            onClick={() => setTab('device')}
          >
            <Smartphone size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Dispositivo{deviceHot ? ' •' : ''}
          </button>
          <button
            type="button"
            className={`console-tab ${tab === 'history' ? 'active' : ''}`}
            onClick={() => setTab('history')}
          >
            <History size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            ({history.length})
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {lastDurationMs !== null && (
            <span className="pill-tag" style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
              <Clock size={11} /> {lastDurationMs} ms
            </span>
          )}
          {isRunning && (
            <button type="button" className="btn btn-danger btn-sm" onClick={onStop} title="Interromper execucao">
              <Square size={12} /> Parar
            </button>
          )}
          <button type="button" className="micro-btn" onClick={onClear} title="Limpar console">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {tab === 'terminal' ? (
        <>
          <div className="console-output" role="log" aria-live="polite">
            {lines.length === 0 ? (
              <div className="console-line system">
                [THEODORO CODE LAB] Pronto para executar. Clique em &quot;Executar&quot; (ou Ctrl+Enter).
              </div>
            ) : (
              lines.map((line) => (
                <div key={line.id} className={`console-line ${line.kind}`}>
                  {line.kind === 'stdin' ? `> ${line.text}` : line.text}
                </div>
              ))
            )}
            <div ref={outputEndRef} />
          </div>

          <div className="console-stdin-bar">
            {waitingForStdin && (
              <div className="stdin-prompt-banner">
                Aguardando entrada (stdin): {stdinPrompt || 'Digite o valor e pressione Enter'}
              </div>
            )}

            <form className="stdin-form" onSubmit={handleSubmit}>
              <input
                ref={stdinInputRef}
                type="text"
                className="text-input"
                value={stdinValue}
                onChange={(e) => setStdinValue(e.target.value)}
                placeholder={
                  waitingForStdin
                    ? 'Digite sua resposta e pressione Enter...'
                    : 'Enviar entrada interativa (stdin)...'
                }
                disabled={!waitingForStdin && !isRunning}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={!waitingForStdin && !isRunning}
                title="Enviar entrada"
              >
                <Send size={13} /> Enviar
              </button>
            </form>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ minHeight: 26, fontSize: '0.72rem', padding: '2px 8px' }}
                onClick={() => setShowPrequeue((v) => !v)}
              >
                {showPrequeue ? 'Ocultar buffer de entrada (stdin)' : 'Entradas pre-definidas (stdin em lote)'}
              </button>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                {prequeuedStdin.trim() ? `${prequeuedStdin.split('\n').length} linha(s) na fila` : 'Interativo'}
              </span>
            </div>

            {showPrequeue && (
              <textarea
                rows={3}
                className="text-input"
                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', resize: 'vertical' }}
                value={prequeuedStdin}
                onChange={(e) => onPrequeuedStdinChange(e.target.value)}
                placeholder={'Uma entrada por linha (ex:\nTheodoro\n10)'}
              />
            )}
          </div>
        </>
      ) : tab === 'device' ? (
        <DevicePanel
          device={device}
          isRunning={isRunning}
          onTouchChange={onTouchChange}
          onAccelChange={onAccelChange}
          onGpsChange={onGpsChange}
          onSendKey={onSendKey}
          onSimulateIncomingSms={onSimulateIncomingSms}
        />
      ) : (
        <div className="history-list">
          {history.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: 12 }}>
              Nenhuma execucao registrada ainda.
            </div>
          ) : (
            history.map((item) => {
              const lang = LANGUAGES[item.language];
              return (
                <div key={item.id} className="history-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {item.status === 'ok' ? (
                        <CheckCircle2 size={13} color="#10b981" />
                      ) : (
                        <AlertTriangle size={13} color="#f43f5e" />
                      )}
                      {item.fileName}
                    </span>
                    <span className="lang-badge" style={{ color: lang.accent, background: lang.accentSoft }}>
                      {lang.shortName}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                    {item.engineLabel} • {item.durationMs} ms • {new Date(item.timestamp).toLocaleTimeString('pt-BR')}
                  </div>
                  {item.outputPreview && (
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.74rem',
                        color: 'var(--text-secondary)',
                        whiteSpace: 'pre-wrap',
                        maxHeight: 54,
                        overflow: 'hidden',
                      }}
                    >
                      {item.outputPreview}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </aside>
  );
}

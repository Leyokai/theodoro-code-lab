import {
  LayoutDashboard,
  Code2,
  GraduationCap,
  Sun,
  Moon,
  Download,
  Wifi,
  WifiOff,
  Cpu,
} from 'lucide-react';
import type { AppView, BridgeCapabilities, ThemeMode } from '../types/lab';

interface TopBarProps {
  activeView: AppView;
  theme: ThemeMode;
  isOnline: boolean;
  isRunning: boolean;
  canInstallPwa: boolean;
  bridge: BridgeCapabilities;
  onChangeView: (view: AppView) => void;
  onToggleTheme: () => void;
  onInstallPwa: () => void;
}

export function TopBar({
  activeView,
  theme,
  isOnline,
  isRunning,
  canInstallPwa,
  bridge,
  onChangeView,
  onToggleTheme,
  onInstallPwa,
}: TopBarProps) {
  return (
    <>
      <header className="topbar">
        <div
          className="brand-group"
          role="button"
          tabIndex={0}
          onClick={() => onChangeView('dashboard')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onChangeView('dashboard');
          }}
          title="Voltar ao Dashboard"
        >
          <img className="brand-logo" src="./icons/icon.svg" alt="Theodoro Code Lab" />
          <div className="brand-text">
            <span className="brand-name">THEODORO CODE LAB</span>
            <span className="brand-sub">Multi-Language Offline Lab</span>
          </div>
        </div>

        <nav className="nav-pills" aria-label="Navegacao principal">
          <button
            type="button"
            className={`nav-pill ${activeView === 'dashboard' ? 'active' : ''}`}
            onClick={() => onChangeView('dashboard')}
          >
            <LayoutDashboard size={15} /> Dashboard
          </button>
          <button
            type="button"
            className={`nav-pill ${activeView === 'ide' ? 'active' : ''}`}
            onClick={() => onChangeView('ide')}
          >
            <Code2 size={15} /> IDE
          </button>
          <button
            type="button"
            className={`nav-pill ${activeView === 'learn' ? 'active' : ''}`}
            onClick={() => onChangeView('learn')}
          >
            <GraduationCap size={15} /> Aprender
          </button>
        </nav>

        <div className="topbar-right">
          <div className="status-chip hide-mobile" title={isOnline ? 'Conexao ativa (engines locais offline)' : 'Modo 100% offline ativo'}>
            <span className={`status-dot ${isRunning ? 'running' : isOnline ? '' : 'offline'}`} />
            {isRunning ? (
              'Executando...'
            ) : isOnline ? (
              <>
                <Wifi size={12} /> Local Offline-First
              </>
            ) : (
              <>
                <WifiOff size={12} /> Offline Ativo
              </>
            )}
          </div>

          {bridge.available && (
            <div className="status-chip hide-mobile" title="Ponte Local Nativa conectada em 127.0.0.1">
              <Cpu size={12} color="#fbbf24" /> Ponte Nativa
            </div>
          )}

          {canInstallPwa && (
            <button type="button" className="icon-btn" onClick={onInstallPwa} title="Instalar PWA no dispositivo">
              <Download size={15} />
              <span className="hide-mobile">Instalar</span>
            </button>
          )}

          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun size={16} color="#fbbf24" /> : <Moon size={16} color="#93c5fd" />}
          </button>
        </div>
      </header>

      <nav className="mobile-bottom-nav" aria-label="Navegacao mobile">
        <button
          type="button"
          className={`mobile-bottom-btn ${activeView === 'dashboard' ? 'active' : ''}`}
          onClick={() => onChangeView('dashboard')}
        >
          <LayoutDashboard size={18} />
          <span>Inicio</span>
        </button>
        <button
          type="button"
          className={`mobile-bottom-btn ${activeView === 'ide' ? 'active' : ''}`}
          onClick={() => onChangeView('ide')}
        >
          <Code2 size={18} />
          <span>IDE</span>
        </button>
        <button
          type="button"
          className={`mobile-bottom-btn ${activeView === 'learn' ? 'active' : ''}`}
          onClick={() => onChangeView('learn')}
        >
          <GraduationCap size={18} />
          <span>Aprender</span>
        </button>
      </nav>
    </>
  );
}

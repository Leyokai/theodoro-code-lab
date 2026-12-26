import { useRef, useState } from 'react';
import {
  Play,
  Square,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Undo2,
  Redo2,
  X,
  Files,
  Code2,
  Terminal,
  ShieldCheck,
  Cpu,
} from 'lucide-react';
import { LANGUAGES } from '../data/languages';
import type {
  BasicDialect,
  BridgeCapabilities,
  ConsoleLine,
  Diagnostic,
  ExecutionHistoryEntry,
  Project,
  ProjectFile,
  RuntimeMode,
  ThemeMode,
} from '../types/lab';
import { CodeEditor, type CodeEditorHandle } from './CodeEditor';
import { ConsolePanel } from './ConsolePanel';
import type { DeviceUiState } from './DevicePanel';
import { MobileAuxKeyboard } from './MobileAuxKeyboard';
import { ProjectSidebar } from './ProjectSidebar';

interface IdeWorkspaceProps {
  theme: ThemeMode;
  projects: Project[];
  activeProject: Project;
  openFiles: ProjectFile[];
  activeFile: ProjectFile;
  diagnostics: Diagnostic[];
  consoleLines: ConsoleLine[];
  isRunning: boolean;
  waitingForStdin: boolean;
  stdinPrompt: string;
  prequeuedStdin: string;
  lastDurationMs: number | null;
  executionHistory: ExecutionHistoryEntry[];
  runtimeMode: RuntimeMode;
  basicDialect: BasicDialect;
  bridge: BridgeCapabilities;
  lastSavedAt: number | null;
  device: DeviceUiState;
  consoleTabOverride: 'terminal' | 'device' | 'history' | null;
  onClearConsoleTabOverride: () => void;
  onRuntimeModeChange: (mode: RuntimeMode) => void;
  onBasicDialectChange: (dialect: BasicDialect) => void;
  onSelectProject: (projectId: string) => void;
  onNewProjectModal: () => void;
  onRenameProject: (projectId: string, name: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onSelectFile: (fileId: string) => void;
  onCloseTab: (fileId: string) => void;
  onCreateFile: (name: string, folder: string) => void;
  onCreateFolder: (folderName: string) => void;
  onRenameFile: (fileId: string, newName: string) => void;
  onDeleteFile: (fileId: string) => void;
  onExportFile: (file: ProjectFile) => void;
  onExportProject: (project: Project) => void;
  onImportFiles: (fileName: string, content: string) => void;
  onChangeCode: (nextCode: string) => void;
  onPrequeuedStdinChange: (value: string) => void;
  onSubmitStdin: (value: string) => void;
  onTouchChange: (touched: boolean, x: number, y: number) => void;
  onAccelChange: (x: number, y: number, z: number) => void;
  onGpsChange: (lat: number, lon: number) => void;
  onSendKey: (key: string) => void;
  onSimulateIncomingSms: (number: string, body: string) => void;
  onRun: () => void;
  onStop: () => void;
  onClearConsole: () => void;
}

export function IdeWorkspace({
  theme,
  projects,
  activeProject,
  openFiles,
  activeFile,
  diagnostics,
  consoleLines,
  isRunning,
  waitingForStdin,
  stdinPrompt,
  prequeuedStdin,
  lastDurationMs,
  executionHistory,
  runtimeMode,
  basicDialect,
  bridge,
  lastSavedAt,
  device,
  consoleTabOverride,
  onClearConsoleTabOverride,
  onRuntimeModeChange,
  onBasicDialectChange,
  onSelectProject,
  onNewProjectModal,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onSelectFile,
  onCloseTab,
  onCreateFile,
  onCreateFolder,
  onRenameFile,
  onDeleteFile,
  onExportFile,
  onExportProject,
  onImportFiles,
  onChangeCode,
  onPrequeuedStdinChange,
  onSubmitStdin,
  onTouchChange,
  onAccelChange,
  onGpsChange,
  onSendKey,
  onSimulateIncomingSms,
  onRun,
  onStop,
  onClearConsole,
}: IdeWorkspaceProps) {
  const editorRef = useRef<CodeEditorHandle | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobilePane, setMobilePane] = useState<'files' | 'editor' | 'console'>('editor');
  const [cursor, setCursor] = useState({ line: 1, col: 1 });

  const langSpec = LANGUAGES[activeFile.language];
  const nativeSupported = Boolean(bridge.available && bridge.runtimes[activeFile.language]?.available);

  const handleRunClick = () => {
    onRun();
    if (window.innerWidth <= 820) {
      setMobilePane('console');
    }
  };

  return (
    <div className="ide-shell">
      {/* Toolbar IDE */}
      <div className="ide-toolbar">
        <div className="ide-toolbar-left">
          <button
            type="button"
            className="btn btn-sm hide-mobile"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Recolher painel de arquivos' : 'Mostrar painel de arquivos'}
          >
            {sidebarOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
          </button>

          <span
            className="lang-badge"
            style={{ color: langSpec.accent, background: langSpec.accentSoft }}
          >
            {langSpec.name}
          </span>

          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            {activeFile.folder ? `${activeFile.folder}/` : ''}
            {activeFile.name}
          </span>

          <button
            type="button"
            className="micro-btn"
            onClick={() => editorRef.current?.triggerUndo()}
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            className="micro-btn"
            onClick={() => editorRef.current?.triggerRedo()}
            title="Refazer (Ctrl+Y)"
          >
            <Redo2 size={14} />
          </button>
          <button
            type="button"
            className="micro-btn"
            onClick={() => editorRef.current?.openSearch()}
            title="Buscar e substituir (Ctrl+F)"
          >
            <Search size={14} />
          </button>
        </div>

        <div className="ide-toolbar-right">
          {activeFile.language === 'basic' && (
            <select
              className="select-control"
              style={{ minHeight: 32, fontSize: '0.76rem' }}
              value={basicDialect}
              onChange={(e) => onBasicDialectChange(e.target.value as BasicDialect)}
              title="Dialeto BASIC (PC + Android RFO)"
              aria-label="Dialeto BASIC"
            >
              <option value="hybrid">BASIC: Hibrido (PC + Android)</option>
              <option value="rfo-android">BASIC!: RFO Android (Livro)</option>
              <option value="classic-pc">BASIC: Classico (PC)</option>
            </select>
          )}

          {nativeSupported && (
            <select
              className="select-control"
              style={{ minHeight: 32, fontSize: '0.76rem' }}
              value={runtimeMode}
              onChange={(e) => onRuntimeModeChange(e.target.value as RuntimeMode)}
              title="Selecionar engine de execucao"
            >
              <option value="offline-browser">Engine Offline ({langSpec.offlineEngineName})</option>
              <option value="local-native-bridge">
                Ponte Local Nativa ({langSpec.nativeEngineName})
              </option>
            </select>
          )}

          {isRunning ? (
            <button type="button" className="btn btn-danger btn-sm" onClick={onStop}>
              <Square size={14} /> Parar
            </button>
          ) : (
            <button type="button" className="btn btn-run btn-sm" onClick={handleRunClick}>
              <Play size={14} /> Executar
            </button>
          )}
        </div>
      </div>

      {/* Abas Mobile dedicadas (Arquivos / Editor / Console) */}
      <div className="mobile-ide-tabs" role="tablist" aria-label="Paineis mobile da IDE">
        <button
          type="button"
          className={`mobile-ide-tab ${mobilePane === 'files' ? 'active' : ''}`}
          onClick={() => setMobilePane('files')}
        >
          <Files size={14} /> Arquivos
        </button>
        <button
          type="button"
          className={`mobile-ide-tab ${mobilePane === 'editor' ? 'active' : ''}`}
          onClick={() => setMobilePane('editor')}
        >
          <Code2 size={14} /> Editor
        </button>
        <button
          type="button"
          className={`mobile-ide-tab ${mobilePane === 'console' ? 'active' : ''}`}
          onClick={() => setMobilePane('console')}
        >
          <Terminal size={14} /> Console {waitingForStdin ? '(!)' : ''}
        </button>
      </div>

      {/* Grade Principal da IDE */}
      <div
        className={`ide-grid ${sidebarOpen ? '' : 'sidebar-collapsed'}`}
        data-mobile-pane={mobilePane}
      >
        <ProjectSidebar
          projects={projects}
          activeProject={activeProject}
          activeFileId={activeFile.id}
          onSelectProject={onSelectProject}
          onNewProjectModal={onNewProjectModal}
          onRenameProject={onRenameProject}
          onDuplicateProject={onDuplicateProject}
          onDeleteProject={onDeleteProject}
          onSelectFile={(id) => {
            onSelectFile(id);
            if (window.innerWidth <= 820) setMobilePane('editor');
          }}
          onCreateFile={onCreateFile}
          onCreateFolder={onCreateFolder}
          onRenameFile={onRenameFile}
          onDeleteFile={onDeleteFile}
          onExportFile={onExportFile}
          onExportProject={onExportProject}
          onImportFiles={onImportFiles}
        />

        <section className="editor-pane" aria-label="Area do Editor">
          {/* Multiplas Abas */}
          <div className="tabs-bar" role="tablist">
            {openFiles.map((file) => {
              const spec = LANGUAGES[file.language];
              const isActive = file.id === activeFile.id;
              return (
                <div
                  key={file.id}
                  role="tab"
                  aria-selected={isActive}
                  className={`editor-tab ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectFile(file.id)}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: spec.accent,
                      display: 'inline-block',
                    }}
                  />
                  <span>{file.name}</span>
                  {openFiles.length > 1 && (
                    <button
                      type="button"
                      className="micro-btn"
                      style={{ width: 18, height: 18 }}
                      title="Fechar aba"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseTab(file.id);
                      }}
                    >
                      <X size={11} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <CodeEditor
            ref={editorRef}
            value={activeFile.content}
            language={activeFile.language}
            theme={theme}
            diagnostics={diagnostics}
            onChange={onChangeCode}
            onCursorChange={(line, col) => setCursor({ line, col })}
            onRunShortcut={handleRunClick}
          />

          <MobileAuxKeyboard
            language={activeFile.language}
            onInsert={(snippet) => editorRef.current?.insertSnippet(snippet)}
            onUndo={() => editorRef.current?.triggerUndo()}
            onRedo={() => editorRef.current?.triggerRedo()}
            onSearch={() => editorRef.current?.openSearch()}
          />

          <div className="editor-statusbar">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Cpu size={12} color="var(--lab-sky)" />
              {runtimeMode === 'local-native-bridge' && nativeSupported
                ? langSpec.nativeEngineName
                : langSpec.offlineEngineName}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
              <span>
                Ln {cursor.line}, Col {cursor.col}
              </span>
              {diagnostics.length > 0 && (
                <span style={{ color: '#fb7185', fontWeight: 700 }}>
                  {diagnostics.length} diagnostico(s)
                </span>
              )}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#10b981' }}>
                <ShieldCheck size={12} />
                {lastSavedAt
                  ? `Salvo ${new Date(lastSavedAt).toLocaleTimeString('pt-BR')}`
                  : 'Auto-save ativo'}
              </span>
            </span>
          </div>
        </section>

        <ConsolePanel
          lines={consoleLines}
          isRunning={isRunning}
          waitingForStdin={waitingForStdin}
          stdinPrompt={stdinPrompt}
          prequeuedStdin={prequeuedStdin}
          lastDurationMs={lastDurationMs}
          history={executionHistory}
          device={device}
          activeTabOverride={consoleTabOverride}
          onClearTabOverride={onClearConsoleTabOverride}
          onPrequeuedStdinChange={onPrequeuedStdinChange}
          onSubmitStdin={onSubmitStdin}
          onTouchChange={onTouchChange}
          onAccelChange={onAccelChange}
          onGpsChange={onGpsChange}
          onSendKey={onSendKey}
          onSimulateIncomingSms={onSimulateIncomingSms}
          onClear={onClearConsole}
          onStop={onStop}
        />
      </div>
    </div>
  );
}

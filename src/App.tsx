import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dashboard } from './components/Dashboard';
import type { DeviceUiState } from './components/DevicePanel';
import { IdeWorkspace } from './components/IdeWorkspace';
import { LearningLab } from './components/LearningLab';
import { TopBar } from './components/TopBar';
import { LEARNING_LESSONS } from './data/curriculum';
import { LANGUAGE_LIST, LANGUAGES } from './data/languages';
import {
  copyToClipboard,
  initSpeechSynthesis,
  playTone,
  speakText,
  stopSpeechSynthesis,
  vibrateDevice,
} from './engines/deviceBridge';
import { probeLocalBridge } from './engines/localBridge';
import { ExecutionOrchestrator, type ActiveRunController } from './engines/orchestrator';
import { createDefaultDeviceLiveState, type DeviceAction } from './engines/types';
import {
  createFileInProject,
  createFolderInProject,
  createId,
  createProject,
  deleteFileInProject,
  deleteProject,
  duplicateProject,
  exportProjectBundle,
  importProjectFromText,
  loadWorkspaceState,
  renameFileInProject,
  renameProject,
  saveWorkspaceState,
  updateFileContent,
  type WorkspaceState,
} from './store/workspaceStore';
import type {
  AppView,
  BasicDialect,
  BridgeCapabilities,
  ConsoleLine,
  Diagnostic,
  LanguageId,
  Project,
  ProjectFile,
  RuntimeMode,
} from './types/lab';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ActiveDialogState {
  title: string;
  message: string;
  buttons: string[];
  resolve: (choiceIndex1Based: number) => void;
}

function createInitialDeviceUi(): DeviceUiState {
  return {
    grActive: false,
    scene: null,
    sensorsActive: false,
    gpsActive: false,
    kbActive: false,
    smsActive: false,
    ttsSpeaking: null,
    lastTone: null,
    vibrating: false,
    clipboardText: null,
    smsLogs: [],
    live: createDefaultDeviceLiveState(),
  };
}

function triggerDownload(fileName: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function App() {
  const initialLoad = useMemo(() => loadWorkspaceState(), []);
  const [workspace, setWorkspace] = useState<WorkspaceState>(initialLoad.state);
  const [view, setView] = useState<AppView>('dashboard');
  const [runtimeMode, setRuntimeMode] = useState<RuntimeMode>('offline-browser');
  const [basicDialect, setBasicDialect] = useState<BasicDialect>('hybrid');
  const [bridge, setBridge] = useState<BridgeCapabilities>({
    available: false,
    url: 'http://127.0.0.1:47821',
    runtimes: {},
  });
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);

  // Execution & Console state
  const orchestratorRef = useRef<ExecutionOrchestrator | null>(null);
  const activeRunRef = useRef<ActiveRunController | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [waitingForStdin, setWaitingForStdin] = useState(false);
  const [stdinPrompt, setStdinPrompt] = useState('');
  const [prequeuedStdin, setPrequeuedStdin] = useState('');
  const [lastDurationMs, setLastDurationMs] = useState<number | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [consoleTabOverride, setConsoleTabOverride] = useState<'terminal' | 'device' | 'history' | null>(null);
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>(() =>
    initialLoad.recoveredFromCorruption
      ? [
          {
            id: createId('con'),
            kind: 'system',
            text: '[RECUPERACAO] Estado salvo corrompido foi restaurado com seguranca para os projetos padrao.',
            timestamp: Date.now(),
          },
        ]
      : []
  );

  // Device Bridge UI state (RFO BASIC! Android + PC virtual hardware)
  const [device, setDevice] = useState<DeviceUiState>(createInitialDeviceUi);
  const [popupToast, setPopupToast] = useState<string | null>(null);
  const [activeDialog, setActiveDialog] = useState<ActiveDialogState | null>(null);
  const popupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // New Project Modal
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjLang, setNewProjLang] = useState<LanguageId>('python');
  const [newProjDesc, setNewProjDesc] = useState('');

  // Sync theme to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', workspace.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', workspace.theme === 'dark' ? '#070B14' : '#10203E');
    }
  }, [workspace.theme]);

  // Auto-save workspace
  useEffect(() => {
    const timer = setTimeout(() => {
      if (saveWorkspaceState(workspace)) {
        setLastSavedAt(Date.now());
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [workspace]);

  // Lifecycle: orchestrator, online/offline, PWA install, local bridge probe
  useEffect(() => {
    orchestratorRef.current = new ExecutionOrchestrator();
    probeLocalBridge().then(setBridge);

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      stopSpeechSynthesis();
      orchestratorRef.current?.dispose();
    };
  }, []);

  // Capture physical keyboard keys when a running program uses KB.SHOW / INKEY$
  useEffect(() => {
    if (!isRunning || !device.kbActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.closest('.cm-editor'))
      ) {
        return;
      }
      if (e.key.length === 1) {
        e.preventDefault();
        activeRunRef.current?.syncDeviceState({ pushKey: e.key });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRunning, device.kbActive]);

  const activeProject: Project =
    workspace.projects.find((p) => p.id === workspace.activeProjectId) ?? workspace.projects[0];
  const activeFile: ProjectFile =
    activeProject.files.find((f) => f.id === workspace.activeFileId) ?? activeProject.files[0];
  const openFiles: ProjectFile[] = workspace.openFileIds
    .map((id) => activeProject.files.find((f) => f.id === id))
    .filter((f): f is ProjectFile => Boolean(f));
  const effectiveOpenFiles = openFiles.length > 0 ? openFiles : [activeFile];

  const appendConsole = useCallback((kind: ConsoleLine['kind'], text: string) => {
    if (!text) return;
    setConsoleLines((prev) => {
      const next = [...prev, { id: createId('con'), kind, text, timestamp: Date.now() }];
      return next.length > 1200 ? next.slice(-1000) : next;
    });
  }, []);

  const showPopup = useCallback((message: string) => {
    setPopupToast(message);
    if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
    popupTimerRef.current = setTimeout(() => setPopupToast(null), 3600);
  }, []);

  const handleDeviceAction = useCallback(
    async (action: DeviceAction): Promise<unknown> => {
      switch (action.kind) {
        case 'TTS_INIT':
          initSpeechSynthesis();
          return undefined;
        case 'TTS_SPEAK':
          setDevice((prev) => ({ ...prev, ttsSpeaking: action.text }));
          await speakText(action.text, action.wait);
          setDevice((prev) => ({ ...prev, ttsSpeaking: null }));
          return undefined;
        case 'TTS_STOP':
          stopSpeechSynthesis();
          setDevice((prev) => ({ ...prev, ttsSpeaking: null }));
          return undefined;
        case 'TONE':
          setDevice((prev) => ({ ...prev, lastTone: { freq: action.freq, dur: action.durationMs } }));
          await playTone(action.freq, action.durationMs);
          return undefined;
        case 'VIBRATE':
          vibrateDevice(action.durationMs);
          setDevice((prev) => ({ ...prev, vibrating: true }));
          setTimeout(() => setDevice((prev) => ({ ...prev, vibrating: false })), Math.min(1500, action.durationMs));
          return undefined;
        case 'POPUP':
          showPopup(action.message);
          return undefined;
        case 'CLIPBOARD_PUT':
          await copyToClipboard(action.text);
          setDevice((prev) => ({ ...prev, clipboardText: action.text }));
          return undefined;
        case 'CLS':
          setConsoleLines([]);
          return undefined;
        case 'KB_SHOW':
          setDevice((prev) => ({ ...prev, kbActive: true }));
          setConsoleTabOverride('device');
          return undefined;
        case 'WAKELOCK':
          return undefined;
        case 'DIALOG_MESSAGE':
          return new Promise<number>((resolve) => {
            setActiveDialog({
              title: action.title,
              message: action.message,
              buttons: action.buttons,
              resolve,
            });
          });
        case 'GR_OPEN':
          setDevice((prev) => ({ ...prev, grActive: true }));
          setConsoleTabOverride('device');
          return undefined;
        case 'GR_RENDER':
          setDevice((prev) => ({ ...prev, grActive: true, scene: action.scene }));
          return undefined;
        case 'GR_CLOSE':
          setDevice((prev) => ({ ...prev, grActive: false, scene: null }));
          return undefined;
        case 'SENSORS_OPEN':
          setDevice((prev) => ({ ...prev, sensorsActive: true }));
          setConsoleTabOverride('device');
          return undefined;
        case 'SENSORS_CLOSE':
          setDevice((prev) => ({ ...prev, sensorsActive: false }));
          return undefined;
        case 'GPS_OPEN':
          setDevice((prev) => ({ ...prev, gpsActive: true }));
          setConsoleTabOverride('device');
          return undefined;
        case 'GPS_CLOSE':
          setDevice((prev) => ({ ...prev, gpsActive: false }));
          return undefined;
        case 'SMS_SEND':
          setDevice((prev) => ({
            ...prev,
            smsActive: true,
            smsLogs: [
              {
                id: createId('sms'),
                direction: 'out' as const,
                number: action.number,
                text: action.message,
                timestamp: Date.now(),
              },
              ...prev.smsLogs,
            ].slice(0, 20),
          }));
          setConsoleTabOverride('device');
          return undefined;
        case 'SMS_RCV_INIT':
          setDevice((prev) => ({ ...prev, smsActive: true }));
          setConsoleTabOverride('device');
          return undefined;
        case 'PHONE_CALL':
          showPopup(`Alerta de chamada simulada para ${action.number}`);
          setDevice((prev) => ({
            ...prev,
            smsActive: true,
            smsLogs: [
              {
                id: createId('call'),
                direction: 'call' as const,
                number: action.number,
                text: 'Chamada de alerta disparada (simulada com seguranca)',
                timestamp: Date.now(),
              },
              ...prev.smsLogs,
            ].slice(0, 20),
          }));
          setConsoleTabOverride('device');
          return undefined;
      }
    },
    [showPopup]
  );

  const handleTouchChange = useCallback((touched: boolean, x: number, y: number) => {
    setDevice((prev) => ({ ...prev, live: { ...prev.live, touch: { touched, x, y } } }));
    activeRunRef.current?.syncDeviceState({ touch: { touched, x, y } });
  }, []);

  const handleAccelChange = useCallback((x: number, y: number, z: number) => {
    setDevice((prev) => ({
      ...prev,
      live: { ...prev.live, sensors: { ...prev.live.sensors, accel: { x, y, z } } },
    }));
    activeRunRef.current?.syncDeviceState({ sensors: { accel: { x, y, z } } });
  }, []);

  const handleGpsChange = useCallback((latitude: number, longitude: number) => {
    setDevice((prev) => ({
      ...prev,
      live: { ...prev.live, gps: { ...prev.live.gps, latitude, longitude } },
    }));
    activeRunRef.current?.syncDeviceState({ gps: { latitude, longitude } });
  }, []);

  const handleSendKey = useCallback((key: string) => {
    activeRunRef.current?.syncDeviceState({ pushKey: key });
  }, []);

  const handleSimulateIncomingSms = useCallback((number: string, body: string) => {
    const formatted = `SMS from +55${number} :${body}`;
    setDevice((prev) => ({
      ...prev,
      smsActive: true,
      smsLogs: [
        {
          id: createId('sms'),
          direction: 'in' as const,
          number,
          text: body,
          timestamp: Date.now(),
        },
        ...prev.smsLogs,
      ].slice(0, 20),
    }));
    activeRunRef.current?.syncDeviceState({ pushSms: formatted });
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleRunActiveFile = async () => {
    if (!orchestratorRef.current) return;
    setConsoleLines([]);
    setDiagnostics([]);
    setIsRunning(true);
    setLastDurationMs(null);
    setActiveDialog(null);
    setDevice((prev) => ({
      ...createInitialDeviceUi(),
      live: { ...prev.live, touch: { touched: false, x: 0, y: 0 }, keyQueue: [], smsInbox: [] },
    }));

    const spec = LANGUAGES[activeFile.language];
    const effectiveMode: RuntimeMode =
      runtimeMode === 'local-native-bridge' &&
      bridge.available &&
      bridge.runtimes[activeFile.language]?.available
        ? 'local-native-bridge'
        : 'offline-browser';

    const dialectNote =
      activeFile.language === 'basic'
        ? ` [${basicDialect === 'hybrid' ? 'Hibrido PC+Android' : basicDialect === 'rfo-android' ? 'RFO Android' : 'Classico PC'}]`
        : '';

    appendConsole(
      'system',
      `[RUN] ${activeFile.name} • ${spec.name}${dialectNote} • ${
        effectiveMode === 'local-native-bridge' ? spec.nativeEngineName : spec.offlineEngineName
      }`
    );

    const stdinLines = prequeuedStdin
      ? prequeuedStdin.replace(/\r\n/g, '\n').split('\n')
      : [];

    const controller = orchestratorRef.current.execute(
      {
        language: activeFile.language,
        code: activeFile.content,
        fileName: activeFile.name,
        stdinLines,
        runtimeMode: effectiveMode,
        basicDialect,
      },
      {
        onStdout: (t) => appendConsole('stdout', t),
        onStderr: (t) => appendConsole('stderr', t),
        onSystem: (t) => appendConsole('system', t),
        onCompile: (t) => appendConsole('compile', t),
        onRequestStdin: () => Promise.resolve(''),
      },
      (waiting, prompt) => {
        setWaitingForStdin(waiting);
        setStdinPrompt(prompt);
      },
      handleDeviceAction
    );
    activeRunRef.current = controller;

    // Push current virtual sensor/GPS positions to the fresh worker immediately
    controller.syncDeviceState({
      sensors: device.live.sensors,
      gps: device.live.gps,
      screen: device.live.screen,
    });

    const result = await controller.promise;
    activeRunRef.current = null;
    setIsRunning(false);
    setWaitingForStdin(false);
    setStdinPrompt('');
    setActiveDialog(null);
    setDevice((prev) => ({ ...prev, ttsSpeaking: null, vibrating: false }));
    setLastDurationMs(result.durationMs);
    setDiagnostics(result.diagnostics);

    appendConsole(
      'system',
      `[FIM] status=${result.status.toUpperCase()} | codigo=${result.exitCode} | tempo=${result.durationMs} ms`
    );

    setWorkspace((prev) => ({
      ...prev,
      executionHistory: [
        {
          id: createId('hist'),
          language: activeFile.language,
          fileName: activeFile.name,
          projectName: activeProject.name,
          engineLabel: result.engineLabel,
          status: result.status,
          durationMs: result.durationMs,
          timestamp: Date.now(),
          outputPreview: (result.stdout || result.stderr).slice(0, 140),
        },
        ...prev.executionHistory,
      ].slice(0, 60),
      activities: [
        {
          id: createId('act'),
          kind: 'run' as const,
          title: `Execucao ${result.status === 'ok' ? 'concluida' : 'com alerta'}: ${activeFile.name}`,
          detail: `${result.engineLabel} (${result.durationMs} ms)`,
          language: activeFile.language,
          timestamp: Date.now(),
        },
        ...prev.activities,
      ].slice(0, 40),
    }));
  };

  const handleStopExecution = () => {
    stopSpeechSynthesis();
    setActiveDialog(null);
    activeRunRef.current?.stop();
    orchestratorRef.current?.stop();
    setIsRunning(false);
    setWaitingForStdin(false);
    setDevice((prev) => ({ ...prev, ttsSpeaking: null, vibrating: false }));
  };

  const handleSubmitStdin = (value: string) => {
    appendConsole('stdin', value);
    activeRunRef.current?.submitStdin(value);
  };

  const handleSelectProject = (projectId: string) => {
    const target = workspace.projects.find((p) => p.id === projectId);
    if (!target) return;
    setDiagnostics([]);
    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: target.id,
      openFileIds: [target.files[0].id],
      activeFileId: target.files[0].id,
    }));
  };

  const handleSelectFile = (fileId: string) => {
    setDiagnostics([]);
    setWorkspace((prev) => ({
      ...prev,
      openFileIds: prev.openFileIds.includes(fileId) ? prev.openFileIds : [...prev.openFileIds, fileId],
      activeFileId: fileId,
    }));
  };

  const handleCloseTab = (fileId: string) => {
    setWorkspace((prev) => {
      const nextOpen = prev.openFileIds.filter((id) => id !== fileId);
      if (nextOpen.length === 0) return prev;
      const nextActive = prev.activeFileId === fileId ? nextOpen[nextOpen.length - 1] : prev.activeFileId;
      return { ...prev, openFileIds: nextOpen, activeFileId: nextActive };
    });
  };

  const handleQuickStartLanguage = (language: LanguageId) => {
    const existing = activeProject.files.find((f) => f.language === language);
    if (existing) {
      handleSelectFile(existing.id);
    } else {
      const spec = LANGUAGES[language];
      setWorkspace((prev) =>
        createFileInProject(prev, activeProject.id, spec.defaultFileName, '', language, spec.starterCode)
      );
    }
    setView('ide');
  };

  const handleCreateProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWorkspace((prev) => createProject(prev, newProjName, newProjLang, newProjDesc));
    setNewProjName('');
    setNewProjDesc('');
    setShowNewProjectModal(false);
    setView('ide');
  };

  const handleLoadCodeInIde = (
    language: LanguageId,
    fileName: string,
    code: string,
    sampleStdin?: string
  ) => {
    const existing = activeProject.files.find((f) => f.name === fileName && f.folder === 'aprender');
    if (existing) {
      setWorkspace((prev) => ({
        ...updateFileContent(prev, activeProject.id, existing.id, code),
        openFileIds: prev.openFileIds.includes(existing.id)
          ? prev.openFileIds
          : [...prev.openFileIds, existing.id],
        activeFileId: existing.id,
      }));
    } else {
      setWorkspace((prev) =>
        createFileInProject(prev, activeProject.id, fileName, 'aprender', language, code)
      );
    }
    if (sampleStdin !== undefined) {
      setPrequeuedStdin(sampleStdin);
    }
    setDiagnostics([]);
    setView('ide');
  };

  const handleVerifyLesson = async (
    lessonId: string,
    language: LanguageId,
    code: string,
    sampleStdin: string,
    expectedTokens: string[]
  ): Promise<{ passed: boolean; output: string; durationMs: number }> => {
    const verifier = new ExecutionOrchestrator();
    let combinedOut = '';
    try {
      const run = verifier.execute(
        {
          language,
          code,
          fileName: `${lessonId}${LANGUAGES[language].extension}`,
          stdinLines: sampleStdin ? sampleStdin.split('\n') : [],
          runtimeMode: 'offline-browser',
          basicDialect: 'hybrid',
        },
        {
          onStdout: (t) => {
            combinedOut += t;
          },
          onStderr: (t) => {
            combinedOut += t;
          },
          onRequestStdin: () => Promise.resolve(sampleStdin),
        },
        () => undefined
      );
      const res = await run.promise;
      const finalOut = (combinedOut || res.stdout || res.stderr).trim();
      const passed =
        res.status === 'ok' &&
        expectedTokens.every((token) => finalOut.toLowerCase().includes(token.toLowerCase()));

      if (passed) {
        setWorkspace((prev) => ({
          ...prev,
          completedLessons: prev.completedLessons.includes(lessonId)
            ? prev.completedLessons
            : [...prev.completedLessons, lessonId],
          activities: [
            {
              id: createId('act'),
              kind: 'challenge' as const,
              title: `Desafio validado (${LANGUAGES[language].name})`,
              detail: `${lessonId} concluido em ${res.durationMs} ms`,
              language,
              timestamp: Date.now(),
            },
            ...prev.activities,
          ].slice(0, 40),
        }));
      }
      return { passed, output: finalOut, durationMs: res.durationMs };
    } finally {
      verifier.dispose();
    }
  };

  return (
    <div className="app-root">
      <TopBar
        activeView={view}
        theme={workspace.theme}
        isOnline={isOnline}
        isRunning={isRunning}
        canInstallPwa={Boolean(installPrompt)}
        bridge={bridge}
        onChangeView={setView}
        onToggleTheme={() =>
          setWorkspace((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
        }
        onInstallPwa={handleInstallPwa}
      />

      <main className="app-main">
        {view === 'dashboard' && (
          <Dashboard
            projects={workspace.projects}
            activities={workspace.activities}
            executionHistory={workspace.executionHistory}
            completedLessonsCount={workspace.completedLessons.length}
            totalLessonsCount={LEARNING_LESSONS.length}
            bridge={bridge}
            onOpenProject={(id) => {
              handleSelectProject(id);
              setView('ide');
            }}
            onQuickStartLanguage={handleQuickStartLanguage}
            onOpenNewProjectModal={() => setShowNewProjectModal(true)}
            onOpenLearningLab={() => setView('learn')}
            onOpenIde={() => setView('ide')}
          />
        )}

        {view === 'ide' && (
          <IdeWorkspace
            theme={workspace.theme}
            projects={workspace.projects}
            activeProject={activeProject}
            openFiles={effectiveOpenFiles}
            activeFile={activeFile}
            diagnostics={diagnostics}
            consoleLines={consoleLines}
            isRunning={isRunning}
            waitingForStdin={waitingForStdin}
            stdinPrompt={stdinPrompt}
            prequeuedStdin={prequeuedStdin}
            lastDurationMs={lastDurationMs}
            executionHistory={workspace.executionHistory}
            runtimeMode={runtimeMode}
            basicDialect={basicDialect}
            bridge={bridge}
            lastSavedAt={lastSavedAt}
            device={device}
            consoleTabOverride={consoleTabOverride}
            onClearConsoleTabOverride={() => setConsoleTabOverride(null)}
            onRuntimeModeChange={setRuntimeMode}
            onBasicDialectChange={setBasicDialect}
            onSelectProject={handleSelectProject}
            onNewProjectModal={() => setShowNewProjectModal(true)}
            onRenameProject={(id, name) => setWorkspace((prev) => renameProject(prev, id, name))}
            onDuplicateProject={(id) => setWorkspace((prev) => duplicateProject(prev, id))}
            onDeleteProject={(id) => setWorkspace((prev) => deleteProject(prev, id))}
            onSelectFile={handleSelectFile}
            onCloseTab={handleCloseTab}
            onCreateFile={(name, folder) =>
              setWorkspace((prev) => createFileInProject(prev, activeProject.id, name, folder))
            }
            onCreateFolder={(folder) =>
              setWorkspace((prev) => createFolderInProject(prev, activeProject.id, folder))
            }
            onRenameFile={(id, name) =>
              setWorkspace((prev) => renameFileInProject(prev, activeProject.id, id, name))
            }
            onDeleteFile={(id) =>
              setWorkspace((prev) => deleteFileInProject(prev, activeProject.id, id))
            }
            onExportFile={(file) => triggerDownload(file.name, file.content)}
            onExportProject={(proj) =>
              triggerDownload(
                `${proj.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.tclab.json`,
                exportProjectBundle(proj),
                'application/json'
              )
            }
            onImportFiles={(fileName, content) => {
              setWorkspace((prev) => {
                const { state, message } = importProjectFromText(prev, fileName, content);
                appendConsole('system', `[IMPORTAR] ${message}`);
                return state;
              });
            }}
            onChangeCode={(nextCode) =>
              setWorkspace((prev) => updateFileContent(prev, activeProject.id, activeFile.id, nextCode))
            }
            onPrequeuedStdinChange={setPrequeuedStdin}
            onSubmitStdin={handleSubmitStdin}
            onTouchChange={handleTouchChange}
            onAccelChange={handleAccelChange}
            onGpsChange={handleGpsChange}
            onSendKey={handleSendKey}
            onSimulateIncomingSms={handleSimulateIncomingSms}
            onRun={handleRunActiveFile}
            onStop={handleStopExecution}
            onClearConsole={() => setConsoleLines([])}
          />
        )}

        {view === 'learn' && (
          <LearningLab
            completedLessons={workspace.completedLessons}
            onLoadCodeInIde={handleLoadCodeInIde}
            onRunVerification={handleVerifyLesson}
          />
        )}
      </main>

      {/* Toast para comando RFO BASIC! POPUP */}
      {popupToast && (
        <div className="popup-toast" role="status" aria-live="polite">
          {popupToast}
        </div>
      )}

      {/* Modal para comando RFO BASIC! DIALOG.MESSAGE */}
      {activeDialog && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={activeDialog.title}>
          <div className="modal-card">
            <h2 style={{ fontSize: '1.1rem', fontWeight: 850 }}>{activeDialog.title}</h2>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>{activeDialog.message}</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
              {activeDialog.buttons.map((label, idx) => (
                <button
                  key={`${label}_${idx}`}
                  type="button"
                  className={`btn ${idx === activeDialog.buttons.length - 1 ? 'btn-primary' : ''}`}
                  onClick={() => {
                    const resolver = activeDialog.resolve;
                    setActiveDialog(null);
                    resolver(idx + 1);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showNewProjectModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Criar novo projeto"
          onClick={() => setShowNewProjectModal(false)}
        >
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateProjectSubmit}
          >
            <h2 style={{ fontSize: '1.15rem', fontWeight: 850 }}>Novo Projeto no Laboratorio</h2>
            <div className="field-group">
              <label className="field-label" htmlFor="proj-name">
                Nome do Projeto
              </label>
              <input
                id="proj-name"
                type="text"
                className="text-input"
                required
                placeholder="ex: Jogos Logicos do Theodoro"
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="proj-lang">
                Linguagem Principal
              </label>
              <select
                id="proj-lang"
                className="select-control"
                value={newProjLang}
                onChange={(e) => setNewProjLang(e.target.value as LanguageId)}
              >
                {LANGUAGE_LIST.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.extension}) — {l.offlineEngineName}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="proj-desc">
                Descricao (opcional)
              </label>
              <input
                id="proj-desc"
                type="text"
                className="text-input"
                placeholder="Objetivo do projeto..."
                value={newProjDesc}
                onChange={(e) => setNewProjDesc(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button type="button" className="btn" onClick={() => setShowNewProjectModal(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                Criar e Abrir na IDE
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
export default App;

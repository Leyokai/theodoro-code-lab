export type LanguageId = 'basic' | 'python' | 'javascript' | 'java' | 'c' | 'cpp';
export type BasicDialect = 'hybrid' | 'rfo-android' | 'classic-pc';

export type ExecutionCategory =
  | 'interpreted-local'
  | 'wasm-vm-local'
  | 'vm-local-or-native-compiled'
  | 'interpreted-local-or-native-compiled';

export type RuntimeMode = 'offline-browser' | 'local-native-bridge';

export interface LanguageSpec {
  id: LanguageId;
  name: string;
  shortName: string;
  extension: string;
  defaultFileName: string;
  accent: string;
  accentSoft: string;
  category: ExecutionCategory;
  categoryLabel: string;
  offlineEngineName: string;
  nativeEngineName?: string;
  license: string;
  summary: string;
  starterCode: string;
  auxKeys: string[];
}

export interface ProjectFile {
  id: string;
  name: string;
  folder: string; // '' for root, e.g. 'src' or 'exemplos'
  language: LanguageId;
  content: string;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  primaryLanguage: LanguageId;
  files: ProjectFile[];
  folders: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Diagnostic {
  line: number;
  column: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export interface ConsoleLine {
  id: string;
  kind: 'stdout' | 'stderr' | 'stdin' | 'system' | 'compile';
  text: string;
  timestamp: number;
}

export interface ExecutionHistoryEntry {
  id: string;
  language: LanguageId;
  fileName: string;
  projectName: string;
  engineLabel: string;
  status: 'ok' | 'error' | 'stopped' | 'timeout';
  durationMs: number;
  timestamp: number;
  outputPreview: string;
}

export interface ActivityEntry {
  id: string;
  kind: 'run' | 'project' | 'lesson' | 'challenge';
  title: string;
  detail: string;
  language?: LanguageId;
  timestamp: number;
}

export interface LearningLesson {
  id: string;
  title: string;
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
  category: 'Fundamentos' | 'Lógica' | 'Laços' | 'Funções' | 'Estruturas' | 'Desafios' | 'Jogos & Livro';
  bookTopic?: string;
  summary: string;
  conceptExplanation: string;
  commandGlossary: Array<{ cmd: string; desc: string }>;
  challengePrompt: string;
  hints: string[];
  sampleStdin?: string;
  expectedOutputContains?: string[];
  starterCode: Record<LanguageId, string>;
  solutions: Record<LanguageId, string>;
}

export interface DemoProjectSpec {
  id: string;
  title: string;
  description: string;
  language: LanguageId;
  fileName: string;
  code: string;
}

export interface BridgeCapabilities {
  available: boolean;
  url: string;
  runtimes: Partial<Record<LanguageId, { available: boolean; version: string; command: string }>>;
}

export type AppView = 'dashboard' | 'ide' | 'learn';
export type ThemeMode = 'dark' | 'light';

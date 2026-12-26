import { THEODORO_CAVERNA_CORRIGIDA_BAS } from '../data/curriculum';
import { LANGUAGES, detectLanguageFromFileName } from '../data/languages';
import type {
  ActivityEntry,
  ExecutionHistoryEntry,
  LanguageId,
  Project,
  ProjectFile,
  ThemeMode,
} from '../types/lab';

export const STORAGE_KEY = 'theodoro_code_lab_workspace_v1';

export interface WorkspaceState {
  version: 1;
  theme: ThemeMode;
  projects: Project[];
  activeProjectId: string;
  openFileIds: string[];
  activeFileId: string;
  completedLessons: string[];
  executionHistory: ExecutionHistoryEntry[];
  activities: ActivityEntry[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultProjects(now = Date.now()): Project[] {
  const polyglotFiles: ProjectFile[] = [
    {
      id: 'file_starter_bas',
      name: 'ola_mundo.bas',
      folder: '',
      language: 'basic',
      content: LANGUAGES.basic.starterCode,
      updatedAt: now,
    },
    {
      id: 'file_theodoro_caverna',
      name: 'caverna_do_tesouro.bas',
      folder: 'jogos',
      language: 'basic',
      content: THEODORO_CAVERNA_CORRIGIDA_BAS,
      updatedAt: now,
    },
    {
      id: 'file_starter_py',
      name: 'potencias.py',
      folder: '',
      language: 'python',
      content: LANGUAGES.python.starterCode,
      updatedAt: now,
    },
    {
      id: 'file_starter_js',
      name: 'fibonacci.js',
      folder: '',
      language: 'javascript',
      content: LANGUAGES.javascript.starterCode,
      updatedAt: now,
    },
    {
      id: 'file_starter_java',
      name: 'Main.java',
      folder: 'java',
      language: 'java',
      content: LANGUAGES.java.starterCode,
      updatedAt: now,
    },
    {
      id: 'file_starter_c',
      name: 'soma.c',
      folder: 'sistemas',
      language: 'c',
      content: LANGUAGES.c.starterCode,
      updatedAt: now,
    },
    {
      id: 'file_starter_cpp',
      name: 'maximo.cpp',
      folder: 'sistemas',
      language: 'cpp',
      content: LANGUAGES.cpp.starterCode,
      updatedAt: now,
    },
  ];

  const calcFiles: ProjectFile[] = [
    {
      id: 'file_calc_py',
      name: 'calculadora_cientifica.py',
      folder: '',
      language: 'python',
      content: `# Calculadora de Laboratorio — Python (MicroPython WASM)
import math

print("=== CALCULADORA CIENTIFICA ===")
a = float(input("Primeiro numero: "))
b = float(input("Segundo numero: "))

print(f"Soma:          {a + b}")
print(f"Subtracao:     {a - b}")
print(f"Multiplicacao: {a * b}")
if b != 0:
    print(f"Divisao:       {a / b:.4f}")
else:
    print("Divisao:       indefinida (divisor zero)")
print(f"Hipotenusa:    {math.sqrt(a*a + b*b):.4f}")
`,
      updatedAt: now - 3600_000,
    },
    {
      id: 'file_calc_bas',
      name: 'tabuada.bas',
      folder: '',
      language: 'basic',
      content: `' Gerador de Tabuada Interativo em BASIC
PRINT "=== GERADOR DE TABUADA ==="
INPUT "Escolha um numero de 1 a 20: ", n
PRINT "Tabuada do "; n; ":"
FOR i = 1 TO 10
  PRINT n; " x "; i; " = "; n * i
NEXT i
`,
      updatedAt: now - 3600_000,
    },
  ];

  return [
    {
      id: 'proj_theodoro_lab',
      name: 'Laboratorio Inicial do Theodoro',
      description: 'Projeto poliglota pronto com programas executaveis em BASIC, Python, JavaScript, Java, C e C++.',
      primaryLanguage: 'python',
      files: polyglotFiles,
      folders: ['jogos', 'java', 'sistemas'],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_math_tools',
      name: 'Ferramentas Matematicas',
      description: 'Calculadora cientifica em Python e gerador de tabuada interativo em BASIC.',
      primaryLanguage: 'basic',
      files: calcFiles,
      folders: [],
      createdAt: now - 3600_000,
      updatedAt: now - 3600_000,
    },
  ];
}

export function createInitialWorkspaceState(now = Date.now()): WorkspaceState {
  const projects = createDefaultProjects(now);
  const firstProj = projects[0];
  const firstFile = firstProj.files[1]; // potencias.py
  return {
    version: 1,
    theme: 'dark',
    projects,
    activeProjectId: firstProj.id,
    openFileIds: [firstProj.files[0].id, firstFile.id, firstProj.files[2].id],
    activeFileId: firstFile.id,
    completedLessons: [],
    executionHistory: [],
    activities: [
      {
        id: createId('act'),
        kind: 'project',
        title: 'Laboratorio pronto para uso',
        detail: '6 linguagens configuradas com execucao local e offline.',
        timestamp: now,
      },
    ],
  };
}

export function loadWorkspaceState(storage?: StorageLike): { state: WorkspaceState; recoveredFromCorruption: boolean } {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) {
    return { state: createInitialWorkspaceState(), recoveredFromCorruption: false };
  }
  const raw = store.getItem(STORAGE_KEY);
  if (!raw) {
    return { state: createInitialWorkspaceState(), recoveredFromCorruption: false };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    if (!parsed || !Array.isArray(parsed.projects) || parsed.projects.length === 0) {
      return { state: createInitialWorkspaceState(), recoveredFromCorruption: true };
    }
    const validProjects = parsed.projects.filter(
      (p): p is Project =>
        typeof p?.id === 'string' &&
        typeof p?.name === 'string' &&
        Array.isArray(p?.files) &&
        p.files.length > 0
    );
    if (validProjects.length === 0) {
      return { state: createInitialWorkspaceState(), recoveredFromCorruption: true };
    }
    const activeProject = validProjects.find((p) => p.id === parsed.activeProjectId) ?? validProjects[0];
    const validFileIds = new Set(activeProject.files.map((f) => f.id));
    const openFileIds = Array.isArray(parsed.openFileIds)
      ? parsed.openFileIds.filter((id) => validFileIds.has(id))
      : [activeProject.files[0].id];
    const activeFileId =
      typeof parsed.activeFileId === 'string' && validFileIds.has(parsed.activeFileId)
        ? parsed.activeFileId
        : openFileIds[0] ?? activeProject.files[0].id;

    return {
      recoveredFromCorruption: false,
      state: {
        version: 1,
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        projects: validProjects.map((p) => ({
          ...p,
          folders: Array.isArray(p.folders) ? p.folders : [],
        })),
        activeProjectId: activeProject.id,
        openFileIds: openFileIds.length > 0 ? openFileIds : [activeFileId],
        activeFileId,
        completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
        executionHistory: Array.isArray(parsed.executionHistory) ? parsed.executionHistory.slice(0, 60) : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities.slice(0, 40) : [],
      },
    };
  } catch {
    return { state: createInitialWorkspaceState(), recoveredFromCorruption: true };
  }
}

export function saveWorkspaceState(state: WorkspaceState, storage?: StorageLike): boolean {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return false;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function createProject(
  state: WorkspaceState,
  name: string,
  language: LanguageId,
  description = '',
  customCode?: string
): WorkspaceState {
  const now = Date.now();
  const spec = LANGUAGES[language];
  const file: ProjectFile = {
    id: createId('file'),
    name: spec.defaultFileName,
    folder: '',
    language,
    content: customCode ?? spec.starterCode,
    updatedAt: now,
  };
  const project: Project = {
    id: createId('proj'),
    name: name.trim() || `Projeto ${spec.name}`,
    description: description.trim() || `Projeto criado em ${spec.name}`,
    primaryLanguage: language,
    files: [file],
    folders: [],
    createdAt: now,
    updatedAt: now,
  };
  return {
    ...state,
    projects: [project, ...state.projects],
    activeProjectId: project.id,
    openFileIds: [file.id],
    activeFileId: file.id,
    activities: [
      {
        id: createId('act'),
        kind: 'project' as const,
        title: `Projeto criado: ${project.name}`,
        detail: `${spec.name} • ${file.name}`,
        language,
        timestamp: now,
      },
      ...state.activities,
    ].slice(0, 40),
  };
}

export function renameProject(state: WorkspaceState, projectId: string, newName: string): WorkspaceState {
  const clean = newName.trim();
  if (!clean) return state;
  const now = Date.now();
  return {
    ...state,
    projects: state.projects.map((p) => (p.id === projectId ? { ...p, name: clean, updatedAt: now } : p)),
  };
}

export function duplicateProject(state: WorkspaceState, projectId: string): WorkspaceState {
  const source = state.projects.find((p) => p.id === projectId);
  if (!source) return state;
  const now = Date.now();
  const clonedFiles = source.files.map((f) => ({ ...f, id: createId('file'), updatedAt: now }));
  const clone: Project = {
    ...source,
    id: createId('proj'),
    name: `${source.name} (Copia)`,
    files: clonedFiles,
    folders: [...source.folders],
    createdAt: now,
    updatedAt: now,
  };
  return {
    ...state,
    projects: [clone, ...state.projects],
    activeProjectId: clone.id,
    openFileIds: [clonedFiles[0].id],
    activeFileId: clonedFiles[0].id,
    activities: [
      {
        id: createId('act'),
        kind: 'project' as const,
        title: `Projeto duplicado: ${clone.name}`,
        detail: `${clone.files.length} arquivo(s)`,
        language: clone.primaryLanguage,
        timestamp: now,
      },
      ...state.activities,
    ].slice(0, 40),
  };
}

export function deleteProject(state: WorkspaceState, projectId: string): WorkspaceState {
  if (state.projects.length <= 1) return state;
  const remaining = state.projects.filter((p) => p.id !== projectId);
  const nextActive =
    state.activeProjectId === projectId
      ? remaining[0]
      : remaining.find((p) => p.id === state.activeProjectId) ?? remaining[0];
  return {
    ...state,
    projects: remaining,
    activeProjectId: nextActive.id,
    openFileIds: [nextActive.files[0].id],
    activeFileId: nextActive.files[0].id,
  };
}

export function createFileInProject(
  state: WorkspaceState,
  projectId: string,
  fileName: string,
  folder = '',
  language?: LanguageId,
  content?: string
): WorkspaceState {
  const cleanName = fileName.trim();
  if (!cleanName) return state;
  const detectedLang = language ?? detectLanguageFromFileName(cleanName);
  const cleanFolder = folder.trim().replace(/^\/+|\/+$/g, '');
  const now = Date.now();
  const newFile: ProjectFile = {
    id: createId('file'),
    name: cleanName,
    folder: cleanFolder,
    language: detectedLang,
    content: content ?? LANGUAGES[detectedLang].starterCode,
    updatedAt: now,
  };
  return {
    ...state,
    projects: state.projects.map((p) => {
      if (p.id !== projectId) return p;
      const folders = cleanFolder && !p.folders.includes(cleanFolder) ? [...p.folders, cleanFolder] : p.folders;
      return { ...p, files: [...p.files, newFile], folders, updatedAt: now };
    }),
    openFileIds: [...state.openFileIds, newFile.id],
    activeFileId: newFile.id,
  };
}

export function createFolderInProject(state: WorkspaceState, projectId: string, folderName: string): WorkspaceState {
  const clean = folderName.trim().replace(/^\/+|\/+$/g, '');
  if (!clean) return state;
  return {
    ...state,
    projects: state.projects.map((p) => {
      if (p.id !== projectId || p.folders.includes(clean)) return p;
      return { ...p, folders: [...p.folders, clean], updatedAt: Date.now() };
    }),
  };
}

export function updateFileContent(
  state: WorkspaceState,
  projectId: string,
  fileId: string,
  content: string
): WorkspaceState {
  const now = Date.now();
  return {
    ...state,
    projects: state.projects.map((p) => {
      if (p.id !== projectId) return p;
      return {
        ...p,
        updatedAt: now,
        files: p.files.map((f) => (f.id === fileId ? { ...f, content, updatedAt: now } : f)),
      };
    }),
  };
}

export function renameFileInProject(
  state: WorkspaceState,
  projectId: string,
  fileId: string,
  newName: string
): WorkspaceState {
  const clean = newName.trim();
  if (!clean) return state;
  const newLang = detectLanguageFromFileName(clean);
  const now = Date.now();
  return {
    ...state,
    projects: state.projects.map((p) => {
      if (p.id !== projectId) return p;
      return {
        ...p,
        updatedAt: now,
        files: p.files.map((f) =>
          f.id === fileId ? { ...f, name: clean, language: newLang, updatedAt: now } : f
        ),
      };
    }),
  };
}

export function deleteFileInProject(state: WorkspaceState, projectId: string, fileId: string): WorkspaceState {
  const project = state.projects.find((p) => p.id === projectId);
  if (!project || project.files.length <= 1) return state;
  const remainingFiles = project.files.filter((f) => f.id !== fileId);
  const nextOpen = state.openFileIds.filter((id) => id !== fileId);
  const nextActive =
    state.activeFileId === fileId ? nextOpen[nextOpen.length - 1] ?? remainingFiles[0].id : state.activeFileId;
  return {
    ...state,
    projects: state.projects.map((p) =>
      p.id === projectId ? { ...p, files: remainingFiles, updatedAt: Date.now() } : p
    ),
    openFileIds: nextOpen.length > 0 ? nextOpen : [nextActive],
    activeFileId: nextActive,
  };
}

export function exportProjectBundle(project: Project): string {
  return JSON.stringify(
    {
      format: 'theodoro-code-lab-project',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      project: {
        name: project.name,
        description: project.description,
        primaryLanguage: project.primaryLanguage,
        folders: project.folders,
        files: project.files.map((f) => ({
          name: f.name,
          folder: f.folder,
          language: f.language,
          content: f.content,
        })),
      },
    },
    null,
    2
  );
}

export function importProjectFromText(
  state: WorkspaceState,
  fileName: string,
  rawText: string
): { state: WorkspaceState; message: string } {
  if (fileName.toLowerCase().endsWith('.json')) {
    try {
      const parsed = JSON.parse(rawText) as {
        format?: string;
        project?: {
          name?: string;
          description?: string;
          primaryLanguage?: LanguageId;
          folders?: string[];
          files?: Array<{ name: string; folder?: string; language?: LanguageId; content: string }>;
        };
      };
      if (parsed.format === 'theodoro-code-lab-project' && parsed.project && Array.isArray(parsed.project.files) && parsed.project.files.length > 0) {
        const now = Date.now();
        const files: ProjectFile[] = parsed.project.files.map((f) => ({
          id: createId('file'),
          name: f.name || 'main.py',
          folder: f.folder ?? '',
          language: f.language ?? detectLanguageFromFileName(f.name || 'main.py'),
          content: String(f.content ?? ''),
          updatedAt: now,
        }));
        const proj: Project = {
          id: createId('proj'),
          name: parsed.project.name || 'Projeto Importado',
          description: parsed.project.description || 'Importado via pacote .tclab.json',
          primaryLanguage: parsed.project.primaryLanguage ?? files[0].language,
          files,
          folders: Array.isArray(parsed.project.folders) ? parsed.project.folders : [],
          createdAt: now,
          updatedAt: now,
        };
        return {
          state: {
            ...state,
            projects: [proj, ...state.projects],
            activeProjectId: proj.id,
            openFileIds: [files[0].id],
            activeFileId: files[0].id,
          },
          message: `Projeto "${proj.name}" importado com ${files.length} arquivo(s).`,
        };
      }
    } catch {
      // Fallback: import as raw file
    }
  }

  const lang = detectLanguageFromFileName(fileName);
  const next = createFileInProject(state, state.activeProjectId, fileName, '', lang, rawText);
  return { state: next, message: `Arquivo "${fileName}" importado no projeto atual.` };
}

import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  createFileInProject,
  createFolderInProject,
  createInitialWorkspaceState,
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
  type StorageLike,
} from '../src/store/workspaceStore';

function createMemoryStorage(): StorageLike & { dump: () => Record<string, string> } {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

describe('Persistencia, CRUD de Projetos e Recuperacao apos Falhas', () => {
  it('salva e reabre projetos com fidelidade no storage local', () => {
    const storage = createMemoryStorage();
    let state = createInitialWorkspaceState(1_700_000_000_000);
    state = createProject(state, 'Experimento Fisica', 'python', 'Calculo de trajetoria');
    const createdProj = state.projects[0];
    const fileId = createdProj.files[0].id;
    state = updateFileContent(state, createdProj.id, fileId, 'print("Gravidade = 9.81")');

    expect(saveWorkspaceState(state, storage)).toBe(true);
    const reloaded = loadWorkspaceState(storage);
    expect(reloaded.recoveredFromCorruption).toBe(false);
    expect(reloaded.state.projects.find((p) => p.name === 'Experimento Fisica')?.files[0].content).toBe(
      'print("Gravidade = 9.81")'
    );
  });

  it('recupera automaticamente se o JSON armazenado estiver corrompido', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, '{json-corrompido!!!');
    const loaded = loadWorkspaceState(storage);
    expect(loaded.recoveredFromCorruption).toBe(true);
    expect(loaded.state.projects.length).toBeGreaterThanOrEqual(1);
    expect(loaded.state.projects[0].files.length).toBeGreaterThanOrEqual(1);
  });

  it('executa CRUD completo de projetos, pastas e arquivos (renomear, duplicar, excluir)', () => {
    let state = createInitialWorkspaceState();
    state = createProject(state, 'Meu App', 'basic');
    const projId = state.activeProjectId;

    state = renameProject(state, projId, 'Meu App Renomeado');
    expect(state.projects.find((p) => p.id === projId)?.name).toBe('Meu App Renomeado');

    state = createFolderInProject(state, projId, 'desafios');
    state = createFileInProject(state, projId, 'teste.cpp', 'desafios');
    const proj = state.projects.find((p) => p.id === projId)!;
    expect(proj.folders).toContain('desafios');
    const cppFile = proj.files.find((f) => f.name === 'teste.cpp')!;
    expect(cppFile.language).toBe('cpp');

    state = renameFileInProject(state, projId, cppFile.id, 'algoritmo.c');
    expect(state.projects.find((p) => p.id === projId)?.files.find((f) => f.id === cppFile.id)?.language).toBe('c');

    const countBeforeDup = state.projects.length;
    state = duplicateProject(state, projId);
    expect(state.projects.length).toBe(countBeforeDup + 1);

    const dupId = state.activeProjectId;
    state = deleteFileInProject(state, projId, cppFile.id);
    state = deleteProject(state, dupId);
    expect(state.projects.length).toBe(countBeforeDup);
  });

  it('exporta e reimporta pacotes .tclab.json e arquivos individuais', () => {
    const state = createInitialWorkspaceState();
    const bundleText = exportProjectBundle(state.projects[0]);
    const { state: afterJson, message: msg1 } = importProjectFromText(state, 'backup.tclab.json', bundleText);
    expect(msg1).toContain('importado');
    expect(afterJson.projects.length).toBe(state.projects.length + 1);

    const { state: afterSingle, message: msg2 } = importProjectFromText(afterJson, 'novo.bas', 'PRINT "Importado"');
    expect(msg2).toContain('novo.bas');
    const activeProj = afterSingle.projects.find((p) => p.id === afterSingle.activeProjectId)!;
    expect(activeProj.files.some((f) => f.name === 'novo.bas' && f.language === 'basic')).toBe(true);
  });
});

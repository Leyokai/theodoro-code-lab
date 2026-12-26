import { useRef, useState } from 'react';
import {
  FolderPlus,
  FilePlus2,
  Folder,
  FileCode2,
  Upload,
  Download,
  Copy,
  Trash2,
  Pencil,
  Package,
} from 'lucide-react';
import { LANGUAGES } from '../data/languages';
import type { Project, ProjectFile } from '../types/lab';

interface ProjectSidebarProps {
  projects: Project[];
  activeProject: Project;
  activeFileId: string;
  onSelectProject: (projectId: string) => void;
  onNewProjectModal: () => void;
  onRenameProject: (projectId: string, name: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onSelectFile: (fileId: string) => void;
  onCreateFile: (name: string, folder: string) => void;
  onCreateFolder: (folderName: string) => void;
  onRenameFile: (fileId: string, newName: string) => void;
  onDeleteFile: (fileId: string) => void;
  onExportFile: (file: ProjectFile) => void;
  onExportProject: (project: Project) => void;
  onImportFiles: (fileName: string, content: string) => void;
}

export function ProjectSidebar({
  projects,
  activeProject,
  activeFileId,
  onSelectProject,
  onNewProjectModal,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onSelectFile,
  onCreateFile,
  onCreateFolder,
  onRenameFile,
  onDeleteFile,
  onExportFile,
  onExportProject,
  onImportFiles,
}: ProjectSidebarProps) {
  const [creatingFile, setCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileFolder, setNewFileFolder] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const folders = Array.from(
    new Set([
      '',
      ...activeProject.folders,
      ...activeProject.files.map((f) => f.folder || ''),
    ])
  ).sort((a, b) => (a === '' ? -1 : b === '' ? 1 : a.localeCompare(b)));

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onImportFiles(file.name, text);
    e.target.value = '';
  };

  const submitNewFile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim()) return;
    onCreateFile(newFileName.trim(), newFileFolder);
    setNewFileName('');
    setCreatingFile(false);
  };

  const submitNewFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    onCreateFolder(newFolderName.trim());
    setNewFolderName('');
    setCreatingFolder(false);
  };

  return (
    <aside className="sidebar-pane" aria-label="Gerenciador de Projetos e Arquivos">
      <div className="sidebar-head">
        <select
          className="select-control"
          style={{ flex: 1, minWidth: 0 }}
          value={activeProject.id}
          onChange={(e) => onSelectProject(e.target.value)}
          aria-label="Selecionar projeto"
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onNewProjectModal}
          title="Criar novo projeto"
        >
          + Novo
        </button>
      </div>

      <div
        style={{
          padding: '8px 10px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 5,
        }}
      >
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setCreatingFile((v) => !v);
            setCreatingFolder(false);
          }}
          title="Novo arquivo"
        >
          <FilePlus2 size={13} /> Arquivo
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setCreatingFolder((v) => !v);
            setCreatingFile(false);
          }}
          title="Nova pasta"
        >
          <FolderPlus size={13} /> Pasta
        </button>
        <button
          type="button"
          className="micro-btn"
          onClick={() => {
            const next = window.prompt('Novo nome do projeto:', activeProject.name);
            if (next) onRenameProject(activeProject.id, next);
          }}
          title="Renomear projeto"
        >
          <Pencil size={13} />
        </button>
        <button
          type="button"
          className="micro-btn"
          onClick={() => onDuplicateProject(activeProject.id)}
          title="Duplicar projeto"
        >
          <Copy size={13} />
        </button>
        <button
          type="button"
          className="micro-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Importar arquivo ou pacote .tclab.json"
        >
          <Upload size={13} />
        </button>
        <button
          type="button"
          className="micro-btn"
          onClick={() => onExportProject(activeProject)}
          title="Exportar projeto (.tclab.json)"
        >
          <Package size={13} />
        </button>
        {projects.length > 1 && (
          <button
            type="button"
            className="micro-btn"
            onClick={() => {
              if (window.confirm(`Excluir o projeto "${activeProject.name}"?`)) {
                onDeleteProject(activeProject.id);
              }
            }}
            title="Excluir projeto"
          >
            <Trash2 size={13} />
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".bas,.py,.js,.java,.c,.cpp,.h,.hpp,.json,.txt"
          style={{ display: 'none' }}
          onChange={handleFileUpload}
        />
      </div>

      {creatingFile && (
        <form
          onSubmit={submitNewFile}
          style={{
            padding: 10,
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            background: 'var(--bg-surface)',
          }}
        >
          <input
            type="text"
            className="text-input"
            placeholder="ex: jogo.py, calc.bas, Main.java"
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            autoFocus
          />
          <select
            className="select-control"
            value={newFileFolder}
            onChange={(e) => setNewFileFolder(e.target.value)}
          >
            <option value="">Pasta raiz (/)</option>
            {folders
              .filter(Boolean)
              .map((folder) => (
                <option key={folder} value={folder}>
                  /{folder}
                </option>
              ))}
          </select>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
              Criar
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setCreatingFile(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {creatingFolder && (
        <form
          onSubmit={submitNewFolder}
          style={{
            padding: 10,
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            background: 'var(--bg-surface)',
          }}
        >
          <input
            type="text"
            className="text-input"
            placeholder="Nome da pasta (ex: desafios)"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            autoFocus
          />
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
              Criar Pasta
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setCreatingFolder(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="sidebar-section">
        {folders.map((folder) => {
          const filesInFolder = activeProject.files.filter((f) => (f.folder || '') === folder);
          return (
            <div key={folder || '__root__'} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div className="tree-folder">
                <Folder size={13} />
                <span>{folder ? `/${folder}` : '/ (raiz)'}</span>
              </div>
              {filesInFolder.length === 0 ? (
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', paddingLeft: 18 }}>
                  Pasta vazia
                </div>
              ) : (
                filesInFolder.map((file) => {
                  const spec = LANGUAGES[file.language];
                  const isActive = file.id === activeFileId;
                  return (
                    <div
                      key={file.id}
                      className={`tree-file ${isActive ? 'active' : ''}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectFile(file.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') onSelectFile(file.id);
                      }}
                    >
                      <div className="tree-file-left">
                        <FileCode2 size={14} color={spec.accent} style={{ flexShrink: 0 }} />
                        <span className="tree-file-name" title={file.name}>
                          {file.name}
                        </span>
                      </div>
                      <div className="tree-file-actions" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="micro-btn"
                          title="Exportar arquivo"
                          onClick={() => onExportFile(file)}
                        >
                          <Download size={12} />
                        </button>
                        <button
                          type="button"
                          className="micro-btn"
                          title="Renomear arquivo"
                          onClick={() => {
                            const next = window.prompt('Novo nome do arquivo:', file.name);
                            if (next) onRenameFile(file.id, next);
                          }}
                        >
                          <Pencil size={12} />
                        </button>
                        {activeProject.files.length > 1 && (
                          <button
                            type="button"
                            className="micro-btn"
                            title="Excluir arquivo"
                            onClick={() => {
                              if (window.confirm(`Excluir "${file.name}"?`)) {
                                onDeleteFile(file.id);
                              }
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}

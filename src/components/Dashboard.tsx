import {
  Plus,
  Play,
  GraduationCap,
  FolderKanban,
  Activity,
  Award,
  Cpu,
  Terminal,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { LANGUAGE_LIST, LANGUAGES } from '../data/languages';
import type {
  ActivityEntry,
  BridgeCapabilities,
  ExecutionHistoryEntry,
  LanguageId,
  Project,
} from '../types/lab';

interface DashboardProps {
  projects: Project[];
  activities: ActivityEntry[];
  executionHistory: ExecutionHistoryEntry[];
  completedLessonsCount: number;
  totalLessonsCount: number;
  bridge: BridgeCapabilities;
  onOpenProject: (projectId: string) => void;
  onQuickStartLanguage: (language: LanguageId) => void;
  onOpenNewProjectModal: () => void;
  onOpenLearningLab: () => void;
  onOpenIde: () => void;
}

export function Dashboard({
  projects,
  activities,
  executionHistory,
  completedLessonsCount,
  totalLessonsCount,
  bridge,
  onOpenProject,
  onQuickStartLanguage,
  onOpenNewProjectModal,
  onOpenLearningLab,
  onOpenIde,
}: DashboardProps) {
  const totalFiles = projects.reduce((acc, p) => acc + p.files.length, 0);
  const successfulRuns = executionHistory.filter((h) => h.status === 'ok').length;
  const progressPct = totalLessonsCount > 0 ? Math.round((completedLessonsCount / totalLessonsCount) * 100) : 0;

  return (
    <div className="scroll-view">
      <div className="container-xl">
        {/* Hero */}
        <section className="hero-banner">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <Cpu size={13} /> Laboratorio Portatil • 6 Linguagens Reais Offline
            </span>
            <h1>Theodoro Code Lab</h1>
            <p>
              Escreva, organize, execute e depure programas reais em{' '}
              <strong>BASIC, Python, JavaScript, Java, C e C++</strong> diretamente no dispositivo —
              com Web Workers isolados, WebAssembly offline e laboratorio poliglota de aprendizagem.
            </p>
          </div>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={onOpenNewProjectModal}>
              <Plus size={16} /> Novo Projeto
            </button>
            <button type="button" className="btn btn-run" onClick={onOpenIde}>
              <Play size={16} /> Abrir IDE
            </button>
            <button type="button" className="btn" onClick={onOpenLearningLab}>
              <GraduationCap size={16} /> Laboratorio de Aprendizagem
            </button>
          </div>
        </section>

        {/* Indicadores de Progresso */}
        <section className="metrics-grid" aria-label="Indicadores de progresso">
          <div className="metric-card">
            <div className="metric-icon" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
              <FolderKanban size={20} />
            </div>
            <div>
              <div className="metric-value">{projects.length}</div>
              <div className="metric-label">Projetos ({totalFiles} arquivos)</div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
              <Terminal size={20} />
            </div>
            <div>
              <div className="metric-value">{successfulRuns}</div>
              <div className="metric-label">Execucoes bem-sucedidas</div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
              <Award size={20} />
            </div>
            <div>
              <div className="metric-value">
                {completedLessonsCount}/{totalLessonsCount}
              </div>
              <div className="metric-label">Desafios concluidos ({progressPct}%)</div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#a855f7' }}>
              <Cpu size={20} />
            </div>
            <div>
              <div className="metric-value">6 / 6</div>
              <div className="metric-label">
                {bridge.available ? 'Offline + Ponte Nativa ativa' : 'Engines locais prontas'}
              </div>
            </div>
          </div>
        </section>

        {/* Acesso as Linguagens */}
        <section>
          <div className="section-header">
            <h2 className="section-title">
              <Cpu size={18} color="var(--lab-sky)" /> Linguagens e Engines de Execucao
            </h2>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Clique para iniciar um codigo na linguagem desejada
            </span>
          </div>

          <div className="lang-grid">
            {LANGUAGE_LIST.map((lang) => {
              const nativeReady = bridge.available && bridge.runtimes[lang.id]?.available;
              return (
                <article
                  key={lang.id}
                  className="lang-card"
                  style={{ ['--card-accent' as string]: lang.accent }}
                >
                  <div className="lang-card-head">
                    <span className="lang-card-title">{lang.name}</span>
                    <span
                      className="lang-badge"
                      style={{ color: lang.accent, background: lang.accentSoft }}
                    >
                      {lang.extension}
                    </span>
                  </div>
                  <p className="lang-card-desc">{lang.summary}</p>
                  <div className="lang-card-meta">
                    <span>
                      <strong>Tipo:</strong> {lang.categoryLabel}
                    </span>
                    <span>
                      <strong>Engine Offline:</strong> {lang.offlineEngineName}
                    </span>
                    {nativeReady && (
                      <span style={{ color: '#10b981', fontWeight: 700 }}>
                        Ponte Nativa: {bridge.runtimes[lang.id]?.version}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ marginTop: 4, width: '100%' }}
                    onClick={() => onQuickStartLanguage(lang.id)}
                  >
                    Programar em {lang.name} <ArrowRight size={14} />
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* Projetos Recentes + Historico de Atividades */}
        <section className="dashboard-split">
          <div className="panel-card">
            <div className="section-header" style={{ marginBottom: 0 }}>
              <h2 className="section-title">
                <FolderKanban size={17} color="var(--lab-amber)" /> Projetos Recentes
              </h2>
              <button type="button" className="btn btn-sm" onClick={onOpenNewProjectModal}>
                <Plus size={14} /> Criar
              </button>
            </div>

            <div className="project-list">
              {projects.slice(0, 6).map((proj) => {
                const lang = LANGUAGES[proj.primaryLanguage];
                return (
                  <div key={proj.id} className="project-row">
                    <div className="project-row-info">
                      <div className="project-row-name">
                        <span>{proj.name}</span>
                        <span
                          className="lang-badge"
                          style={{ color: lang.accent, background: lang.accentSoft }}
                        >
                          {lang.shortName}
                        </span>
                      </div>
                      <div className="project-row-meta">
                        {proj.files.length} arquivo(s) • Atualizado em{' '}
                        {new Date(proj.updatedAt).toLocaleString('pt-BR')}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onOpenProject(proj.id)}
                    >
                      Abrir
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel-card">
            <div className="section-header" style={{ marginBottom: 0 }}>
              <h2 className="section-title">
                <Activity size={17} color="var(--lab-emerald)" /> Historico de Atividades
              </h2>
            </div>

            <div className="activity-list">
              {activities.length === 0 ? (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Execute seu primeiro programa para iniciar a trilha de atividades.
                </div>
              ) : (
                activities.slice(0, 8).map((act) => (
                  <div key={act.id} className="activity-item">
                    <Clock size={14} color="var(--lab-sky)" style={{ marginTop: 3, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 700 }}>{act.title}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{act.detail}</div>
                      <div className="activity-time">
                        {new Date(act.timestamp).toLocaleString('pt-BR')}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

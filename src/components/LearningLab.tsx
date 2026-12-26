import { useState } from 'react';
import {
  BookOpen,
  Play,
  CheckCircle2,
  Code2,
  GitCompare,
  Sparkles,
  Award,
  AlertCircle,
} from 'lucide-react';
import { DEMO_PROJECTS, LEARNING_LESSONS } from '../data/curriculum';
import { LANGUAGE_LIST, LANGUAGES } from '../data/languages';
import type { LanguageId } from '../types/lab';

interface LearningLabProps {
  completedLessons: string[];
  onLoadCodeInIde: (language: LanguageId, fileName: string, code: string, sampleStdin?: string) => void;
  onRunVerification: (
    lessonId: string,
    language: LanguageId,
    code: string,
    sampleStdin: string,
    expectedTokens: string[]
  ) => Promise<{ passed: boolean; output: string; durationMs: number }>;
}

export function LearningLab({
  completedLessons,
  onLoadCodeInIde,
  onRunVerification,
}: LearningLabProps) {
  const [selectedLessonId, setSelectedLessonId] = useState(LEARNING_LESSONS[0].id);
  const [activeLang, setActiveLang] = useState<LanguageId>('python');
  const [compareLangA, setCompareLangA] = useState<LanguageId>('basic');
  const [compareLangB, setCompareLangB] = useState<LanguageId>('python');
  const [subMode, setSubMode] = useState<'lesson' | 'polyglot' | 'demos'>('lesson');
  const [verifying, setVerifying] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<{
    passed: boolean;
    output: string;
    durationMs: number;
    lang: LanguageId;
  } | null>(null);

  const lesson = LEARNING_LESSONS.find((l) => l.id === selectedLessonId) ?? LEARNING_LESSONS[0];
  const isDone = completedLessons.includes(lesson.id);

  const handleVerify = async () => {
    setVerifying(true);
    setVerifyFeedback(null);
    const res = await onRunVerification(
      lesson.id,
      activeLang,
      lesson.solutions[activeLang],
      lesson.sampleStdin ?? '',
      lesson.expectedOutputContains ?? []
    );
    setVerifyFeedback({ ...res, lang: activeLang });
    setVerifying(false);
  };

  return (
    <div className="scroll-view">
      <div className="container-xl">
        <div className="section-header">
          <div>
            <h1 className="section-title" style={{ fontSize: '1.35rem' }}>
              <BookOpen size={20} color="var(--lab-amber)" /> Laboratorio de Aprendizagem Poliglota
            </h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Resolva o mesmo conceito em BASIC, Python, JavaScript, Java, C e C++, execute com verificacao automatica e compare linguagens lado a lado.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${subMode === 'lesson' ? 'btn-primary' : ''}`}
              onClick={() => setSubMode('lesson')}
            >
              <Award size={14} /> Trilha & Desafios
            </button>
            <button
              type="button"
              className={`btn btn-sm ${subMode === 'polyglot' ? 'btn-primary' : ''}`}
              onClick={() => setSubMode('polyglot')}
            >
              <GitCompare size={14} /> Comparador Poliglota
            </button>
            <button
              type="button"
              className={`btn btn-sm ${subMode === 'demos' ? 'btn-primary' : ''}`}
              onClick={() => setSubMode('demos')}
            >
              <Sparkles size={14} /> Projetos Demonstrativos
            </button>
          </div>
        </div>

        {subMode === 'demos' ? (
          <div className="lang-grid">
            {DEMO_PROJECTS.map((demo) => {
              const spec = LANGUAGES[demo.language];
              return (
                <article
                  key={demo.id}
                  className="lang-card"
                  style={{ ['--card-accent' as string]: spec.accent }}
                >
                  <div className="lang-card-head">
                    <span className="lang-card-title">{demo.title}</span>
                    <span
                      className="lang-badge"
                      style={{ color: spec.accent, background: spec.accentSoft }}
                    >
                      {spec.name}
                    </span>
                  </div>
                  <p className="lang-card-desc">{demo.description}</p>
                  <pre className="code-preview" style={{ maxHeight: 165 }}>
                    {demo.code.trim()}
                  </pre>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onLoadCodeInIde(demo.language, demo.fileName, demo.code)}
                  >
                    <Code2 size={14} /> Abrir e Executar na IDE
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="learn-layout">
            {/* Lista de Licoes */}
            <div className="panel-card">
              <div style={{ fontWeight: 800, fontSize: '0.9rem', display: 'flex', justifyContent: 'space-between' }}>
                <span>Exercicios Progressivos</span>
                <span className="pill-tag">
                  {completedLessons.length}/{LEARNING_LESSONS.length}
                </span>
              </div>
              {LEARNING_LESSONS.map((item) => {
                const done = completedLessons.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`lesson-item ${item.id === lesson.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedLessonId(item.id);
                      setVerifyFeedback(null);
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: '0.86rem' }}>{item.title}</strong>
                      {done && <CheckCircle2 size={15} color="#10b981" />}
                    </div>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {item.level} • {item.category}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Conteudo da Licao ou Comparador */}
            <div className="panel-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <span className="pill-tag" style={{ marginBottom: 6 }}>
                    {lesson.level} • {lesson.category}
                  </span>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 850 }}>{lesson.title}</h2>
                </div>
                {isDone && (
                  <span
                    className="pill-tag"
                    style={{
                      background: 'rgba(16, 185, 129, 0.16)',
                      color: '#10b981',
                      borderColor: 'rgba(16, 185, 129, 0.4)',
                    }}
                  >
                    <CheckCircle2 size={13} /> Concluido
                  </span>
                )}
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.88rem',
                  lineHeight: 1.55,
                }}
              >
                <strong style={{ display: 'block', marginBottom: 4, color: 'var(--lab-sky)' }}>
                  Conceito:
                </strong>
                {lesson.conceptExplanation}
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  fontSize: '0.88rem',
                }}
              >
                <strong style={{ display: 'block', marginBottom: 4, color: 'var(--lab-amber)' }}>
                  Desafio Pratico:
                </strong>
                {lesson.challengePrompt}
                {lesson.sampleStdin && (
                  <div style={{ marginTop: 6, fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }}>
                    Entrada de teste (stdin): <strong>{lesson.sampleStdin}</strong>
                  </div>
                )}
              </div>

              {subMode === 'lesson' ? (
                <>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Linguagem:
                    </span>
                    {LANGUAGE_LIST.map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        className={`btn btn-sm ${activeLang === lang.id ? 'btn-primary' : ''}`}
                        onClick={() => {
                          setActiveLang(lang.id);
                          setVerifyFeedback(null);
                        }}
                      >
                        {lang.name}
                      </button>
                    ))}
                  </div>

                  <pre className="code-preview">{lesson.solutions[activeLang].trim()}</pre>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-run"
                      disabled={verifying}
                      onClick={handleVerify}
                    >
                      <Play size={15} />
                      {verifying ? 'Executando...' : `Executar e Validar em ${LANGUAGES[activeLang].name}`}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() =>
                        onLoadCodeInIde(
                          activeLang,
                          `${lesson.id}${LANGUAGES[activeLang].extension}`,
                          lesson.solutions[activeLang],
                          lesson.sampleStdin
                        )
                      }
                    >
                      <Code2 size={15} /> Abrir na IDE para Modificar
                    </button>
                  </div>

                  {verifyFeedback && (
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: `1px solid ${verifyFeedback.passed ? '#10b981' : '#f43f5e'}`,
                        background: verifyFeedback.passed
                          ? 'rgba(16, 185, 129, 0.12)'
                          : 'rgba(244, 63, 94, 0.12)',
                      }}
                    >
                      <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        {verifyFeedback.passed ? (
                          <>
                            <CheckCircle2 size={16} color="#10b981" /> Desafio validado com sucesso em{' '}
                            {LANGUAGES[verifyFeedback.lang].name} ({verifyFeedback.durationMs} ms)!
                          </>
                        ) : (
                          <>
                            <AlertCircle size={16} color="#f43f5e" /> Saida nao correspondeu ao esperado
                          </>
                        )}
                      </div>
                      <pre className="code-preview" style={{ margin: 0, fontSize: '0.78rem' }}>
                        {verifyFeedback.output || '(sem saida)'}
                      </pre>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                      Lado A:{' '}
                      <select
                        className="select-control"
                        value={compareLangA}
                        onChange={(e) => setCompareLangA(e.target.value as LanguageId)}
                      >
                        {LANGUAGE_LIST.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                      Lado B:{' '}
                      <select
                        className="select-control"
                        value={compareLangB}
                        onChange={(e) => setCompareLangB(e.target.value as LanguageId)}
                      >
                        {LANGUAGE_LIST.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="polyglot-grid">
                    {[compareLangA, compareLangB].map((langId, idx) => {
                      const spec = LANGUAGES[langId];
                      return (
                        <div key={`${langId}_${idx}`} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span
                              className="lang-badge"
                              style={{ color: spec.accent, background: spec.accentSoft }}
                            >
                              {spec.name} ({spec.extension})
                            </span>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() =>
                                onLoadCodeInIde(
                                  langId,
                                  `${lesson.id}${spec.extension}`,
                                  lesson.solutions[langId],
                                  lesson.sampleStdin
                                )
                              }
                            >
                              <Code2 size={13} /> Abrir na IDE
                            </button>
                          </div>
                          <pre className="code-preview" style={{ margin: 0, flex: 1 }}>
                            {lesson.solutions[langId].trim()}
                          </pre>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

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
  Lightbulb,
  Eye,
  EyeOff,
  RotateCcw,
  ExternalLink,
  Wand2,
} from 'lucide-react';
import { BOOK_COMPANION_URL, DEMO_PROJECTS, LEARNING_LESSONS } from '../data/curriculum';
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

/**
 * Cleans snippets pasted from the book's companion website:
 * - Normalizes curly/typographic quotes to ASCII quotes
 * - Converts visual leading indentation dots ("..", "...", "....") in Python into real spaces
 * - Auto-detects BASIC vs Python
 */
export function cleanBookPastedCode(raw: string): { code: string; detectedLanguage: LanguageId } {
  const normalized = raw
    .replace(/\r\n/g, '\n')
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2018\u2019]/g, "'");

  const looksPython =
    /\b(def |import |from .+ import|for .+ in range|elif |print\s*\(|while .*:|if .*:)\b/.test(normalized);

  if (looksPython) {
    const fixedLines = normalized.split('\n').map((line) => {
      const m = line.match(/^(\.{2,})(.*)$/);
      if (m) {
        const spaces = ' '.repeat(m[1].length * 2);
        return spaces + m[2];
      }
      return line.trimEnd();
    });
    return { code: fixedLines.join('\n').trim() + '\n', detectedLanguage: 'python' };
  }

  return {
    code: normalized
      .split('\n')
      .map((l) => l.trimEnd())
      .join('\n')
      .trim() + '\n',
    detectedLanguage: 'basic',
  };
}

export function LearningLab({
  completedLessons,
  onLoadCodeInIde,
  onRunVerification,
}: LearningLabProps) {
  const [selectedLessonId, setSelectedLessonId] = useState(LEARNING_LESSONS[0].id);
  const [activeLang, setActiveLang] = useState<LanguageId>('basic');
  const [compareLangA, setCompareLangA] = useState<LanguageId>('basic');
  const [compareLangB, setCompareLangB] = useState<LanguageId>('python');
  const [subMode, setSubMode] = useState<'lesson' | 'book' | 'polyglot' | 'demos'>('lesson');

  // Interactive non-spoiler mission state
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [hintsShown, setHintsShown] = useState<number>(0);
  const [confirmReveal, setConfirmReveal] = useState(false);
  const [solutionRevealed, setSolutionRevealed] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<{
    passed: boolean;
    output: string;
    durationMs: number;
    lang: LanguageId;
  } | null>(null);

  // Book Companion paste state
  const [bookPasteRaw, setBookPasteRaw] = useState('');
  const [bookFileName, setBookFileName] = useState('exercicio_livro');

  const lesson = LEARNING_LESSONS.find((l) => l.id === selectedLessonId) ?? LEARNING_LESSONS[0];
  const isDone = completedLessons.includes(lesson.id);
  const draftKey = `${lesson.id}__${activeLang}`;
  const currentCode = drafts[draftKey] ?? lesson.starterCode[activeLang];

  const resetLessonUi = () => {
    setHintsShown(0);
    setConfirmReveal(false);
    setSolutionRevealed(false);
    setVerifyFeedback(null);
  };

  const handleSelectLesson = (id: string) => {
    setSelectedLessonId(id);
    resetLessonUi();
  };

  const handleSelectLang = (lang: LanguageId) => {
    setActiveLang(lang);
    resetLessonUi();
  };

  const handleVerifyUserCode = async () => {
    setVerifying(true);
    setVerifyFeedback(null);
    const res = await onRunVerification(
      lesson.id,
      activeLang,
      currentCode,
      lesson.sampleStdin ?? '',
      lesson.expectedOutputContains ?? []
    );
    setVerifyFeedback({ ...res, lang: activeLang });
    setVerifying(false);
  };

  const handleOpenBookPasteInIde = () => {
    if (!bookPasteRaw.trim()) return;
    const { code, detectedLanguage } = cleanBookPastedCode(bookPasteRaw);
    const ext = LANGUAGES[detectedLanguage].extension;
    const cleanBase = bookFileName.trim().replace(/[^a-zA-Z0-9_-]+/g, '_') || 'exercicio_livro';
    const finalName = cleanBase.endsWith(ext) ? cleanBase : `${cleanBase}${ext}`;
    onLoadCodeInIde(detectedLanguage, finalName, code);
  };

  return (
    <div className="scroll-view">
      <div className="container-xl">
        <div className="section-header">
          <div>
            <h1 className="section-title" style={{ fontSize: '1.35rem' }}>
              <BookOpen size={20} color="var(--lab-amber)" /> Laboratorio de Aprendizagem do Theodoro
            </h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Missoes passo a passo sem entregar a resposta de cara, com dicas progressivas, jogo do Theodoro e suporte ao livro!
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${subMode === 'lesson' ? 'btn-primary' : ''}`}
              onClick={() => setSubMode('lesson')}
            >
              <Award size={14} /> Missoes ({LEARNING_LESSONS.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${subMode === 'book' ? 'btn-primary' : ''}`}
              onClick={() => setSubMode('book')}
            >
              <BookOpen size={14} /> Companheiro do Livro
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
              <Sparkles size={14} /> Jogos & Demos
            </button>
          </div>
        </div>

        {subMode === 'book' ? (
          <div className="panel-card" style={{ gap: 16 }}>
            <div>
              <span className="pill-tag" style={{ marginBottom: 8 }}>
                Companheiro Oficial de Estudo • BASIC! (Android/PC) &amp; Python
              </span>
              <h2 style={{ fontSize: '1.22rem', fontWeight: 850 }}>
                Testar Codigos de &quot;Meu Primeiro Livro de Programacao&quot;
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 6, lineHeight: 1.55 }}>
                Por respeito aos direitos autorais do livro, os codigos completos da obra ficam na pagina oficial do autor.
                Aqui voce pode abrir a pagina oficial, copiar qualquer exercicio (em <strong>BASIC!</strong> ou <strong>Python</strong>) e colar abaixo: o laboratorio limpa automaticamente aspas curvas (<code>“ ”</code>), corrige pontinhos de indentacao do Python (<code>..</code>), detecta a linguagem e abre pronto para executar!
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a
                href={BOOK_COMPANION_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={15} /> Abrir Pagina Oficial dos Codigos do Livro
              </a>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  handleSelectLesson('lesson_04_theodoro_cave');
                  setSubMode('lesson');
                }}
              >
                <Sparkles size={15} /> Ir para o Jogo do Theodoro (Caverna do Tesouro)
              </button>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <strong style={{ fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Wand2 size={15} color="var(--lab-sky)" /> Colar Codigo do Livro (Limpeza Inteligente)
              </strong>
              <input
                type="text"
                className="text-input"
                value={bookFileName}
                onChange={(e) => setBookFileName(e.target.value)}
                placeholder="Nome do arquivo (ex: celular_falante)"
              />
              <textarea
                rows={8}
                className="text-input"
                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', resize: 'vertical' }}
                value={bookPasteRaw}
                onChange={(e) => setBookPasteRaw(e.target.value)}
                placeholder={
                  'Cole aqui qualquer codigo em BASIC! ou Python do livro...\nExemplo:\ntts.init\ntts.speak “Ola, Theodoro!”\ntts.stop'
                }
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {bookPasteRaw.trim()
                    ? `Linguagem detectada: ${LANGUAGES[cleanBookPastedCode(bookPasteRaw).detectedLanguage].name}`
                    : 'Detecta automaticamente BASIC (RFO Android/PC) ou Python 3'}
                </span>
                <button
                  type="button"
                  className="btn btn-run"
                  disabled={!bookPasteRaw.trim()}
                  onClick={handleOpenBookPasteInIde}
                >
                  <Code2 size={15} /> Limpar e Abrir na IDE
                </button>
              </div>
            </div>
          </div>
        ) : subMode === 'demos' ? (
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
            <div className="panel-card" style={{ maxHeight: '76vh', overflowY: 'auto' }}>
              <div style={{ fontWeight: 800, fontSize: '0.9rem', display: 'flex', justifyContent: 'space-between' }}>
                <span>Trilha de Missoes</span>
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
                    onClick={() => handleSelectLesson(item.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: '0.84rem' }}>{item.title}</strong>
                      {done && <CheckCircle2 size={15} color="#10b981" style={{ flexShrink: 0 }} />}
                    </div>
                    <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {item.level} • {item.bookTopic ?? item.category}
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
                    {lesson.level} • {lesson.bookTopic ?? lesson.category}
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
                    <CheckCircle2 size={13} /> Missao Concluida!
                  </span>
                )}
              </div>

              {/* Explicacao amigavel para criancas de 8 anos */}
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.9rem',
                  lineHeight: 1.6,
                }}
              >
                <strong style={{ display: 'block', marginBottom: 4, color: 'var(--lab-sky)' }}>
                  Entenda a Ideia:
                </strong>
                {lesson.conceptExplanation}
              </div>

              {/* Mini Glossario Visual de Comandos */}
              {lesson.commandGlossary.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
                  {lesson.commandGlossary.map((item) => (
                    <div
                      key={item.cmd}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 9,
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '0.78rem',
                      }}
                    >
                      <code style={{ color: 'var(--lab-amber)', fontFamily: 'var(--font-mono)', fontWeight: 800 }}>
                        {item.cmd}
                      </code>
                      <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{item.desc}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Desafio Pratico */}
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  fontSize: '0.9rem',
                  lineHeight: 1.5,
                }}
              >
                <strong style={{ display: 'block', marginBottom: 4, color: 'var(--lab-amber)' }}>
                  Sua Missao:
                </strong>
                {lesson.challengePrompt}
                {lesson.sampleStdin && (
                  <div style={{ marginTop: 6, fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }}>
                    Entradas usadas no teste automatico: <strong>{lesson.sampleStdin.replace(/\n/g, ' → ')}</strong>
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
                        onClick={() => handleSelectLang(lang.id)}
                      >
                        {lang.name}
                      </button>
                    ))}
                  </div>

                  {/* Editor Interativo (Codigo Inicial SEM spoiler da resposta!) */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--lab-sky)' }}>
                        Seu Codigo ({LANGUAGES[activeLang].name}) — edite aqui para resolver a missao:
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          setDrafts((prev) => ({ ...prev, [draftKey]: lesson.starterCode[activeLang] }));
                          setVerifyFeedback(null);
                        }}
                        title="Voltar ao codigo inicial"
                      >
                        <RotateCcw size={12} /> Reiniciar Codigo
                      </button>
                    </div>
                    <textarea
                      aria-label="Editor do exercicio"
                      rows={11}
                      className="text-input"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.84rem',
                        lineHeight: 1.5,
                        background: '#060a13',
                        color: '#f1f5f9',
                        resize: 'vertical',
                      }}
                      value={currentCode}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [draftKey]: e.target.value }))
                      }
                      spellCheck={false}
                    />
                  </div>

                  {/* Acoes Principais: Testar Meu Codigo + Abrir na IDE */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-run"
                      disabled={verifying}
                      onClick={handleVerifyUserCode}
                    >
                      <Play size={15} />
                      {verifying ? 'Testando seu codigo...' : `Testar Meu Codigo (${LANGUAGES[activeLang].name})`}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() =>
                        onLoadCodeInIde(
                          activeLang,
                          `${lesson.id}${LANGUAGES[activeLang].extension}`,
                          currentCode,
                          lesson.sampleStdin
                        )
                      }
                    >
                      <Code2 size={15} /> Abrir na IDE Completa
                    </button>
                  </div>

                  {/* Feedback do Teste */}
                  {verifyFeedback && (
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: `1px solid ${verifyFeedback.passed ? '#10b981' : '#f59e0b'}`,
                        background: verifyFeedback.passed
                          ? 'rgba(16, 185, 129, 0.12)'
                          : 'rgba(245, 158, 11, 0.12)',
                      }}
                    >
                      <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        {verifyFeedback.passed ? (
                          <>
                            <CheckCircle2 size={16} color="#10b981" /> Parabens!! Missao concluida em{' '}
                            {LANGUAGES[verifyFeedback.lang].name} ({verifyFeedback.durationMs} ms)!
                          </>
                        ) : (
                          <>
                            <AlertCircle size={16} color="#f59e0b" /> Quase la! Veja o que seu programa mostrou e tente ajustar (ou use uma dica abaixo):
                          </>
                        )}
                      </div>
                      <pre className="code-preview" style={{ margin: 0, fontSize: '0.78rem' }}>
                        {verifyFeedback.output || '(nenhuma saida impressa ainda)'}
                      </pre>
                    </div>
                  )}

                  {/* Dicas Progressivas & Resposta Oculta (Anti-Spoiler) */}
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      {hintsShown < lesson.hints.length && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setHintsShown((h) => h + 1)}
                        >
                          <Lightbulb size={14} color="#fbbf24" />
                          Ver Dica {hintsShown + 1} de {lesson.hints.length}
                        </button>
                      )}

                      {!solutionRevealed && !confirmReveal && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setConfirmReveal(true)}
                        >
                          <Eye size={14} /> Preciso de ajuda: Ver Resposta
                        </button>
                      )}

                      {solutionRevealed && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setSolutionRevealed(false);
                            setConfirmReveal(false);
                          }}
                        >
                          <EyeOff size={14} /> Esconder Resposta
                        </button>
                      )}
                    </div>

                    {hintsShown > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {lesson.hints.slice(0, hintsShown).map((hint, idx) => (
                          <div
                            key={idx}
                            style={{
                              padding: '8px 10px',
                              borderRadius: 8,
                              background: 'rgba(251, 191, 36, 0.1)',
                              border: '1px solid rgba(251, 191, 36, 0.35)',
                              fontSize: '0.82rem',
                            }}
                          >
                            {hint}
                          </div>
                        ))}
                      </div>
                    )}

                    {confirmReveal && !solutionRevealed && (
                      <div
                        style={{
                          padding: 10,
                          borderRadius: 8,
                          background: 'rgba(56, 189, 248, 0.1)',
                          border: '1px solid rgba(56, 189, 248, 0.35)',
                          fontSize: '0.82rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>
                          Tentar resolver antes deixa seu cerebro super forte! Quer mesmo revelar a resposta agora?
                        </span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setSolutionRevealed(true);
                              setConfirmReveal(false);
                            }}
                          >
                            Sim, mostrar resposta
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setConfirmReveal(false)}
                          >
                            Vou tentar mais!
                          </button>
                        </div>
                      </div>
                    )}

                    {solutionRevealed && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: '0.8rem', color: '#10b981' }}>
                            Resposta de Referencia ({LANGUAGES[activeLang].name}):
                          </strong>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() =>
                              setDrafts((prev) => ({ ...prev, [draftKey]: lesson.solutions[activeLang] }))
                            }
                          >
                            Copiar resposta para o meu editor
                          </button>
                        </div>
                        <pre className="code-preview" style={{ margin: 0 }}>
                          {lesson.solutions[activeLang].trim()}
                        </pre>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Modo Comparador: mostra as solucoes de referencia lado a lado para estudar diferencas entre linguagens.
                  </div>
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

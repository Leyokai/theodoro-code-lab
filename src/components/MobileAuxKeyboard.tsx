import { Search, Undo2, Redo2 } from 'lucide-react';
import { LANGUAGES } from '../data/languages';
import type { LanguageId } from '../types/lab';

interface MobileAuxKeyboardProps {
  language: LanguageId;
  onInsert: (snippet: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSearch: () => void;
}

export function MobileAuxKeyboard({
  language,
  onInsert,
  onUndo,
  onRedo,
  onSearch,
}: MobileAuxKeyboardProps) {
  const keys = LANGUAGES[language].auxKeys;

  return (
    <div className="aux-keyboard" role="toolbar" aria-label="Teclado auxiliar de programacao">
      <button type="button" className="aux-key" onClick={() => onInsert('  ')} title="Indentar (Tab)">
        TAB
      </button>
      <button type="button" className="aux-key" onClick={onUndo} title="Desfazer">
        <Undo2 size={14} />
      </button>
      <button type="button" className="aux-key" onClick={onRedo} title="Refazer">
        <Redo2 size={14} />
      </button>
      <button type="button" className="aux-key" onClick={onSearch} title="Buscar e substituir">
        <Search size={14} />
      </button>
      {keys.map((key) => (
        <button
          key={key}
          type="button"
          className="aux-key"
          onClick={() => onInsert(key)}
          title={`Inserir ${key}`}
        >
          {key.trim()}
        </button>
      ))}
    </div>
  );
}

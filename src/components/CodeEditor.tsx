import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { EditorState, Compartment } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  rectangularSelection,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  undo,
  redo,
} from '@codemirror/commands';
import {
  bracketMatching,
  indentOnInput,
  foldGutter,
  foldKeymap,
  syntaxHighlighting,
  defaultHighlightStyle,
  StreamLanguage,
} from '@codemirror/language';
import { autocompletion, completionKeymap, closeBrackets, closeBracketsKeymap, type CompletionContext } from '@codemirror/autocomplete';
import { searchKeymap, openSearchPanel, highlightSelectionMatches } from '@codemirror/search';
import { linter, lintGutter, type Diagnostic as CmDiagnostic } from '@codemirror/lint';
import { oneDark } from '@codemirror/theme-one-dark';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { java } from '@codemirror/lang-java';
import { cpp } from '@codemirror/lang-cpp';
import type { Diagnostic, LanguageId, ThemeMode } from '../types/lab';

export interface CodeEditorHandle {
  insertSnippet: (text: string) => void;
  triggerUndo: () => void;
  triggerRedo: () => void;
  openSearch: () => void;
  focus: () => void;
}

interface CodeEditorProps {
  value: string;
  language: LanguageId;
  theme: ThemeMode;
  diagnostics: Diagnostic[];
  onChange: (nextValue: string) => void;
  onCursorChange?: (line: number, col: number) => void;
  onRunShortcut?: () => void;
}

const BASIC_KEYWORDS = new Set([
  'PRINT', 'INPUT', 'LET', 'DIM', 'IF', 'THEN', 'ELSE', 'ELSEIF', 'ENDIF', 'END',
  'FOR', 'TO', 'STEP', 'NEXT', 'WHILE', 'WEND', 'REPEAT', 'DO', 'LOOP', 'UNTIL', 'SELECT',
  'CASE', 'SUB', 'FUNCTION', 'FN.DEF', 'FN.END', 'FN.RTN', 'RETURN', 'GOSUB', 'GOTO',
  'REM', 'AND', 'OR', 'NOT', 'MOD', 'TRUE', 'FALSE', 'EXIT', 'SWAP', 'CONST', 'AS',
  'INTEGER', 'STRING', 'DOUBLE', 'PAUSE', 'CLS', 'TONE', 'VIBRATE', 'POPUP', 'WAKELOCK',
  'HOME', 'INKEY$', 'KB.SHOW', 'TTS.INIT', 'TTS.SPEAK', 'TTS.STOP', 'DIALOG.MESSAGE',
  'CLIPBOARD.PUT', 'ARRAY.LENGTH', 'GR.OPEN', 'GR.COLOR', 'GR.SET.STROKE', 'GR.ORIENTATION',
  'GR.SCREEN', 'GR.POINT', 'GR.CIRCLE', 'GR.LINE', 'GR.RECT', 'GR.TEXT.DRAW', 'GR.TEXT.SIZE',
  'GR.HIDE', 'GR.SHOW', 'GR.TOUCH', 'GR.RENDER', 'GR.CLS', 'GR.CLOSE', 'SENSORS.LIST',
  'SENSORS.OPEN', 'SENSORS.READ', 'SENSORS.CLOSE', 'GPS.OPEN', 'GPS.LATITUDE', 'GPS.LONGITUDE',
  'GPS.SPEED', 'GPS.CLOSE', 'SMS.SEND', 'SMS.RCV.INIT', 'SMS.RCV.NEXT', 'PHONE.CALL',
]);

const BASIC_BUILTINS = new Set([
  'LEN', 'LEFT$', 'RIGHT$', 'MID$', 'UCASE$', 'UPPER$', 'LCASE$', 'LOWER$', 'TRIM$',
  'STR$', 'VAL', 'ASC', 'ASCII', 'CHR$', 'ENCODE$', 'DECODE$', 'INSTR', 'IS_IN',
  'ABS', 'INT', 'FLOOR', 'CEIL', 'FIX', 'SQR', 'SQRT', 'SIN', 'COS', 'TAN', 'LOG',
  'EXP', 'RND', 'CLOCK', 'POW', 'MIN', 'MAX', 'ROUND', 'TAB',
]);

const basicStreamLanguage = StreamLanguage.define({
  token(stream) {
    if (stream.eatSpace()) return null;
    if (stream.match(/^'.*/)) return 'comment';
    if (stream.match(/^%.*/)) return 'comment';
    if (stream.match(/^!!.*/)) return 'comment';
    if (stream.match(/^REM\b.*/i)) return 'comment';
    if (stream.match(/^["\u201C](?:[^"\u201D\\]|\\.)*["\u201D]?/)) return 'string';
    if (stream.match(/^\d+(\.\d+)?/)) return 'number';
    if (stream.match(/^[A-Za-z_][A-Za-z0-9_.]*\$?/)) {
      const word = stream.current().toUpperCase();
      if (BASIC_KEYWORDS.has(word)) return 'keyword';
      if (BASIC_BUILTINS.has(word)) return 'variableName.standard';
      return 'variableName';
    }
    if (stream.match(/^(<=|>=|<>|!=|&&|\|\||[+\-*/^=<>&|!(),;:\[\]])/)) return 'operator';
    stream.next();
    return null;
  },
});

const BASIC_COMPLETIONS = [
  ...Array.from(BASIC_KEYWORDS).map((k) => ({ label: k, type: 'keyword' })),
  ...Array.from(BASIC_BUILTINS).map((b) => ({ label: `${b}(`, type: 'function', info: 'Funcao nativa BASIC' })),
  { label: 'tts.init\ntts.speak "Ola, Theodoro!"\ntts.stop', displayLabel: 'tts.init / tts.speak', type: 'snippet' },
  { label: 'gr.open 255, 0, 0, 0\ngr.color 255, 255, 255, 255\ngr.render', displayLabel: 'gr.open ... gr.render', type: 'snippet' },
  { label: 'do\n  \nuntil 0', displayLabel: 'do ... until 0 (RFO)', type: 'snippet' },
  { label: 'FOR i = 1 TO 10\n  PRINT i\nNEXT i', displayLabel: 'FOR ... NEXT', type: 'snippet' },
  { label: 'IF condicao THEN\n  PRINT "OK"\nEND IF', displayLabel: 'IF ... END IF', type: 'snippet' },
  { label: 'FUNCTION Nome(x)\n  Nome = x\nEND FUNCTION', displayLabel: 'FUNCTION ... END FUNCTION', type: 'snippet' },
];

const EXTRA_COMPLETIONS: Record<LanguageId, Array<{ label: string; type: string; info?: string }>> = {
  basic: BASIC_COMPLETIONS,
  python: [
    { label: 'print(', type: 'function', info: 'Imprime no console' },
    { label: 'input(', type: 'function', info: 'Le linha do console' },
    { label: 'range(', type: 'function' },
    { label: 'len(', type: 'function' },
    { label: 'def ', type: 'keyword' },
    { label: 'return ', type: 'keyword' },
    { label: 'enumerate(', type: 'function' },
    { label: 'isinstance(', type: 'function' },
  ],
  javascript: [
    { label: 'console.log(', type: 'function', info: 'Imprime no console' },
    { label: 'input(', type: 'function', info: 'Le entrada interativa' },
    { label: 'function ', type: 'keyword' },
    { label: 'const ', type: 'keyword' },
    { label: 'Array.from(', type: 'function' },
    { label: 'Math.sqrt(', type: 'function' },
  ],
  java: [
    { label: 'System.out.println(', type: 'function', info: 'Imprime linha no console' },
    { label: 'System.out.print(', type: 'function' },
    { label: 'Scanner sc = new Scanner(System.in);', type: 'snippet' },
    { label: 'public static void main(String[] args)', type: 'snippet' },
    { label: 'ArrayList', type: 'class' },
  ],
  c: [
    { label: '#include <stdio.h>', type: 'keyword' },
    { label: '#include <math.h>', type: 'keyword' },
    { label: 'printf("\\n");', type: 'function' },
    { label: 'scanf("%d", &x);', type: 'function' },
    { label: 'int main() {\n    return 0;\n}', type: 'snippet' },
  ],
  cpp: [
    { label: '#include <iostream>', type: 'keyword' },
    { label: 'using namespace std;', type: 'keyword' },
    { label: 'cout <<  << endl;', type: 'snippet' },
    { label: 'cin >> ', type: 'snippet' },
    { label: 'int main() {\n    return 0;\n}', type: 'snippet' },
  ],
};

function getLanguageExtension(language: LanguageId) {
  switch (language) {
    case 'basic':
      return basicStreamLanguage;
    case 'python':
      return python();
    case 'javascript':
      return javascript();
    case 'java':
      return java();
    case 'c':
    case 'cpp':
      return cpp();
  }
}

function makeCompletionSource(language: LanguageId) {
  return (context: CompletionContext) => {
    const word = context.matchBefore(/[\w#.$]+/);
    if (!word || (word.from === word.to && !context.explicit)) return null;
    return {
      from: word.from,
      options: EXTRA_COMPLETIONS[language] ?? [],
    };
  };
}

const lightEditorTheme = EditorView.theme({
  '&': {
    backgroundColor: '#ffffff',
    color: '#0f172a',
  },
  '.cm-gutters': {
    backgroundColor: '#f8fafc',
    color: '#64748b',
    borderRight: '1px solid #e2e8f0',
  },
  '.cm-activeLine': {
    backgroundColor: 'rgba(29, 78, 216, 0.06)',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'rgba(29, 78, 216, 0.1)',
    color: '#1e3a8a',
    fontWeight: '700',
  },
});

const darkLabOverrides = EditorView.theme(
  {
    '&': {
      backgroundColor: '#070b14',
      color: '#e2e8f0',
    },
    '.cm-gutters': {
      backgroundColor: '#0b1120',
      color: '#64748b',
      borderRight: '1px solid rgba(148, 163, 184, 0.14)',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(56, 189, 248, 0.08)',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(56, 189, 248, 0.14)',
      color: '#38bdf8',
      fontWeight: '700',
    },
  },
  { dark: true }
);

export const CodeEditor = forwardRef<CodeEditorHandle, CodeEditorProps>(function CodeEditor(
  { value, language, theme, diagnostics, onChange, onCursorChange, onRunShortcut },
  ref
) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const langCompartment = useRef(new Compartment());
  const themeCompartment = useRef(new Compartment());
  const lintCompartment = useRef(new Compartment());
  const completionCompartment = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const onRunRef = useRef(onRunShortcut);

  onChangeRef.current = onChange;
  onCursorRef.current = onCursorChange;
  onRunRef.current = onRunShortcut;

  useImperativeHandle(ref, () => ({
    insertSnippet(snippet: string) {
      const view = viewRef.current;
      if (!view) return;
      const { from, to } = view.state.selection.main;
      const pairOffset = snippet === '()' || snippet === '{}' || snippet === '[]' || snippet === '""' ? 1 : snippet.endsWith('()') ? 1 : 0;
      const nextCursor = from + snippet.length - pairOffset;
      view.dispatch({
        changes: { from, to, insert: snippet },
        selection: { anchor: nextCursor },
      });
      view.focus();
    },
    triggerUndo() {
      if (viewRef.current) {
        undo(viewRef.current);
        viewRef.current.focus();
      }
    },
    triggerRedo() {
      if (viewRef.current) {
        redo(viewRef.current);
        viewRef.current.focus();
      }
    },
    openSearch() {
      if (viewRef.current) {
        openSearchPanel(viewRef.current);
        viewRef.current.focus();
      }
    },
    focus() {
      viewRef.current?.focus();
    },
  }));

  useEffect(() => {
    if (!hostRef.current) return;

    const runShortcutKeymap = keymap.of([
      {
        key: 'Mod-Enter',
        run: () => {
          onRunRef.current?.();
          return true;
        },
      },
    ]);

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        foldGutter(),
        drawSelection(),
        rectangularSelection(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        highlightSelectionMatches(),
        lintGutter(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        langCompartment.current.of(getLanguageExtension(language)),
        completionCompartment.current.of(
          autocompletion({ override: [makeCompletionSource(language)] })
        ),
        themeCompartment.current.of(theme === 'dark' ? [oneDark, darkLabOverrides] : lightEditorTheme),
        lintCompartment.current.of(linter(() => [])),
        runShortcutKeymap,
        keymap.of([
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...searchKeymap,
          ...historyKeymap,
          ...foldKeymap,
          ...completionKeymap,
          indentWithTab,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
          if (update.selectionSet || update.docChanged) {
            const head = update.state.selection.main.head;
            const lineInfo = update.state.doc.lineAt(head);
            onCursorRef.current?.(lineInfo.number, head - lineInfo.from + 1);
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: hostRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: [
        langCompartment.current.reconfigure(getLanguageExtension(language)),
        completionCompartment.current.reconfigure(
          autocompletion({ override: [makeCompletionSource(language)] })
        ),
      ],
    });
  }, [language]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartment.current.reconfigure(
        theme === 'dark' ? [oneDark, darkLabOverrides] : lightEditorTheme
      ),
    });
  }, [theme]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const cmDiags = (editorView: EditorView): CmDiagnostic[] => {
      const doc = editorView.state.doc;
      return diagnostics.map((d) => {
        const lineNum = Math.min(Math.max(1, d.line || 1), doc.lines);
        const lineObj = doc.line(lineNum);
        const from = Math.min(lineObj.from + Math.max(0, (d.column || 1) - 1), lineObj.to);
        const to = Math.min(Math.max(from + 1, lineObj.to), doc.length);
        return {
          from,
          to: to >= from ? to : from,
          severity: d.severity,
          message: d.message,
        };
      });
    };
    view.dispatch({
      effects: lintCompartment.current.reconfigure(linter(cmDiags, { delay: 60 })),
    });
  }, [diagnostics]);

  return <div ref={hostRef} className="editor-host" aria-label="Editor de Codigo" />;
});

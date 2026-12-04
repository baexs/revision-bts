// Point d'entrée du bundle de l'éditeur (CodeMirror 6, licence MIT).
// Construit par scripts/build-lab.js → lab/cm.js (expose window.LabCM).
import { EditorView, basicSetup } from 'codemirror';
import { keymap } from '@codemirror/view';
import { EditorState, Compartment } from '@codemirror/state';
import { indentWithTab } from '@codemirror/commands';
import { StreamLanguage } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { sql, SQLite } from '@codemirror/lang-sql';
import { cpp } from '@codemirror/lang-cpp';
import { shell } from '@codemirror/legacy-modes/mode/shell';
import { oneDark } from '@codemirror/theme-one-dark';

const LANGS = {
  python: () => python(),
  sql: () => sql({ dialect: SQLite, upperCaseKeywords: true }),
  cpp: () => cpp(),
  c: () => cpp(),
  bash: () => StreamLanguage.define(shell),
  text: () => [],
};

// Crée un éditeur. opts : { parent, doc, lang, onChange, onRun, readOnly }
function create(opts) {
  const lang = new Compartment();
  const ro = new Compartment();
  const extensions = [
    basicSetup,
    keymap.of([
      indentWithTab,
      { key: 'Mod-Enter', run: () => { opts.onRun && opts.onRun(); return true; } },
      { key: 'Shift-Enter', run: () => { opts.onRun && opts.onRun(); return true; } },
    ]),
    oneDark,
    lang.of((LANGS[opts.lang] || LANGS.text)()),
    ro.of(EditorState.readOnly.of(!!opts.readOnly)),
    EditorView.lineWrapping,
    EditorView.theme({
      '&': { height: '100%', fontSize: '14px', backgroundColor: 'transparent' },
      '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.55' },
      '.cm-gutters': { backgroundColor: 'transparent', borderRight: '1px solid rgba(255,255,255,.08)' },
      '.cm-content': { paddingBottom: '40px' },
    }),
    EditorView.updateListener.of((u) => { if (u.docChanged && opts.onChange) opts.onChange(u.state.doc.toString()); }),
  ];
  const view = new EditorView({ parent: opts.parent, state: EditorState.create({ doc: opts.doc || '', extensions }) });
  return {
    view,
    get: () => view.state.doc.toString(),
    set: (text) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text || '' } }),
    setLang: (l) => view.dispatch({ effects: lang.reconfigure((LANGS[l] || LANGS.text)()) }),
    setReadOnly: (b) => view.dispatch({ effects: ro.reconfigure(EditorState.readOnly.of(!!b)) }),
    focus: () => view.focus(),
    // place le curseur sur une ligne (erreur de compilation)
    goto: (line) => {
      const n = Math.max(1, Math.min(line, view.state.doc.lines));
      const pos = view.state.doc.line(n).from;
      view.dispatch({ selection: { anchor: pos }, scrollIntoView: true });
      view.focus();
    },
    destroy: () => view.destroy(),
  };
}

window.LabCM = { create, langs: Object.keys(LANGS) };

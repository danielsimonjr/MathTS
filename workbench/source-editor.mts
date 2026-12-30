import type { Cell } from '@danielsimonjr/mathts-workbook';
import {
  createEditor,
  MarkerSeverity,
  Range,
  setModelMarkers,
  type CodeEditor,
} from '@danielsimonjr/fourjs-ui/editor';
import { ArrowDown, ArrowUp, Braces, Command, Search, Settings2, WandSparkles } from 'lucide';
import { action, el } from './controls.mjs';
import { installEditorClipboard } from './editor-clipboard.mjs';
import { installEditorTouch } from './editor-touch.mjs';
import { createMathTSLanguages, MATHTS_LANGUAGE } from './mathts-language.mjs';
import { renderCell } from './typeset.mjs';
import type { Sheet } from './model.mjs';

type OffsetRange = [number, number];

interface SourceActions {
  move(id: string): void;
  settings(): void;
  change(): void;
  command(id: string): void;
}

/** One live FourJS editor for the selected cell. Sheet owns the undo history and execution. */
export class SourceEditor {
  readonly id: string;
  readonly result = el('button');
  private readonly editor: CodeEditor;
  private readonly languages;
  private readonly observer: ResizeObserver;
  private readonly preview = el('div', '', 'math-display');
  private stopPreview?: () => void;
  private stopTouch?: () => void;
  private error?: string;

  constructor(
    target: HTMLElement,
    cell: Cell,
    sheet: Sheet,
    actions: SourceActions,
    selection?: OffsetRange
  ) {
    const { id, type } = cell;
    this.id = id;
    const cells = sheet.workbook.cells;
    const index = cells.indexOf(cell);
    const header = el('div', '', 'source-header');
    const previous = action('Previous cell', () => actions.move(cells[index - 1].id), '', ArrowUp);
    const next = action('Next cell', () => actions.move(cells[index + 1].id), '', ArrowDown);
    previous.disabled = index === 0;
    next.disabled = index === cells.length - 1;
    const name = action('Cell settings for ' + id, actions.settings, 'source-title', Settings2);
    name.append(el('strong', id));
    const info = el('span', type + '  ·  ' + (index + 1) + ' of ' + cells.length);
    header.append(previous, next, name, info, el('div', '', 'spacer'));
    const host = el('div', '', 'code-surface');
    const pos = el('span', 'Ln 1, Col 1');
    const status = el('div', '', 'source-status');
    const label = el(
      'span',
      cell.dependsOn?.length ? 'Inputs  ·  ' + cell.dependsOn.join(', ') : 'No cell inputs'
    );
    label.title = label.textContent ?? '';
    status.append(label, el('div', '', 'spacer'), pos);
    const output = el('div', '', 'source-output');
    this.result.type = 'button';
    output.append(this.preview, this.result);
    target.replaceChildren(header, host, status, output);

    this.languages = createMathTSLanguages(() => cell.dependsOn ?? []);
    this.editor = createEditor(
      host,
      {
        value: cell.content,
        language:
          type === 'markdown' ? 'markdown' : type === 'visualization' ? 'json' : MATHTS_LANGUAGE,
        theme: 'vs',
        ariaLabel: id + ' source',
        minimap: { enabled: false },
        fontFamily: '"DejaVu Sans Mono", Consolas, monospace',
        fontSize: 16,
        lineHeight: 26,
        lineNumbersMinChars: 3,
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        tabSize: 2,
      },
      { languages: this.languages }
    );
    const editor = this.editor;
    installEditorClipboard(editor, label);
    const input = editor.domRenderer?.getInputElement();
    if (input instanceof HTMLTextAreaElement)
      this.stopTouch = installEditorTouch(editor, host, input);
    // Palette actions must travel through the same history as the toolbar and shortcuts.
    for (const [id, label] of Object.entries({
      undo: 'Undo',
      redo: 'Redo',
      'run-cell': 'Run cell',
      'run-all': 'Run all',
      'notebook-mode': 'Show notebook',
      'viz-toggle': 'Toggle graph',
      add: 'Add cell',
      save: 'Save workbook',
    })) {
      editor.addAction({
        id,
        label,
        run: () => actions.command(id),
      });
    }
    const layout = () => editor.layout({ width: host.clientWidth, height: host.clientHeight });
    this.observer = new ResizeObserver(layout);
    this.observer.observe(host);
    layout();
    const tool = (title: string, command: string, shape: typeof Search) =>
      action(
        title,
        () => {
          editor.focus();
          editor.trigger('workbench', command);
        },
        '',
        shape
      );
    const suggest = tool('Suggest (Ctrl+Space)', 'editor.action.triggerSuggest', WandSparkles);
    const find = tool('Find (Ctrl+F)', 'actions.find', Search);
    const replace = tool('Replace (Ctrl+H)', 'editor.action.startFindReplaceAction', Braces);
    const commands = tool('Command palette (F1)', 'editor.action.quickCommand', Command);
    header.append(suggest, find, replace, commands);
    // Tab indents inside the code editor. F6 returns keyboard users to the tool strip.
    host.addEventListener('keydown', (event) => {
      if (event.key !== 'F6' || event.isComposing) return;
      event.preventDefault();
      find.focus();
    });
    host.setAttribute('aria-description', 'Press F6 to focus source tools.');
    editor.onDidChangeCursorPosition(({ position }) => {
      pos.textContent = 'Ln ' + position.lineNumber + ', Col ' + position.column;
    });
    editor.onDidBlurEditorText(() => sheet.endEdit());
    editor.onDidChangeModelContent(() => {
      const content = editor.getValue();
      sheet.edit(id, content);
      this.present({ ...cell, content });
      actions.change();
    });
    this.present(cell);
    this.select(selection ?? [cell.content.length, cell.content.length]);
  }

  private present(cell: Cell) {
    this.stopPreview?.();
    // Source already shows the full program. Preview the formula below any introductory notes.
    const content =
      cell.type === 'code' ? cell.content.replace(/^(?:[ \t]*#[^\n]*\n)+/, '') : cell.content;
    this.stopPreview = renderCell(this.preview, { ...cell, content }, 'Result');
  }

  /** Reflect the last run only. A partially typed expression is not an execution error. */
  diagnostic(error?: string) {
    if (this.error === error) return;
    this.error = error;
    const model = this.editor.getModel()!;
    setModelMarkers(
      model,
      'workbook',
      error
        ? [
            {
              startLineNumber: 1,
              startColumn: 1,
              endLineNumber: 1,
              endColumn: model.getLineMaxColumn(1),
              severity: MarkerSeverity.Error,
              message: error,
            },
          ]
        : []
    );
  }

  focus() {
    this.editor.focus();
  }

  get content() {
    return this.editor.getValue();
  }

  selection(): OffsetRange {
    const selected = this.editor.getSelection()!;
    const model = this.editor.getModel()!;
    return [
      model.getOffsetAt(selected.getStartPosition()),
      model.getOffsetAt(selected.getEndPosition()),
    ];
  }

  private select([start, end]: OffsetRange) {
    const model = this.editor.getModel()!;
    this.editor.setSelection(
      Range.fromPositions(model.getPositionAt(start), model.getPositionAt(end))
    );
    this.editor.revealPosition(model.getPositionAt(end));
  }

  insert(source: string, start: number, end: number) {
    const [at] = this.selection();
    this.editor.executeEdits('workbench', [{ range: this.editor.getSelection()!, text: source }]);
    this.select([at + start, at + end]);
    this.focus();
  }

  dispose() {
    this.observer.disconnect();
    this.stopTouch?.();
    this.stopPreview?.();
    this.diagnostic();
    this.editor.dispose();
    this.languages.dispose();
  }
}

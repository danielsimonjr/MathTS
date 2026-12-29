import type { Cell } from '@danielsimonjr/mathts-workbook';
import { Ellipsis } from 'lucide';
import { action, dialog, el, explain, field, getControl, modal } from './controls.mjs';
import { displayResult, type Sheet } from './model.mjs';
import { SourceEditor } from './source-editor.mjs';
import { queueEquationPreview, renderCell } from './typeset.mjs';

const v1Types = ['code', 'test', 'data', 'equation', 'markdown', 'visualization'] as const;
const v2Types = [
  'code',
  'test',
  'data',
  'equation',
  'markdown',
  'visualization',
  'tensor',
  'import',
  'export',
] as const;

function availableTypes(sheet: Sheet): readonly Cell['type'][] {
  return sheet.isV2 ? v2Types : v1Types;
}

function highlight(pre: HTMLElement, source: string) {
  pre.replaceChildren();
  let cursor = 0;
  for (const match of source.matchAll(
    /\b(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?\b|\b[a-z_]\w*(?=\s*\()/gi
  )) {
    pre.append(
      source.slice(cursor, match.index),
      el('span', match[0], /^[a-z_]/i.test(match[0]) ? 'fn' : 'literal')
    );
    cursor = match.index + match[0].length;
  }
  pre.append(source.slice(cursor) + '\u200b');
}

function preview(source: string) {
  const details = el('pre', source);
  const state = el('p', 'Rendering equation locally…');
  state.role = 'status';
  dialog('Equation preview', [details, state]);
  void queueEquationPreview(source)
    .then((url) => {
      if (!state.isConnected) return;
      const image = el('img');
      image.className = 'equation';
      image.alt = source;
      image.src = url;
      state.replaceWith(image);
    })
    .catch((error) => {
      if (!state.isConnected) return;
      state.textContent = explain(error);
      state.className = 'error';
    });
}

function viewResult(id: string, value: string, durationMs?: number) {
  const message = el('p');
  message.role = 'status';
  const parts: HTMLElement[] = [el('pre', value)];
  if (durationMs !== undefined) {
    parts.push(el('p', `Evaluated in ${durationMs.toFixed(2)} ms`));
  }
  parts.push(
    message,
    action(
      'Copy result',
      async () => {
        try {
          await navigator.clipboard.writeText(value);
          message.textContent = 'Copied';
        } catch (error) {
          message.textContent = explain(error);
        }
      },
      'outline'
    )
  );
  dialog(id + ' · Result', parts);
}

function configure(sheet: Sheet, cell: Cell, refresh: () => void) {
  const name = el('input');
  name.value = cell.id;
  const type = el('select');
  for (const kind of new Set([...availableTypes(sheet), cell.type]))
    type.add(new Option(kind, kind));
  type.value = cell.type;
  const deps = el('input');
  deps.value = cell.dependsOn?.join(', ') ?? '';
  deps.placeholder = 'Comma-separated IDs';
  const tools = el('div', '', 'pair-tools');
  const index = sheet.workbook.cells.indexOf(cell);
  const up = action('Move up', () => change(() => sheet.move(cell.id, -1)));
  const down = action('Move down', () => change(() => sheet.move(cell.id, 1)));
  up.disabled = index === 0;
  down.disabled = index === sheet.workbook.cells.length - 1;
  const error = el('p', '', 'error');
  error.role = 'alert';
  error.hidden = true;
  function finish() {
    // Closing restores focus to the old row before the worksheet is redrawn.
    // Its focus handler must not select a renamed or deleted cell.
    const selected = sheet.selected;
    modal.close();
    sheet.selected = selected;
    refresh();
  }
  function change(apply: () => void) {
    try {
      apply();
      finish();
    } catch (e) {
      error.textContent = explain(e);
      error.hidden = false;
    }
  }
  tools.append(
    up,
    down,
    action('Delete cell', () => change(() => sheet.remove(cell.id)), 'danger')
  );
  const parts: HTMLElement[] = [
    field('Cell ID', name),
    field('Cell type', type),
    field('Depends on', deps),
    el(
      'p',
      'List each cell ID used in your expression. MathTS runs these cells first. Changing a cell ID leaves expression text unchanged.'
    ),
    tools,
    error,
  ];
  if (['equation', 'code', 'test'].includes(cell.type) && cell.content.trim()) {
    parts.push(action('Preview equation', () => preview(cell.content), 'outline'));
  }
  dialog('Cell settings', parts, () => {
    sheet.configure(cell.id, {
      id: name.value.trim(),
      type: type.value as Cell['type'],
      dependsOn: deps.value
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
    });
    finish();
  });
}

type Bookmark = { content: string; selection: [number, number] };
const bookmarks = new WeakMap<Sheet, Map<string, Bookmark>>();

/** Keep the source and notebook views on a single Sheet, with one active editing surface. */
export class WorksheetView {
  private readonly positions: Map<string, Bookmark>;
  private entries = new Map<
    string,
    { row: HTMLElement; input: HTMLTextAreaElement; result: HTMLButtonElement; dispose: () => void }
  >();
  private source?: SourceEditor;

  constructor(
    private sheet: Sheet,
    private update: () => void,
    private command: (id: string) => void,
    private showTiming: () => boolean = () => false,
    private sourceMode = false
  ) {
    this.positions = bookmarks.get(sheet) ?? new Map();
    bookmarks.set(sheet, this.positions);
  }

  get inSource() {
    return this.sourceMode;
  }

  history(command: 'undo' | 'redo') {
    this.sheet[command]();
    this.draw(true);
  }

  switchMode(source: boolean) {
    if (source === this.sourceMode) return this.focusCell(this.sheet.selected);
    this.sourceMode = source;
    this.draw(true);
  }

  focusCell(id: string) {
    if (!id) return getControl('rows').querySelector('button')?.focus();
    if (this.source) {
      if (this.sheet.selected === id) return this.source.focus();
      if (!this.sheet.workbook.cells.some((cell) => cell.id === id)) return;
      this.sheet.selected = id;
      return this.draw(true);
    }
    const entry = this.entries.get(id);
    entry?.input.focus();
    entry?.row.scrollIntoView({ block: 'nearest' });
  }

  dispose() {
    this.sheet.endEdit();
    if (this.source) {
      this.positions.set(this.source.id, {
        content: this.source.content,
        selection: this.source.selection(),
      });
    }
    for (const [id, { input }] of this.entries) {
      if (
        input.selectionStart ||
        input.selectionEnd ||
        this.positions.has(id) ||
        id === this.sheet.selected
      ) {
        this.positions.set(id, {
          content: input.value,
          selection: [input.selectionStart, input.selectionEnd],
        });
      }
    }
    this.source?.dispose();
    this.source = undefined;
    for (const entry of this.entries.values()) entry.dispose();
    this.entries.clear();
  }

  add() {
    dialog(
      'Add cell',
      availableTypes(this.sheet).map((kind) =>
        action(
          kind[0].toUpperCase() + kind.slice(1),
          () => {
            modal.close();
            this.sheet.add(kind);
            this.draw(true);
          },
          'choice'
        )
      )
    );
  }

  insert(source: string, start = source.length, end = start) {
    if (this.source) return this.source.insert(source, start, end);
    if (!this.entries.size) {
      this.sheet.add('code');
      this.draw();
    }
    const entry = this.entries.get(this.sheet.selected) ?? this.entries.values().next().value;
    if (!entry) return;
    const { input } = entry;
    const at = input.selectionStart;
    input.setRangeText(source, at, input.selectionEnd, 'end');
    input.dispatchEvent(new Event('input'));
    input.focus();
    input.setSelectionRange(at + start, at + end);
  }

  results() {
    const digits = Number(getControl<HTMLSelectElement>('precision').value);
    const timingEnabled = this.showTiming();
    for (const { id, content, type } of this.sheet.workbook.cells) {
      const button = this.source ? this.source.result : this.entries.get(id)?.result;
      if (!button || (this.source && id !== this.sheet.selected)) continue;
      const r = this.sheet.results.get(id);
      this.source?.diagnostic(this.sheet.stale.has(id) ? undefined : r?.error);
      const displayOnly = type === 'markdown' || type === 'visualization';
      const full = r?.error ?? (typeof r?.value === 'number' ? String(r.value) : r?.output);
      let text = full ?? '—';
      let style = full === undefined ? 'pending' : '';
      if (displayOnly && !r?.error) {
        text = '—';
        style = 'pending';
      } else if (this.sheet.stale.has(id)) {
        text = 'Stale';
        style = 'pending';
      } else if (type === 'test' && !r) {
        text = 'Not run';
      } else if (r?.status === 'error') {
        text = 'Error · ' + full;
        style = 'bad';
      } else if (r?.status === 'pass') {
        text = '✓ Passed';
        style = 'good';
      } else if (r?.status === 'fail') {
        text = 'Failed';
        style = 'bad';
      } else if (r) text = displayResult(r, digits) ?? text;
      const formula = type === 'equation' && !!content.trim();
      if (formula && !r?.error) text = 'Preview equation';
      if (timingEnabled && !displayOnly && !formula && r?.durationMs !== undefined) {
        text += ` (${r.durationMs.toFixed(1)} ms)`;
      }
      button.textContent = text;
      button.className = 'result ' + style;
      button.disabled = !formula && (full === undefined || (displayOnly && !r?.error));
      button.onclick = () =>
        formula ? preview(content) : viewResult(id, full ?? text, r?.durationMs);
      if (!button.disabled)
        button.title = formula ? 'Preview equation' : 'Inspect or copy the full result';
      else button.removeAttribute('title');
    }
  }

  draw(focus = false) {
    this.dispose();
    const rows = getControl('rows');
    const space = getControl('source-space');
    space.replaceChildren();
    rows.replaceChildren();
    const { cells } = this.sheet.workbook;
    // Content may have changed during undo, deletion or a rename before disposal.
    const contents = new Map(cells.map((cell) => [cell.id, cell.content]));
    for (const [id, mark] of this.positions) {
      if (contents.get(id) !== mark.content) this.positions.delete(id);
    }
    const active = cells.find((c) => c.id === this.sheet.selected);
    if (!active) this.sourceMode = false;
    rows.hidden = this.sourceMode;
    space.hidden = !this.sourceMode;
    getControl('notebook-mode').setAttribute('aria-pressed', String(!this.sourceMode));
    getControl('source-mode').setAttribute('aria-pressed', String(this.sourceMode));
    getControl<HTMLButtonElement>('source-mode').disabled = !active;
    if (this.sourceMode && active) {
      this.source = new SourceEditor(
        space,
        active,
        this.sheet,
        {
          move: (id) => this.focusCell(id),
          command: this.command,
          settings: () => {
            const cell = this.sheet.workbook.cells.find((c) => c.id === active.id);
            if (cell) configure(this.sheet, cell, () => this.draw(true));
          },
          change: () => {
            this.results();
            this.update();
          },
        },
        this.positions.get(active.id)?.selection
      );
      this.results();
      this.update();
      if (focus) this.source.focus();
      return;
    }
    if (!this.sheet.workbook.cells.length) {
      const add = action('Add your first cell', () => this.add(), 'outline empty');
      rows.append(add);
      if (focus) add.focus();
    }
    this.sheet.workbook.cells.forEach((cell, index) => {
      const id = cell.id;
      const row = el('div', '', 'row');
      row.dataset.id = id;
      row.classList.toggle('current', this.sheet.selected === id);
      const select = () => {
        if (this.sheet.selected === id) return;
        this.entries.get(this.sheet.selected)?.row.classList.remove('current');
        this.sheet.selected = id;
        row.classList.add('current');
        this.update();
      };
      row.addEventListener('focusin', select);
      row.onclick = select;
      const settings = () => {
        select();
        const target = this.sheet.workbook.cells.find((c) => c.id === id);
        if (target) configure(this.sheet, target, () => this.draw(true));
      };
      const name = action('Edit ' + id, settings, 'name');
      name.title = id + ' · ' + cell.type;
      const label = el('span');
      label.append(el('strong', id));
      if (cell.dependsOn?.length) label.append(el('small', 'Uses ' + cell.dependsOn.join(', ')));
      else if (cell.type !== 'code' && cell.type !== 'test') label.append(el('small', cell.type));
      const binding = el('span', ':=', 'binding');
      binding.setAttribute('aria-hidden', 'true');
      name.replaceChildren(label, binding);
      const editor = el('div', '', 'editor');
      const pre = el('pre');
      pre.setAttribute('aria-hidden', 'true');
      highlight(pre, cell.content);
      const input = el('textarea');
      input.setAttribute('aria-label', id + ' expression');
      input.value = cell.content;
      const mark = this.positions.get(id);
      if (mark) input.setSelectionRange(...mark.selection);
      input.spellcheck = false;
      input.placeholder = 'Enter ' + cell.type;
      input.onblur = () => this.sheet.endEdit();
      input.onscroll = () => {
        pre.scrollTop = input.scrollTop;
      };
      input.oninput = () => {
        this.sheet.edit(id, input.value);
        highlight(pre, input.value);
        dispose();
        dispose = renderCell(display, { ...cell, content: input.value });
        this.results();
        this.update();
      };
      const display = el('div', '', 'math-display');
      display.setAttribute('aria-hidden', 'true');
      const line = el('div', '', 'source-line');
      line.append(pre, input);
      editor.append(line, display);
      let dispose = renderCell(display, cell);
      const result = el('button');
      result.type = 'button';
      this.entries.set(id, { row, input, result, dispose: () => dispose() });
      row.append(
        el('span', 'In [' + (index + 1) + ']', 'number'),
        name,
        editor,
        result,
        action('Options for ' + id, settings, '', Ellipsis)
      );
      rows.append(row);
    });
    this.results();
    this.update();
    if (focus) this.focusCell(this.sheet.selected);
  }
}

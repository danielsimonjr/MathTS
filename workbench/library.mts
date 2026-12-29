/** Scientific tools projected into the sandboxed workbench window. */
import { Button, OptionGroup, Panel, mountUI } from '@danielsimonjr/fourjs-ui';
import {
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  ChevronDown,
  Grid2x2,
  Search,
  SquarePlus,
} from 'lucide';
import type {} from './contract.mjs';
import { el, icon } from './controls.mjs';
import {
  catalog,
  conversionValue,
  insertion,
  keypadRows,
  unitGroups,
  type Entry,
  type Insertion,
} from './catalog.mjs';

interface Actions {
  insert(...args: Insertion): void;
  degrees(): boolean;
  run(): void;
  message(text: string): void;
}

function insertButton(id: string) {
  const button = el('button', 'Insert', 'tool-insert');
  button.id = id;
  button.type = 'button';
  button.prepend(icon(SquarePlus));
  return button;
}

function library(host: HTMLElement, actions: Actions) {
  const title = el('h2', 'Library', 'lib-heading');
  title.prepend(icon(BookOpen));
  const search = el('label', '', 'lib-search');
  const input = el('input');
  input.type = 'search';
  input.placeholder = 'Search library';
  input.setAttribute('aria-label', input.placeholder);
  search.append(icon(Search), input);

  const tabs = el('div', '', 'lib-tabs');
  const list = el('div', '', 'lib-list');
  list.id = 'library-list';
  list.setAttribute('role', 'tabpanel');
  const preview = el('section', '', 'lib-preview');
  preview.setAttribute('aria-label', 'Insertion preview');
  const heading = el('h3');
  const explanation = el('p');
  const snippet = el('code');
  const insert = insertButton('library-insert');
  preview.append(heading, explanation, snippet, insert);
  host.append(title, search, tabs, list, preview);

  type Kind = keyof typeof catalog;
  const kinds: Kind[] = ['Functions', 'Constants', 'Units'];
  let current: Kind = 'Functions';
  const arithmetic = catalog.Functions[0].entries;
  let selected = arithmetic.find((entry) => entry.title === 'sqrt(x)') ?? arithmetic[0];
  let active: HTMLButtonElement | undefined;

  function show(entry: Entry, item: HTMLButtonElement) {
    active?.setAttribute('aria-pressed', 'false');
    active = item;
    active.setAttribute('aria-pressed', 'true');
    selected = entry;
    heading.textContent = selected.title;
    explanation.textContent = selected.description;
    snippet.textContent = selected.source + (selected.answer ? ' → ' + selected.answer : '');
    preview.hidden = false;
  }

  function renderList() {
    const query = input.value.trim().toLowerCase();
    const entries = catalog[current];
    const matches = (entry: Entry, name: string) =>
      [name, entry.title, entry.source, entry.description].some((text) =>
        text.toLowerCase().includes(query)
      );
    const shown = entries
      .map(({ name, entries }) => ({ name, entries: entries.filter((e) => matches(e, name)) }))
      .filter((group) => group.entries.length);
    list.replaceChildren();
    list.scrollTop = 0;
    list.setAttribute('aria-labelledby', 'lib-' + current);
    if (!shown.length) {
      preview.hidden = true;
      list.append(el('p', 'No matching ' + current.toLowerCase() + '.', 'lib-empty'));
      for (const kind of kinds) {
        if (!catalog[kind].some((g) => g.entries.some((e) => matches(e, g.name)))) continue;
        const change = el('button', 'Search ' + kind.toLowerCase(), 'lib-item');
        change.type = 'button';
        change.onclick = () => {
          group.selected = kind;
          input.focus();
        };
        list.append(change);
      }
      return;
    }
    if (!shown.some((g) => g.entries.includes(selected))) selected = shown[0].entries[0];
    for (const [index, section] of shown.entries()) {
      const panel = el('details');
      panel.open = !!query || index < 2 || section.entries.includes(selected);
      const summary = el('summary', section.name);
      summary.append(icon(ChevronDown));
      panel.append(summary);
      for (const entry of section.entries) {
        const item = el('button', entry.title, 'lib-item');
        item.type = 'button';
        item.title = entry.description;
        const mark = el(
          'span',
          { Functions: 'ƒ(x)', Constants: 'Ω', Units: '↔' }[current],
          'lib-kind'
        );
        mark.setAttribute('aria-hidden', 'true');
        item.prepend(mark);
        item.setAttribute('aria-pressed', 'false');
        item.onclick = () => show(entry, item);
        item.ondblclick = () => insert.click();
        panel.append(item);
        if (entry === selected) show(entry, item);
      }
      list.append(panel);
    }
  }

  const group = new OptionGroup({
    role: 'tablist',
    label: 'Library categories',
    options: kinds,
    selected: current,
    onChange(name) {
      const category = kinds.find((k) => k === name);
      if (!category) return;
      current = category;
      renderList();
      view.update();
    },
  });
  const view = mountUI(group, tabs, {
    styles: false,
    auto: false,
    decorate(widget, button) {
      if (widget.role !== 'tab') return;
      button.setAttribute('id', 'lib-' + widget.label);
      button.setAttribute('aria-controls', list.id);
    },
  });
  input.oninput = renderList;
  input.onkeydown = (event) => {
    if (event.key === 'Enter' && !event.isComposing && !preview.hidden) {
      event.preventDefault();
      insert.focus();
    }
  };
  // The library inserts the literal example in its preview. Angle mode applies to keypad templates.
  insert.onclick = () => actions.insert(...insertion(selected.source, false));
  renderList();
}

function keypad(host: HTMLElement, actions: Actions) {
  const toggle = el('button', 'Keypad');
  toggle.id = 'keypad-toggle';
  toggle.type = 'button';
  toggle.prepend(icon(Grid2x2));
  toggle.append(icon(ChevronDown));
  const keys = el('div', '', 'math-keys');
  keys.id = 'keypad-keys';
  toggle.setAttribute('aria-controls', keys.id);
  keys.hidden = localStorage.getItem('keypad-open') !== 'true';
  toggle.setAttribute('aria-expanded', String(!keys.hidden));
  toggle.onclick = () => {
    keys.hidden = !keys.hidden;
    localStorage.setItem('keypad-open', String(!keys.hidden));
    toggle.setAttribute('aria-expanded', String(!keys.hidden));
  };
  host.append(toggle, keys);

  const root = new Panel({ role: 'group', label: 'Scientific keypad' });
  for (const [index, items] of keypadRows.entries()) {
    const row = new Panel();
    root.add(row);
    for (const [label, source] of items) {
      const button = new Button({ label });
      button.on('uiactivate', () => actions.insert(...insertion(source, actions.degrees())));
      row.add(button);
    }
    if (index === keypadRows.length - 1) {
      const run = new Button({ label: 'Run' });
      run.on('uiactivate', actions.run);
      row.add(run);
    }
  }
  const tooltips = new Map(keypadRows.flat());
  mountUI(root, keys, {
    styles: false,
    auto: false,
    decorate(widget, node) {
      if (!(widget instanceof Button)) return;
      const key = widget.label ?? '';
      const syntax = tooltips.get(key);
      node.setAttribute('title', syntax ? 'Insert ' + syntax.trim() : 'Run active cell');
      if (['sin', 'cos', 'tan'].includes(key))
        node.setAttribute('title', 'Insert ' + key + ' using keypad angle units');
      if (/^\d$/.test(key)) node.setAttribute('data-digit', '');
      if (key === 'Run') node.setAttribute('data-run', '');
    },
  });
}

function converter(host: HTMLElement, actions: Actions) {
  const title = el('h2', 'Convert', 'convert-title');
  title.prepend(icon(ArrowRightLeft));
  const amount = el('input');
  amount.id = 'convert-value';
  amount.type = 'text';
  amount.inputMode = 'decimal';
  amount.value = '1';
  amount.maxLength = 48;
  amount.setAttribute('aria-label', 'Value to convert');
  const from = el('select');
  from.id = 'convert-from';
  from.setAttribute('aria-label', 'From unit');
  const to = el('select');
  to.id = 'convert-to';
  to.setAttribute('aria-label', 'To unit');
  const swap = el('button', '', 'convert-swap');
  swap.type = 'button';
  swap.title = 'Swap units';
  swap.setAttribute('aria-label', swap.title);
  swap.append(icon(ArrowRightLeft));
  const output = el('output');
  output.id = 'convert-result';
  output.htmlFor.add(amount.id, from.id, to.id);
  const insert = insertButton('convert-insert');
  host.append(title, amount, from, swap, to, icon(ArrowRight), output, insert);

  for (const { name, units } of unitGroups) {
    const group = el('optgroup');
    group.label = name;
    for (const [symbol, label] of Object.entries(units)) {
      const option = new Option(symbol, symbol);
      option.title = label;
      group.append(option);
    }
    from.append(group);
  }
  from.value = 'KiB';

  let revision = 0;
  const format = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 12 });
  const scientific = new Intl.NumberFormat('en-US', {
    notation: 'scientific',
    maximumSignificantDigits: 12,
  });
  async function convert() {
    const request = ++revision;
    const value = conversionValue(amount.value);
    output.title = '';
    amount.setAttribute('aria-invalid', String(value === undefined));
    insert.disabled = true;
    if (value === undefined) {
      output.value = 'Enter a number';
      return;
    }
    const source = value + ' ' + from.value + ' to ' + to.value;
    output.value = '…';
    try {
      const converted = await window.workbench.convert(value, from.value, to.value);
      if (request !== revision) return;
      const magnitude = Math.abs(converted);
      const display =
        magnitude >= 1e12 || (magnitude > 0 && magnitude < 1e-6) ? scientific : format;
      output.value = display.format(converted) + ' ' + to.value;
      output.title = String(converted) + ' ' + to.value;
      insert.onclick = () => actions.insert(source);
      insert.disabled = false;
    } catch {
      if (request !== revision) return;
      output.value = 'Unavailable';
      actions.message('Could not convert that value. Try a smaller amount or a different unit.');
    }
  }

  function targets(preferred: string) {
    const source = from.selectedOptions[0].parentElement;
    if (!(source instanceof HTMLOptGroupElement)) return;
    to.replaceChildren(...Array.from(source.children, (option) => option.cloneNode(true)));
    to.value = preferred;
    if (!to.value || to.value === from.value)
      to.selectedIndex = from.value === to.options[0].value ? 1 : 0;
    void convert();
  }

  from.onchange = () => targets(to.value);
  to.onchange = amount.oninput = () => void convert();
  amount.onkeydown = (event) => {
    if (event.key === 'Enter' && !event.isComposing && !insert.disabled) {
      event.preventDefault();
      insert.focus();
    }
  };
  swap.onclick = () => {
    const previous = from.value;
    from.value = to.value;
    targets(previous);
  };
  targets('B');
}

/** Mount once. These controls outlive individual workbook tabs. */
export function mountTools(
  host: { library: HTMLElement; keypad: HTMLElement; convert: HTMLElement },
  actions: Actions
): void {
  library(host.library, actions);
  keypad(host.keypad, actions);
  converter(host.convert, actions);
}

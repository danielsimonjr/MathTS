import { ListTree, Search, X } from 'lucide';
import { action, el, icon } from './controls.mjs';
import type { Sheet } from './model.mjs';
import { filterOutline, workbookOutline, type OutlineEntry } from './outline.mjs';

/** Navigate a sheet without evaluating it or adding a selection to undo history. */
export class NavigatorPanel {
  private search = el('input');
  private outline = action('Outline', () => this.filter(false));
  private problems = action('Problems', () => this.filter(true));
  private count = el('span');
  private list = el('div', '', 'nav-list');
  private empty = el('p', '', 'nav-empty');
  private links = el('section', '', 'nav-links');
  private edgeKey = '';
  private problemsOnly = false;
  private sheet?: Sheet;
  private selected?: string;
  private index = new Map<string, OutlineEntry>();
  private rows: OutlineEntry[] = [];

  constructor(
    element: HTMLElement,
    private goTo: (id: string) => void,
    close: () => void
  ) {
    const root = el('div', '', 'navigator');
    const heading = el('div', '', 'nav-heading');
    heading.append(icon(ListTree), el('h2', 'Navigator'), action('Close navigator', close, '', X));
    const field = el('label', '', 'nav-search');
    this.search.type = 'search';
    this.search.placeholder = 'Find cells';
    this.search.setAttribute('aria-label', 'Search workbook cells');
    this.search.title = 'Find an ID, cell type, source text or row number (e.g. #7)';
    this.search.oninput = () => this.refreshMatches();
    this.search.onkeydown = (event) => {
      if (event.isComposing) return;
      if (event.key === 'Enter' || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'Enter') {
          if (this.rows.length) this.goTo(this.rows[0].cell.id);
        } else this.focusRow(event.key === 'ArrowUp' ? this.rows.length - 1 : 0);
      }
    };
    field.append(icon(Search), this.search);
    const tabs = el('div', '', 'nav-filters');
    this.problems.append(this.count);
    tabs.append(this.outline, this.problems);
    this.list.setAttribute('role', 'group');
    this.list.setAttribute('aria-label', 'Workbook cells');
    this.empty.role = 'status';
    this.list.onkeydown = (event) => {
      const i = this.rows.findIndex((_, n) => this.list.children[n] === event.target);
      if (i < 0) return;
      if (event.key === 'ArrowDown') this.focusRow(Math.min(i + 1, this.rows.length - 1));
      else if (event.key === 'ArrowUp') this.focusRow(i - 1);
      else if (event.key === 'Home') this.focusRow(0);
      else if (event.key === 'End') this.focusRow(this.rows.length - 1);
      else return;
      event.preventDefault();
    };
    root.onkeydown = (event) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.stopPropagation();
      event.preventDefault();
      if (this.search.value) {
        this.search.value = '';
        this.focusSearch();
      } else close();
    };
    root.append(heading, field, tabs, this.list, this.empty, this.links);
    element.replaceChildren(root);
  }

  /** Preserve a search during edits, but start each newly selected sheet unfiltered. */
  update(sheet: Sheet) {
    if (this.sheet !== sheet) {
      this.sheet = sheet;
      this.selected = undefined;
      this.search.value = '';
      this.problemsOnly = false;
      this.list.scrollTop = 0;
    }
    const previous = this.index.get(sheet.selected);
    this.index = workbookOutline(sheet);
    const moved = previous?.number !== this.index.get(sheet.selected)?.number;
    this.render(this.selected !== sheet.selected || moved);
    this.selected = sheet.selected;
  }

  /** Move keyboard focus to the query without changing the workbook selection. */
  focusSearch() {
    this.refreshMatches();
    this.search.focus();
    this.search.select();
  }

  private filter(problemsOnly: boolean) {
    this.problemsOnly = problemsOnly;
    this.refreshMatches();
  }

  private refreshMatches() {
    // Enter jumps to the first match. Clearing a filter returns to the active cell.
    this.list.scrollTop = 0;
    this.render(!this.search.value.trim() && !this.problemsOnly);
  }

  private focusRow(i: number) {
    if (i < 0) return this.search.focus();
    const button = this.list.children[i];
    if (!(button instanceof HTMLButtonElement)) return;
    this.list.querySelector<HTMLElement>('button[tabindex="0"]')?.setAttribute('tabindex', '-1');
    button.tabIndex = 0;
    button.focus();
  }

  private render(revealSelection = false) {
    const selected = this.sheet?.selected ?? '';
    const issues = String([...this.index.values()].filter((e) => e.problem).length);
    if (this.count.textContent !== issues) {
      this.count.textContent = issues;
      this.problems.setAttribute('aria-label', `Problems (${issues})`);
    }
    this.outline.setAttribute('aria-pressed', String(!this.problemsOnly));
    this.problems.setAttribute('aria-pressed', String(this.problemsOnly));
    const rows = filterOutline(this.index, this.search.value, this.problemsOnly);
    const focused = this.list.contains(document.activeElement) ? document.activeElement : null;
    const active = focused instanceof HTMLButtonElement ? focused.dataset.cell : selected;
    const tabStop = rows.some((e) => e.cell.id === active) ? active : rows[0]?.cell.id;
    // Keep the existing native buttons while the user types in a large sheet.
    // Repaint only entries whose source, status or position has changed.
    rows.forEach((entry, i) => {
      const { cell, number, status, problem } = entry;
      const before = this.rows[i];
      let button = this.list.children[i] as HTMLButtonElement | undefined;
      if (!button) {
        button = el('button', '', 'nav-row');
        button.type = 'button';
        button.tabIndex = -1;
        this.list.append(button);
      }
      if (
        before?.cell !== cell ||
        before.number !== number ||
        before.status !== status ||
        before.problem !== problem
      ) {
        button.dataset.cell = cell.id;
        button.onclick = () => this.goTo(cell.id);
        const summary = (problem ?? cell.content).slice(0, 180).trim().replace(/\s+/g, ' ');
        const state = el('span', status ?? cell.type, 'nav-state');
        if (problem) state.classList.add('nav-alert');
        else if (status === 'Stale') state.classList.add('nav-stale');
        else if (status === 'Passed') state.classList.add('nav-passed');
        button.title = `${cell.id} · ${cell.type}\n${summary}`;
        button.replaceChildren(
          el('span', String(number), 'nav-number'),
          el('span', cell.id, 'nav-id'),
          state,
          el('span', summary || 'Empty cell', 'nav-summary')
        );
      }
      const tabIndex = cell.id === tabStop ? 0 : -1;
      if (button.tabIndex !== tabIndex) button.tabIndex = tabIndex;
      if (cell.id === selected) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    while (this.list.childElementCount > rows.length) this.list.lastElementChild?.remove();
    this.rows = rows;
    this.empty.hidden = rows.length > 0;
    this.empty.textContent = !this.index.size
      ? 'Add a cell to start the outline.'
      : this.search.value.trim()
        ? 'No matching cells.'
        : 'No errors or failed tests.';
    this.list.hidden = !rows.length;
    if (focused) this.focusRow(rows.findIndex((r) => r.cell.id === tabStop));
    this.connections(this.index.get(selected));
    // Keep the current row visible on navigation, without snapping back on each edit.
    if (revealSelection && !focused)
      this.list.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }

  private connections(entry?: OutlineEntry) {
    // A worker reply can refresh results while an input link has keyboard focus.
    // Leave the links in place unless the dependency graph itself changed.
    const key = entry
      ? JSON.stringify([
          entry.cell.id,
          entry.inputs.map((id) => [id, this.index.has(id)]),
          entry.dependents,
        ])
      : 'empty';
    if (key === this.edgeKey) return;
    this.edgeKey = key;
    const restore = this.links.contains(document.activeElement);
    this.links.hidden = !entry;
    this.links.replaceChildren();
    if (restore) this.search.focus();
    if (!entry) return;
    const title = el('h3', entry.cell.id);
    title.title = entry.cell.id;
    this.links.append(title);
    for (const [title, ids] of [
      ['Depends on', entry.inputs],
      ['Used by', entry.dependents],
    ] as const) {
      const group = el('div', '', 'nav-edge');
      group.append(el('span', title));
      if (!ids.length) group.append(el('span', 'None'));
      for (const id of ids) {
        const jump = action(id, () => this.goTo(id));
        jump.setAttribute('aria-label', `${title} ${id}`);
        if (!this.index.has(id)) {
          jump.disabled = true;
          jump.textContent += ' (missing)';
        }
        group.append(jump);
      }
      this.links.append(group);
    }
  }
}

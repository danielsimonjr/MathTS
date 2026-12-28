import type { Cell, Workbook } from '@danielsimonjr/mathts-workbook';
import type { Result, Run } from './contract.mjs';

/** New documents start with one editable expression. */
export function blank(): Workbook {
  return {
    version: '1.0',
    metadata: {},
    runtime: { engine: 'mathts', execution: 'reactive' },
    cells: [{ id: 'cell1', type: 'code', content: '' }],
  };
}

/** The sample has cached results, so opening it never triggers evaluation. */
export function starter(): Workbook {
  return {
    ...blank(),
    metadata: { title: 'Getting started' },
    cells: [
      { id: 'n', type: 'code', content: '10', output: 10 },
      { id: 'sum', type: 'code', content: 'n * (n + 1) / 2', dependsOn: ['n'], output: 55 },
      { id: 'root', type: 'code', content: 'sqrt(sum)', dependsOn: ['sum'], output: Math.sqrt(55) },
      { id: 'angle', type: 'code', content: 'sin(30 deg)', output: 0.5 },
      { id: 'storage', type: 'code', content: '1 KiB to B', output: '1024 B' },
      { id: 'check', type: 'test', content: 'sum == 55', dependsOn: ['sum'], output: true },
    ],
  };
}

interface Frame {
  workbook: Workbook;
  selected: string;
  stale: Set<string>;
  results: Map<string, Result>;
}

function dependents(cells: Cell[], ids: string[]): Set<string> {
  const edges = new Map(cells.map((c) => [c.id, new Set<string>()]));
  for (const cell of cells) {
    for (const dep of cell.dependsOn ?? []) edges.get(dep)?.add(cell.id);
  }
  const affected = new Set(ids);
  // Set iteration visits newly added ids too, including both sides of a diamond.
  for (const id of affected) {
    for (const next of edges.get(id) ?? []) affected.add(next);
  }
  return affected;
}

function withoutOutput(cell: Cell): Cell {
  const { output: _output, error: _error, ...source } = cell;
  return source;
}

function persistedValue(result: Result): unknown {
  if (result.status === 'pass' || result.status === 'fail') return result.status === 'pass';
  return result.value === undefined ? result.output : result.value;
}

const V1_CELL_TYPES: readonly Cell['type'][] = [
  'code',
  'markdown',
  'data',
  'test',
  'equation',
  'visualization',
];
const V2_CELL_TYPES: readonly Cell['type'][] = [...V1_CELL_TYPES, 'tensor', 'export', 'import'];

function isV2Version(version: string | undefined): boolean {
  if (!version) return false;
  const trimmed = version.trim();
  return trimmed === '2' || /^2\.\d+(?:\.\d+)?$/.test(trimmed);
}

function assertType(type: Cell['type'], version: string) {
  const allowed = isV2Version(version) ? V2_CELL_TYPES : V1_CELL_TYPES;
  if (!allowed.includes(type)) {
    throw new Error(`The workbook engine does not support ${type} cells.`);
  }
}

/** One tab. History shares immutable documents and never retains a worker or a file handle. */
export class Sheet {
  workbook: Workbook;
  name: string;
  token?: string;
  selected: string;
  results = new Map<string, Result>();
  stale = new Set<string>();
  running?: string;

  #past: Frame[] = [];
  #future: Frame[] = [];
  // History shares result objects. A live run always supplies a new object.
  #storedTests = new WeakSet<Result>();
  #typing?: string;
  #acceptReply = false;
  #saved: string;

  constructor(workbook: Workbook, name: string, token?: string) {
    this.workbook = structuredClone(workbook);
    this.name = name;
    this.token = token;
    this.selected = workbook.cells[0]?.id ?? '';
    this.#saved = JSON.stringify(this.workbook);
    this.#readResults();
  }

  get dirty() {
    return JSON.stringify(this.workbook) !== this.#saved;
  }
  get isArchive() {
    return this.name.toLowerCase().endsWith('.mdz');
  }
  get canUndo() {
    return this.#past.length > 0;
  }
  get canRedo() {
    return this.#future.length > 0;
  }

  #readResults() {
    for (const { id, type, output: value, error } of this.workbook.cells) {
      if (value === undefined && error === undefined) continue;
      // Preserve the source bytes for saving. Only an actual run can assert a test result.
      if (this.isArchive && type === 'test') continue;
      let status: Result['status'] = error === undefined ? 'success' : 'error';
      if (type === 'test' && typeof value === 'boolean') status = value ? 'pass' : 'fail';
      const output = typeof value === 'string' ? value : JSON.stringify(value);
      const result = { id, type, status, output, value, error };
      if (type === 'test') this.#storedTests.add(result);
      this.results.set(id, result);
    }
  }

  #cell(id: string) {
    const cell = this.workbook.cells.find((c) => c.id === id);
    if (!cell) throw new Error(`Unknown cell “${id}”. Select an existing cell.`);
    return cell;
  }

  #frame(): Frame {
    return {
      workbook: this.workbook,
      selected: this.selected,
      stale: this.stale,
      results: this.results,
    };
  }

  #retain(cells: Cell[], stale: Set<string>) {
    const results = new Map<string, Result>();
    for (const { id } of cells) {
      const result = this.results.get(id);
      if (result && !stale.has(id)) results.set(id, result);
    }
    return results;
  }

  #restore(frame: Frame) {
    this.#acceptReply = false;
    this.endEdit();
    this.workbook = frame.workbook;
    this.selected = frame.selected;
    this.stale = frame.stale;
    this.results = frame.results;
  }

  #change(
    cells: Cell[],
    selected: string,
    stale = this.stale,
    typing?: string,
    metadata = this.workbook.metadata,
    version = this.workbook.version
  ) {
    if (!typing || typing !== this.#typing) {
      this.#past.push(this.#frame());
      if (this.#past.length > 100) this.#past.shift();
    }
    this.#future.length = 0;
    this.#restore({
      workbook: { ...this.workbook, version, cells, metadata },
      selected,
      stale,
      results: this.#retain(cells, stale),
    });
    this.#typing = typing;
  }

  #replace(id: string, cell: Cell, typing?: string) {
    const affected = dependents(this.workbook.cells, [id]);
    const stale = new Set([...this.stale, ...affected]);
    stale.delete(id);
    stale.add(cell.id);
    const cells = this.workbook.cells.map((c) =>
      affected.has(c.id) ? withoutOutput(c.id === id ? cell : c) : c
    );
    this.#change(cells, cell.id, stale, typing);
  }

  /** Upgrade this sheet's schema version to `'2.0'` (undoable) to enable v2.0 cell types. */
  upgradeToV2() {
    if (isV2Version(this.workbook.version)) return;
    this.#change(
      this.workbook.cells,
      this.selected,
      this.stale,
      undefined,
      this.workbook.metadata,
      '2.0'
    );
  }

  edit(id: string, content: string) {
    const cell = this.#cell(id);
    if (content !== cell.content) this.#replace(id, { ...cell, content }, id);
  }

  endEdit() {
    this.#typing = undefined;
  }

  #requireUnused(id: string) {
    const user = this.workbook.cells.find((c) => c.dependsOn?.includes(id));
    if (user) throw new Error(`“${user.id}” depends on “${id}”. Remove that dependency first.`);
  }

  configure(id: string, update: { id: string; type: Cell['type']; dependsOn: string[] }) {
    const cell = this.#cell(id);
    assertType(update.type, this.workbook.version);
    if (!/^[A-Za-z_][A-Za-z_0-9]*$/.test(update.id)) {
      throw new Error(
        'Start the ID with a letter or underscore, then use letters, digits or underscores.'
      );
    }
    if (id !== update.id) {
      if (this.workbook.cells.some((c) => c.id === update.id))
        throw new Error(`Cell “${update.id}” already exists.`);
      this.#requireUnused(id);
    }
    const deps = [...new Set(update.dependsOn)];
    const downstream = dependents(this.workbook.cells, [id]);
    for (const dep of deps) {
      if (dep === update.id || downstream.has(dep))
        throw new Error(`Dependency “${dep}” would create a cycle.`);
      this.#cell(dep);
    }
    if (
      cell.id === update.id &&
      cell.type === update.type &&
      JSON.stringify(cell.dependsOn ?? []) === JSON.stringify(deps)
    )
      return;
    const { dependsOn: _dependsOn, ...rest } = cell;
    const updated: Cell = { ...rest, id: update.id, type: update.type };
    if (deps.length) updated.dependsOn = deps;
    this.#replace(id, updated);
  }

  add(type: Cell['type']): string {
    assertType(type, this.workbook.version);
    const ids = new Set(this.workbook.cells.map((c) => c.id));
    let n = 1;
    while (ids.has('cell' + n)) n++;
    const id = 'cell' + n;
    this.#change([...this.workbook.cells, { id, type, content: '' }], id);
    return id;
  }

  move(id: string, delta: -1 | 1) {
    const cells = [...this.workbook.cells];
    const at = cells.indexOf(this.#cell(id));
    if (!cells[at + delta]) return;
    [cells[at], cells[at + delta]] = [cells[at + delta], cells[at]];
    this.#change(cells, id);
  }

  remove(id: string) {
    this.#requireUnused(id);
    const cells = [...this.workbook.cells];
    const at = cells.indexOf(this.#cell(id));
    cells.splice(at, 1);
    const stale = new Set(this.stale);
    stale.delete(id);
    this.#change(cells, (cells[at] ?? cells.at(-1))?.id ?? '', stale);
  }

  rename(title: string) {
    const next = title || undefined;
    if (next !== this.workbook.metadata.title) {
      const metadata = { ...this.workbook.metadata };
      if (next === undefined) delete metadata.title;
      else metadata.title = next;
      this.#change(this.workbook.cells, this.selected, this.stale, undefined, metadata);
    }
  }

  undo() {
    const frame = this.#past.pop();
    if (!frame) return;
    this.#future.push(this.#frame());
    this.#restore(frame);
  }

  redo() {
    const frame = this.#future.pop();
    if (!frame) return;
    this.#past.push(this.#frame());
    this.#restore(frame);
  }

  snapshot(): Workbook {
    this.endEdit();
    return structuredClone(this.workbook);
  }

  saved(token: string, name: string, source: Workbook) {
    const wasArchive = this.isArchive;
    this.token = token;
    this.name = name;
    if (!wasArchive && this.isArchive) {
      // Converting to MDZ must not carry over cached YAML verdicts, even on undo.
      for (const { results } of [this, ...this.#past, ...this.#future]) {
        for (const [id, result] of results) {
          if (this.#storedTests.has(result)) results.delete(id);
        }
      }
    }
    // An edit made while a dialog was open still needs saving.
    this.#saved = JSON.stringify(source);
  }

  start(requestId: string, only?: string): Run {
    if (only !== undefined) this.#cell(only);
    this.running = requestId;
    this.#acceptReply = true;
    return { id: requestId, token: this.token, workbook: this.snapshot(), only };
  }

  stop(requestId?: string) {
    if (requestId !== undefined && requestId !== this.running) return false;
    this.running = undefined;
    this.#acceptReply = false;
    return true;
  }

  finish(requestId: string, reply: { ok: boolean; cells: Result[] }): boolean {
    if (this.running !== requestId) return false;
    const accepted = this.#acceptReply;
    this.stop();
    if (!accepted) return false;
    const fresh = new Map(reply.cells.map((r) => [r.id, r]));
    const failure = fresh.get('(workbook)');
    if (failure) throw new Error(failure.error ?? 'Invalid workbook.');
    // A partial rerun can change a dependency even when the source is identical.
    const changed = reply.cells.filter((r) => {
      const prior = this.results.get(r.id);
      return (
        prior?.status !== r.status ||
        JSON.stringify(persistedValue(prior)) !== JSON.stringify(persistedValue(r))
      );
    });
    const affected = dependents(
      this.workbook.cells,
      changed.map((c) => c.id)
    );
    const stale = new Set([...this.stale, ...affected]);
    const cells = this.workbook.cells.map((cell) => {
      const r = fresh.get(cell.id);
      if (!r) return affected.has(cell.id) ? withoutOutput(cell) : cell;
      stale.delete(cell.id);
      if (['markdown', 'equation', 'visualization'].includes(cell.type)) return cell;
      const next = withoutOutput(cell);
      const value = persistedValue(r);
      if (r.status !== 'error' && value !== undefined) next.output = value;
      if (r.error !== undefined) next.error = r.error;
      return next;
    });
    const results = this.#retain(cells, stale);
    for (const r of reply.cells) {
      // Preserve per-cell timing (`durationMs`) and active `backend` metadata on Result.
      results.set(r.id, r);
    }
    this.#restore({
      workbook: { ...this.workbook, cells },
      selected: this.selected,
      stale,
      results,
    });
    return true;
  }
}

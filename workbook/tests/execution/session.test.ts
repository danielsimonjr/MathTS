import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { extractWorkbook, packWorkbook } from '../../src/document/mdz.js';
import { Session } from '../../src/execution/session.js';

let dir: string;
let counter = 0;

function fixture(content: string): string {
  const path = join(dir, `s-${counter++}.mtsw`);
  writeFileSync(path, content, 'utf-8');
  return path;
}

/** ids that emitted a cell:start in a run (i.e. were actually executed). */
function executed(events: { type: string; cellId?: string }[]): string[] {
  return events.filter((e) => e.type === 'cell:start').map((e) => e.cellId!);
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'mtsw-session-'));
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

// a -> {b, c}: b and c both depend on a; nothing depends on b or c.
const FORK = [
  'cells:',
  '  - code: "10"',
  '    id: a',
  '  - code: "a + 1"',
  '    id: b',
  '    depends_on: [a]',
  '  - code: "a + 2"',
  '    id: c',
  '    depends_on: [a]',
].join('\n');

describe('Session', () => {
  it('preserves the original bytes on unchanged saves and converts only to a new destination', () => {
    const source = Buffer.from('\uFEFF# preserve this comment\r\n' + FORK.replaceAll('\n', '\r\n'));
    const path = join(dir, 'unedited.mdz');
    const archive = packWorkbook(source);
    writeFileSync(path, archive);
    const session = new Session();
    session.open(path);
    expect(session.format).toBe('mdz');
    expect(session.sha256).toBe(createHash('sha256').update(archive).digest('hex'));
    expect(session.save()).toBe(path);
    expect(readFileSync(path)).toEqual(archive);
    const yaml = join(dir, 'recovered.mtsw');
    session.save(yaml);
    expect(session.format).toBe('mtsw');
    expect(readFileSync(yaml)).toEqual(source);
    expect(() => session.save(path)).toThrow(/exists/i);
    expect(session.path).toBe(yaml);
    const copy = join(dir, 'copy.mdz');
    session.save(copy);
    expect(extractWorkbook(readFileSync(copy))).toEqual(source);
  });

  it('requires consent each run and persists only requested typed outputs', async () => {
    const path = join(dir, 'consent.mdz');
    const source = FORK.replace('id: a', 'id: a\n    output: 99');
    writeFileSync(path, packWorkbook(Buffer.from(source)));
    const session = new Session();
    session.open(path);
    expect(session.staleIds()).toEqual(['a', 'b', 'c']);
    await expect(session.run('b')).rejects.toThrow(/trust/);
    await expect(session.run('missing', { trust: true })).rejects.toThrow(/Unknown cell/);
    const run = await session.run('b', { trust: true });
    expect(executed(run.events)).toEqual(['a', 'b']);
    expect(run.result.cells[1].output).toBe(11);
    await expect(session.run()).rejects.toThrow(/trust/);
    session.save();
    expect(extractWorkbook(readFileSync(path)).toString()).toBe(source);
    session.save(undefined, { includeOutputs: true });
    session.open(path);
    expect(session.workbook?.cells[0].output).toBe(10);
    expect(session.workbook?.cells[1].output).toBe(11);
    expect(session.staleIds()).toEqual(['a', 'b', 'c']);
    session.editCell('a', { content: '40' });
    session.save();
    session.open(path);
    expect(session.workbook?.cells[1].output).toBeUndefined();
    expect((await session.run('b', { trust: true })).result.cells[1].output).toBe(41);
  });

  it('leaves the original selection and edits intact on a corrupt open or concurrent save', () => {
    for (const format of ['mtsw', 'mdz']) {
      const path = join(dir, 'shared.' + format);
      writeFileSync(path, format === 'mdz' ? packWorkbook(Buffer.from(FORK)) : FORK);
      const first = new Session();
      const second = new Session();
      first.open(path);
      second.open(path);
      const hash = second.sha256;
      first.editCell('a', { content: '11' });
      first.save();
      const updated = readFileSync(path);
      second.editCell('a', { content: '12' });
      expect(() => second.save()).toThrow();
      expect(readFileSync(path)).toEqual(updated);
      const broken = join(dir, 'broken.mdz');
      writeFileSync(broken, 'bad');
      expect(() => second.open(broken, { force: true })).toThrow();
      expect(second.path).toBe(path);
      expect(second.sha256).toBe(hash);
      expect(second.dirty).toBe(true);
      expect(second.workbook?.cells[0].content).toBe('12');
      const recovery = join(dir, 'recovery.' + format);
      second.save(recovery);
      second.open(recovery);
      expect(second.workbook?.cells[0].content).toBe('12');
      expect(readFileSync(path)).toEqual(updated);
    }
  });

  it.each([true, false])(
    'retains renamed MDZ annotations when saving fresh or invalidated downstream output (full run: %s)',
    async (full) => {
      const path = join(dir, 'renamed-' + full + '.mdz');
      const source = Buffer.from(
        'cells:\n  - {id: a, code: "2", output: 0}\n' +
          '  - id: b # private note\n    code: a + 1\n    depends_on: [a]\n' +
          '    language: mathts\n    format: scientific\n    output: 99\n'
      );
      writeFileSync(path, packWorkbook(source));
      const session = new Session();
      session.open(path);
      session.renameCell('b', 'answer');
      const { result } = await session.run(full ? undefined : 'a', { trust: true });
      expect(result.ok).toBe(true);
      session.save(undefined, { includeOutputs: true });
      const text = extractWorkbook(readFileSync(path)).toString();
      expect(text).toContain('id: answer # private note');
      expect(text).toContain('language: mathts');
      expect(text).toContain('format: scientific');
      session.open(path);
      expect(session.workbook!.cells[0].output).toBe(2);
      expect(session.workbook!.cells[1].output).toBe(full ? 3 : undefined);
    }
  );

  it('leaves the MDZ file intact if a new cell reuses an annotated id before saving results', async () => {
    const path = join(dir, 'replaced.mdz');
    const archive = packWorkbook(Buffer.from('cells:\n  - id: a # private note\n    code: "1"\n'));
    writeFileSync(path, archive);
    const session = new Session();
    session.open(path);
    session.removeCell('a');
    session.addCell({ id: 'a', type: 'code', content: '42' });
    await session.run(undefined, { trust: true });
    expect(() => session.save(undefined, { includeOutputs: true })).toThrow(
      /Ambiguous cell replacement/
    );
    expect(session.dirty).toBe(true);
    expect(readFileSync(path)).toEqual(archive);
  });

  it('does not let a late result populate the cache of another workbook', async () => {
    const session = new Session();
    session.open(fixture(FORK));
    const pending = session.run();
    session.open(fixture(FORK.replace('10', '15')));
    await expect(pending).rejects.toThrow(/changed during execution/);
    expect(session.staleIds()).toEqual(['a', 'b', 'c']);
    expect((await session.run()).result.cells[1].output).toBe(16);
  });

  it('opens a workbook and marks every cell stale', () => {
    const s = new Session();
    s.open(fixture(FORK));
    expect(s.staleIds().sort()).toEqual(['a', 'b', 'c']);
  });

  it('runs everything on the first run', async () => {
    const s = new Session();
    s.open(fixture(FORK));
    const { result, events } = await s.run();
    expect(result.ok).toBe(true);
    expect(executed(events).sort()).toEqual(['a', 'b', 'c']);
    expect(result.cells.find((c) => c.id === 'b')!.output).toBe(11);
    expect(s.staleIds()).toEqual([]);
  });

  it('re-runs ONLY the edited leaf cell (incremental)', async () => {
    const s = new Session();
    s.open(fixture(FORK));
    await s.run(); // warm the cache

    s.editCell('b', { content: 'a + 100' }); // b is a leaf (nothing depends on b)
    expect(s.staleIds()).toEqual(['b']);

    const { result, events } = await s.run();
    expect(executed(events)).toEqual(['b']); // a and c NOT re-run
    expect(result.cells.find((c) => c.id === 'b')!.output).toBe(110);
    expect(result.ok).toBe(true);
  });

  it('re-runs a cell AND its dependents when a shared dependency changes', async () => {
    const s = new Session();
    s.open(fixture(FORK));
    await s.run();

    s.editCell('a', { content: '20' }); // a feeds b and c
    expect(s.staleIds().sort()).toEqual(['a', 'b', 'c']);

    const { events } = await s.run();
    expect(executed(events).sort()).toEqual(['a', 'b', 'c']);
  });

  it('treats a reorder as not-stale (move re-runs nothing)', async () => {
    const s = new Session();
    s.open(fixture(FORK));
    await s.run();
    s.moveCell('c', { at: 0 });
    expect(s.staleIds()).toEqual([]);
    const { events } = await s.run();
    expect(executed(events)).toEqual([]);
  });

  it('keeps an errored cell stale so it is retried on the next run', async () => {
    const s = new Session();
    s.open(fixture('cells:\n  - code: "nosuchsymbol"\n    id: a'));
    const r1 = await s.run();
    expect(r1.result.cells.find((c) => c.id === 'a')!.status).toBe('error');
    expect(s.staleIds()).toContain('a'); // not cleared despite "running"
    const { events } = await s.run();
    expect(executed(events)).toContain('a'); // retried, not skipped
  });

  it('keeps an errored cell stale even after an UNRELATED edit', async () => {
    // a errors; b is independent and succeeds. Editing b must not "un-stale" a.
    const s = new Session();
    s.open(fixture('cells:\n  - code: "nosuchsymbol"\n    id: a\n  - code: "1"\n    id: b'));
    await s.run();
    expect(s.staleIds()).toContain('a');
    s.editCell('b', { content: '2' }); // unrelated to a
    expect(s.staleIds()).toContain('a'); // still stale (cache != valid)
    const { events } = await s.run();
    expect(executed(events)).toContain('a'); // a retried, not silently skipped
  });

  it('refuses to open over unsaved edits unless forced; save persists them', () => {
    const path = fixture(FORK);
    const s = new Session();
    s.open(path);
    s.editCell('a', { content: '99' });
    expect(s.dirty).toBe(true);
    expect(() => s.open(path)).toThrow(/unsaved/i);
    s.save();
    expect(s.dirty).toBe(false);
    expect(readFileSync(path, 'utf-8')).toContain('99');
  });
});

it('invalidates and reruns the full transitive closure after each edit on seeded DAGs', async () => {
  let seed = 3039;
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0);
  for (let trial = 0; trial < 8; trial++) {
    const cells = Array.from({ length: 12 }, (_, i) => {
      const deps: string[] = [];
      for (let j = 0; j < i; j++) if (next() % 3 === 0) deps.push('c' + j);
      return { id: 'c' + i, markdown: 'before', depends_on: deps };
    });
    const session = new Session();
    session.open(fixture(JSON.stringify({ cells })));
    expect((await session.run()).result.ok).toBe(true);
    for (const edit of cells) {
      session.editCell(edit.id, { content: 'after' });
      // Edges point to earlier cells, so one forward pass gives the closure.
      const expected = new Set([edit.id]);
      for (const cell of cells) {
        if (cell.depends_on.some((x) => expected.has(x))) expected.add(cell.id);
      }
      const ids = [...expected].sort();
      expect(session.staleIds().sort()).toEqual(ids);
      const { events, result } = await session.run();
      expect(result.ok).toBe(true);
      expect(executed(events).sort()).toEqual(ids);
      expect(session.staleIds()).toEqual([]);
    }
  }
});

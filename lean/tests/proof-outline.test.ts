import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLeanProofs } from '../src/read/outline.js';

const recorded = readFileSync(new URL('../tools/Outline/events.json', import.meta.url), 'utf8');
const step = {
  line: 1,
  kind: 'Lean.Parser.Tactic.exact',
  tactic: 'exact h',
  before: 'h : p\n⊢ p',
  after: 'no goals',
  children: [],
};
const theorem = { name: 'Demo.one', statement: 'p → p', steps: [step] };
const document = (rows: unknown[]) => JSON.stringify({ leanVersion: '4.37.1', rows });

describe('recorded Lean proof outlines', () => {
  it('keeps the order, nesting and goal states from the recorded source events', () => {
    const proofs = parseLeanProofs(recorded);
    const decl = proofs.map((p) => p.name).join(',');
    expect(parseLeanProofs(recorded, { decl, depth: 12 })).toEqual(proofs);
    const [cases, arithmetic, induction, term, named, chain] = proofs;
    expect(cases.outline?.[0].children.map((s) => s.before.split('\n')[0])).toEqual([
      'case inl',
      'case inr',
    ]);
    expect(arithmetic.outline?.[0].after).toBe('no goals');
    expect(arithmetic.status).toBe('unchecked');
    expect(induction.outline?.[0].children[1].tactic).toBe('exact congrArg Nat.succ ih');
    expect(term.outline).toBeNull();
    expect(term.outlineReason).toMatch(/No supported tactic/);
    expect(term.statement).toBe('1 = 1');
    expect(named.outline?.[0].after).toContain('step');
    expect(chain.outline?.[0].kind).toBe('Lean.calcTactic');
    expect(chain.outlineReason).toBeNull();
    expect(() => parseLeanProofs(recorded, { decl: 'Demo.one' })).toThrow();
    expect(() =>
      parseLeanProofs(recorded, { decl: decl.split(',').reverse().join(',') })
    ).toThrow();
  });

  it('keeps optional proof terms only when tactic events are absent', () => {
    const row = { name: 'Demo.termOnly', statement: '1 = 1', steps: [] };
    const [legacy] = parseLeanProofs(document([row]));
    expect(Object.hasOwn(legacy, 'term')).toBe(false);
    const term = 'Eq.refl 1';
    const [proof] = parseLeanProofs(document([{ ...row, term }]));
    expect(proof).toEqual({ ...legacy, term });
    expect(proof.outline).toBeNull();
    expect(proof.outlineReason).toMatch(/No supported tactic/);
    for (const bad of ['', 1, null, 'x'.repeat(65537)]) {
      expect(() => parseLeanProofs(document([{ ...row, term: bad }]))).toThrow();
    }
    expect(() => parseLeanProofs(document([{ ...theorem, term }]))).toThrow();
  });

  it('collapses only for display and checks hidden events before dropping them', () => {
    const folded = parseLeanProofs(recorded, { depth: 1 })[0].outline?.[0];
    expect(folded).toMatchObject({
      tactic: 'cases',
      collapsed: true,
      children: [],
      after: 'no goals',
    });
    expect(folded?.before).toContain('⊢ p');
    for (const bad of [
      { line: 0 },
      { line: 1.5 },
      { kind: 'other' },
      { before: '' },
      { after: null },
      { tactic: 123 },
      { children: {} },
      { status: 'proved' },
    ]) {
      const hidden = { ...step, children: [{ ...step, ...bad }] };
      expect(() =>
        parseLeanProofs(document([{ ...theorem, steps: [hidden] }]), { depth: 1 })
      ).toThrow();
    }
    for (const depth of [0, 13, 2.5]) expect(() => parseLeanProofs(recorded, { depth })).toThrow();
  });

  it('checks the producer, exact object shapes and unique declaration names', () => {
    const eight = Array.from({ length: 8 }, (_, i) => ({ ...theorem, name: 'Demo.t' + i }));
    expect(parseLeanProofs(document(eight))).toHaveLength(8);
    for (const bad of [
      recorded.replace('4.37.1', '4.37.0'),
      recorded.replace('"before"', '"__proto__"'),
      recorded + '{}',
      document([]),
      document([...eight, theorem]),
      document([theorem, theorem]),
      document([{ ...theorem, name: '' }]),
      document([{ ...theorem, statement: 'x'.repeat(65537) }]),
      document([{ ...theorem, steps: null }]),
      document([{ ...theorem, status: 'proved' }]),
    ])
      expect(() => parseLeanProofs(bad)).toThrow();
  });

  it('counts bytes, events across declarations and tree depth independently of display depth', () => {
    const full = { ...theorem, steps: Array(256).fill(step) };
    expect(parseLeanProofs(document([full]))[0].outline).toHaveLength(256);
    expect(() => parseLeanProofs(document([full, { ...theorem, name: 'Demo.two' }]))).toThrow();
    const large = { ...step, before: '∀'.repeat(65536) };
    const bytes = document([{ ...theorem, steps: Array(11).fill(large) }]);
    expect(bytes.length).toBeLessThan(2 * 1024 * 1024);
    expect(() => parseLeanProofs(bytes)).toThrow();
    let nested: unknown = step;
    for (let i = 1; i < 32; ++i) nested = { ...step, children: [nested] };
    expect(parseLeanProofs(document([{ ...theorem, steps: [nested] }]))).toHaveLength(1);
    const over = { ...step, children: [nested] };
    expect(() =>
      parseLeanProofs(document([{ ...theorem, steps: [over] }]), { depth: 1 })
    ).toThrow();
  });
});

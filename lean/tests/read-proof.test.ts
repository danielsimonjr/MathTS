import { readFileSync } from 'node:fs';
import { DOMParser } from '@xmldom/xmldom';
import { describe, expect, it } from 'vitest';
import { parseLeanProofs, renderLeanProof } from '../src/read/index.js';

const events = readFileSync(new URL('../tools/Outline/events.json', import.meta.url), 'utf8');
const declarations = readFileSync(new URL('./fixtures/lean-core.json', import.meta.url), 'utf8');
const cases = 'OutlineFixture.byCases';
const document = (row: object) => JSON.stringify({ leanVersion: '4.37.1', rows: [row] });

function xml(markup: string) {
  const doc = new DOMParser({
    onError: (_level, message) => {
      throw new Error(message);
    },
  }).parseFromString(markup, 'application/xml');
  expect(doc.documentElement?.localName).toBe('math');
  expect(doc.documentElement?.namespaceURI).toBe('http://www.w3.org/1998/Math/MathML');
  expect(doc.getElementsByTagName('math')).toHaveLength(1);
  expect(doc.getElementsByTagName('mtable')).toHaveLength(1);
  return doc;
}

describe('Lean proof translation', () => {
  it('renders the same steps in a MathML table and a LaTeX array for each recorded theorem', () => {
    const files = parseLeanProofs(events);
    expect(files.map((x) => x.term)).toContain('rfl');
    for (const { name, term } of files) {
      const m = renderLeanProof(events, name, 'mathml');
      const t = renderLeanProof(events, name, 'latex');
      const parsed = xml(m.content);
      expect(t.content.startsWith('\\begin{array}')).toBe(true);
      expect(t.content.endsWith('\\end{array}')).toBe(true);
      expect(t.content.split(' \\\\\n')).toHaveLength(parsed.getElementsByTagName('mtr').length);
      expect(m.stepCount).toBe(t.stepCount);
      expect(m.status).toBe('unchecked');
      expect(t.content).toContain('unchecked');
      expect(m.collapsed).toBe(false);
      if (term) {
        expect(m.stepCount).toBe(0);
        expect(m.outlineReason).toMatch(/No supported tactic/);
        expect(t.content).toContain('Proof term');
        expect(m.content).toContain(term === 'rfl' ? 'rfl' : 'h.right');
      } else {
        expect(m.stepCount).toBeGreaterThan(0);
        expect(m.outlineReason).toBeNull();
        expect(t.content).toContain('\\vdash');
        expect(m.content).toContain('<mo>⊢</mo>');
      }
    }
  });
  it('translates an elaborated direct proof into a lambda and a pair', () => {
    const swapped = 'OutlineFixture.swap';
    const latex = renderLeanProof(events, swapped, 'latex').content;
    expect(latex).toContain(
      '\\lambda p \\, q \\, h \\mapsto \\langle \\text{h.right} , \\text{h.left} \\rangle'
    );
    const markup = renderLeanProof(events, swapped, 'mathml').content;
    expect(markup).toContain('<mo>↦</mo><mo>⟨</mo><mi>h.right</mi>');
  });
  it('keeps equal tactics in distinct branches and returns to the parent goal afterwards', () => {
    const proof = renderLeanProof(events, cases, 'latex');
    expect(proof.stepCount).toBe(3);
    expect(proof.content.match(/exact hp/g)).toHaveLength(2);
    expect(proof.content).toMatch(
      /Step 1\.1, line 6.*exact hp[\s\S]*case inl[\s\S]*After 1\.1[\s\S]*Step 1\.2, line 7.*exact hp[\s\S]*case inr[\s\S]*After 1\.2[\s\S]*After 1\}/
    );
    expect(proof.content).toContain('\\forall');
    expect(proof.content).toContain('p \\lor p \\to p');
    const folded = renderLeanProof(events, cases, 'mathml', { depth: 1 });
    expect(folded.stepCount).toBe(1);
    expect(folded.collapsed).toBe(true);
    expect(folded.content).toContain('Nested steps hidden');
    expect(folded.content).not.toContain('exact hp');
    expect(folded.content).toContain('no goals');
  });
  it('preserves the order of calc goals and named steps', () => {
    const chain = renderLeanProof(events, 'OutlineFixture.chain', 'latex').content;
    expect(chain).toMatch(/\\vdash x = z[\s\S]*\\vdash x = y[\s\S]*\\vdash y = z/);
    const named = renderLeanProof(events, 'OutlineFixture.named', 'mathml').content;
    expect(named).toContain('exact step');
    expect(named).toContain('<mi>step</mi>');
  });
  it('keeps mixed term and tactic justifications without exposing hidden inline scripts', () => {
    const leaf = {
      line: 3,
      kind: 'Lean.Parser.Tactic.exact',
      tactic: 'exact k',
      before: '⊢ y = z',
      after: 'no goals',
      children: [],
    };
    const chain = {
      ...leaf,
      kind: 'Lean.calcTactic',
      tactic: 'calc\n x = y := h\n _ = z := by exact k',
      children: [leaf],
    };
    const doc = (step: object) => document({ name: 'Demo', statement: 'x = z', steps: [step] });
    const full = renderLeanProof(events, 'OutlineFixture.mixed', 'latex');
    expect(full.content).toContain('x = y := h');
    expect(full.content).toContain('by [step 1.1]');
    const nested = { ...chain, tactic: 'have h := by exact k' };
    const inline = doc({
      ...nested,
      tactic: 'have t := by have h := by exact k',
      children: [nested],
    });
    const partial = renderLeanProof(inline, 'Demo', 'mathml', { depth: 2 });
    expect(partial.collapsed).toBe(true);
    expect(partial.content).not.toContain('exact k');
  });
  it('retains only the available data for old event records and declaration-only theorems', () => {
    const old = document({ name: 'Old', statement: '1 = 1', steps: [] });
    const empty = renderLeanProof(old, 'Old', 'mathml');
    expect(xml(empty.content).documentElement?.textContent).toContain('No supported tactic');
    const theorem = renderLeanProof(declarations, 'LeanFixture.natDiv', 'latex');
    expect(theorem.stepCount).toBe(0);
    expect(theorem.content).toContain('Stored declarations');
    expect(theorem.content).toContain('Division by zero');
    expect(theorem.content).toContain('\\operatorname{div}');
    const rational = renderLeanProof(declarations, 'LeanFixture.ratDiv', 'mathml');
    expect(xml(rational.content).getElementsByTagName('mfrac')).toHaveLength(1);
    expect(rational.outlineReason).toMatch(/no proof events/);
  });
  it('rejects invalid formats, names, non-theorems, and forged source status', () => {
    expect(() => renderLeanProof(events, 'missing', 'mathml')).toThrow(RangeError);
    expect(() => renderLeanProof(declarations, 'LeanFixture.natSub', 'latex')).toThrow(RangeError);
    expect(() => Reflect.apply(renderLeanProof, undefined, [events, cases, 'html'])).toThrow(
      TypeError
    );
    expect(() => renderLeanProof(events, cases, 'latex', { depth: 0 })).toThrow();
    expect(() =>
      renderLeanProof(declarations, 'LeanFixture.guarded', 'latex', { depth: 0 })
    ).toThrow();
    const unproved = readFileSync(
      new URL('./fixtures/lean-unproved.json', import.meta.url),
      'utf8'
    );
    expect(() => renderLeanProof(unproved, 'LeanFixture.unproved', 'latex')).toThrow(
      /unapproved axiom/
    );
    const forged = document({ name: 'A', statement: 'False', steps: [], status: 'proved' });
    expect(() => renderLeanProof(forged, 'A', 'mathml')).toThrow();
  });
  it('keeps raw source, names and goals inert inside their own cells', () => {
    const name = '</mtext><script>attack</script>';
    const tactic = '\\end{array} & \\input{pwn}% # _ $\r\nnext';
    const json = document({
      name,
      statement: '<img/>',
      steps: [
        {
          line: 1,
          kind: 'Lean.Parser.Tactic.exact',
          tactic,
          before: '⊢ </mo><pwn/>',
          after: 'no goals',
          children: [],
        },
      ],
    });
    const t = renderLeanProof(json, name, 'latex').content;
    expect(t.match(/\\end\{array\}/g)).toHaveLength(1);
    expect(t).not.toContain('\\input');
    expect(t).toContain('\\&');
    expect(t).toContain('\\%');
    const parsed = xml(renderLeanProof(json, name, 'mathml').content);
    for (const tag of ['img', 'pwn', 'script'])
      expect(parsed.getElementsByTagName(tag)).toHaveLength(0);
    expect(parsed.documentElement?.textContent).toContain(name);
    expect(parsed.documentElement?.textContent).toContain('next');
  });
  it('bounds row and output growth independently of the input size', () => {
    const large = document({ name: 'Large', statement: 'x', term: 'x\n'.repeat(4096), steps: [] });
    expect(() => renderLeanProof(large, 'Large', 'mathml')).toThrow(/rendering budget/);
    const many = Array.from({ length: 8 }, () => ({
      line: 1,
      kind: 'Lean.calcTactic',
      tactic: 'calc',
      before: '+'.repeat(65536),
      after: 'no goals',
      children: [],
    }));
    expect(() =>
      renderLeanProof(document({ name: 'Large', statement: 'x', steps: many }), 'Large', 'mathml')
    ).toThrow(/rendering budget/);
  });
});

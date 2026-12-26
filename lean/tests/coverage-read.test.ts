import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  parseLeanExtraction,
  renderLeanStatement,
  type LeanApplication,
  type LeanExpression,
} from '../src/read/index.js';

const fixture = parseLeanExtraction(
  readFileSync(new URL('./fixtures/lean-core.json', import.meta.url), 'utf8')
);

const theorem = fixture.declarations.find((decl) => decl.kind === 'theorem')!;

function extract(type: LeanExpression) {
  return parseLeanExtraction(JSON.stringify({ ...fixture, declarations: [{ ...theorem, type }] }))
    .declarations[0];
}

const remainder: LeanApplication = {
  tag: 'app',
  name: 'HMod.hMod',
  args: [
    { tag: 'const', name: 'Rat' },
    { tag: 'const', name: 'a' },
    { tag: 'const', name: 'b' },
  ],
  argumentTypes: ['Type', 'Rat', 'Rat'],
  implicit: [true, false, false],
  resultType: 'Rat',
};

it('keeps rational remainder explicit without assigning integer remainder semantics', () => {
  const decl = extract(remainder);
  const result = renderLeanStatement(decl);
  expect(result.statement).toBe('Then HMod.hMod(ℚ, a, b).');
  expect(result.notes).toEqual([]);
  expect(renderLeanStatement(decl, 'latex').statement).toContain(
    '\\text{HMod.hMod}(\\mathbb{Q}, \\text{a}, \\text{b})'
  );
});

it('retains unsupported implicit syntax as escaped text even under a known operator', () => {
  const decl = extract({
    ...remainder,
    name: 'Eq',
    resultType: 'Prop',
    args: [{ tag: 'unsupported', text: '<tag>_x\u202e' }, ...remainder.args.slice(1)],
  });
  expect(renderLeanStatement(decl).statement).toBe(
    'Then Eq(\\[unsupported\\] &lt;tag&gt;\\_x�, a, b).'
  );
  expect(renderLeanStatement(decl, 'mathml').statement).toContain(
    '<mtext>[unsupported] &lt;tag&gt;_x�</mtext>'
  );
  expect(renderLeanStatement(decl, 'latex').statement).toContain(
    '\\text{[unsupported] \\textless{}tag\\textgreater{}\\_x�}'
  );
});

it('rejects malformed expression tags during extraction and on direct JavaScript calls', () => {
  const type = JSON.parse('{"tag":"unknown","text":"x"}');
  expect(() => extract(type)).toThrow(/Invalid Lean expression tag/);
  expect(() => renderLeanStatement({ ...theorem, type })).toThrow(/Unsupported Lean expression/);
});

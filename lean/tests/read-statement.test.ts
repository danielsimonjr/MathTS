import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  parseLeanExtraction,
  renderLeanStatement,
  type LeanExpression,
  type LeanApplication,
} from '../src/read/index.js';
const declarations = ['lean-core', 'lean-definitions'].flatMap(
  (file) =>
    parseLeanExtraction(
      readFileSync(new URL('./fixtures/' + file + '.json', import.meta.url), 'utf8')
    ).declarations
);
const decl = (name: string) => declarations.find((d) => d.name === 'LeanFixture.' + name)!;
const render = (type: LeanExpression) => renderLeanStatement({ ...decl('guarded'), type });
const one: LeanExpression = { tag: 'nat', value: '1' };
const two: LeanExpression = { tag: 'nat', value: '2' };
function app(
  name: string,
  resultType = 'Prop',
  args: LeanExpression[] = [one, two]
): LeanApplication {
  return {
    tag: 'app',
    name,
    resultType,
    args,
    implicit: args.map(() => false),
    argumentTypes: args.map(() => resultType),
  };
}

describe('Lean statement rendering', () => {
  it('distinguishes floor division and exact fractions across formats', () => {
    const docs = [
      [
        'natDiv',
        'Then ((1 divℕ 2) = 0).',
        String.raw`\text{Then }((1 \operatorname{div}_{\mathbb{N}} 2) = 0)\text{.}`,
        '<mo>(</mo><mn>1</mn> <mo>divℕ</mo> <mn>2</mn><mo>)</mo> <mo>=</mo>',
      ],
      [
        'ratDiv',
        'Then ((1 / 2) ≠ 0).',
        String.raw`\text{Then }(\frac{1}{2} \ne 0)\text{.}`,
        '<mfrac><mrow><mn>1</mn></mrow><mrow><mn>2</mn></mrow></mfrac> <mo>≠</mo>',
      ],
    ];
    for (const [name, md, tex, xml] of docs) {
      expect(renderLeanStatement(decl(name)).statement).toBe(md);
      expect(renderLeanStatement(decl(name), 'latex').statement).toBe(tex);
      expect(renderLeanStatement(decl(name), 'mathml').statement).toBe(
        '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mtext>Then </mtext><mo>(</mo>' +
          xml +
          ' <mn>0</mn><mo>)</mo><mtext>.</mtext></mrow></math>'
      );
      expect(renderLeanStatement(decl(name)).notes.join(' ')).toContain('by zero returns zero');
    }
  });
  it('retains shadowed and dependent references in source order', () => {
    const shadow = renderLeanStatement(decl('shadow'));
    expect(shadow.statement).toBe(
      `Let x₈ : ℕ. Assume \\_h₉ : (x₈ = 2). Let x₁₀ : ℕ. Assume \\_h₁₁ : (x₁₀ = 3). Then (x₁₀ = 3).`
    );
    expect(shadow.outline).toBeNull();
    expect(renderLeanStatement(decl('dependent')).statement).toBe(
      'Let x₅ : ℕ. Assume h₆ : (x₅ = 0). Assume h₂₇ : Eq((x₅ = 0), h₆, h₆). Then Eq((x₅ = 0), h₆, h₆).'
    );
    for (const fmt of ['markdown', 'latex', 'mathml'] as const) {
      expect(renderLeanStatement(decl('shadow'), fmt).hypotheses).toEqual([9, 11]);
      expect(renderLeanStatement(decl('dependent'), fmt).hypotheses).toEqual([6, 7]);
      expect(renderLeanStatement(decl('select'), fmt).hypotheses).toEqual([3, 4]);
    }
    expect(renderLeanStatement(decl('select')).statement).toContain('→');
    expect(renderLeanStatement(decl('opaqueValue')).notes).toContain(
      'No defining equations available.'
    );
  });
  it('handles typed operations conservatively', () => {
    expect(renderLeanStatement(decl('natSub')).statement).toContain('(x₂ ∸ y₃)');
    expect(renderLeanStatement(decl('ratSub')).statement).toContain('(x₆ − y₇)');
    expect(render(app('HDiv.hDiv', 'Int')).notes.join(' ')).toContain(
      'ceiling for a negative divisor'
    );
    expect(render(app('HMod.hMod', 'Int')).notes).toContain(
      'Remainder modulo zero returns the dividend.'
    );
    expect(render({ ...app('HDiv.hDiv', 'Int'), argumentTypes: ['Nat', 'Int'] }).statement).toBe(
      'Then HDiv.hDiv(1, 2).'
    );
    expect(render({ ...app('Int.ofNat', 'Int', [one]), argumentTypes: ['Nat'] }).statement).toBe(
      'Then cast(1,Nat → Int).'
    );
  });
  it('renders quantifiers, instances and hidden hypotheses', () => {
    const b = {
      id: 52,
      name: 'x',
      implicit: false,
      hypothesis: false,
      domain: { tag: 'const', name: 'Nat' },
      body: { tag: 'var', id: 52 },
    } as const;
    expect(render(app('Exists', 'Prop', [{ ...b, tag: 'lambda' }])).statement).toBe(
      'Then (∃ x₅₂ : ℕ, x₅₂).'
    );
    expect(render(app('Not', 'Prop', [{ ...b, tag: 'forall' }])).statement).toBe(
      'Then ¬((∀ x₅₂ : ℕ, x₅₂)).'
    );
    expect(
      render({
        ...b,
        tag: 'forall',
        domain: app('CommRing', 'Type', [{ tag: 'const', name: 'R' }]),
      }).statement
    ).toBe('Let R be a commutative ring with instance x₅₂. Then x₅₂.');
    expect(
      render({
        ...app('Eq', 'Prop', [{ ...b, tag: 'forall', hypothesis: true }, one, two]),
        implicit: [true, false, false],
      }).hypotheses
    ).toEqual([52]);
  });
  it('escapes unrecognized names in every format', () => {
    const d = { ...decl('guarded'), type: app('User.<script>_pow') };
    expect(renderLeanStatement(d).statement).toBe(String.raw`Then User.&lt;script&gt;\_pow(1, 2).`);
    expect(renderLeanStatement(d, 'latex').statement).toContain(
      String.raw`User.\textless{}script\textgreater{}\_pow`
    );
    expect(renderLeanStatement(d, 'mathml').statement).toContain(
      '<mtext>User.&lt;script&gt;_pow</mtext>'
    );
  });
  for (const [name, type, value] of [
    ['Eq', 'Prop', '(1 = 2)'],
    ['Ne', 'Prop', '(1 ≠ 2)'],
    ['LT.lt', 'Prop', '(1 &lt; 2)'],
    ['LE.le', 'Prop', '(1 ≤ 2)'],
    ['GT.gt', 'Prop', '(1 &gt; 2)'],
    ['GE.ge', 'Prop', '(1 ≥ 2)'],
    ['And', 'Prop', '(1 ∧ 2)'],
    ['Or', 'Prop', '(1 ∨ 2)'],
    ['Iff', 'Prop', '(1 ↔ 2)'],
    ['Membership.mem', 'Prop', '(1 ∈ 2)'],
    ['HAdd.hAdd', 'Int', '(1 + 2)'],
    ['HMul.hMul', 'Int', '(1 · 2)'],
    ['HPow.hPow', 'Nat', '(1 ^ 2)'],
    ['HSub.hSub', 'Int', '(1 − 2)'],
    ['HSub.hSub', 'Nat', '(1 ∸ 2)'],
    ['HDiv.hDiv', 'Int', '(1 divℤ 2)'],
    ['HDiv.hDiv', 'Nat', '(1 divℕ 2)'],
    ['HMod.hMod', 'Int', '(1 modℤ 2)'],
    ['HMod.hMod', 'Nat', '(1 modℕ 2)'],
    ['Finset.sum', 'Nat', 'Σ(1, 2)'],
    ['Finset.prod', 'Nat', 'Π(1, 2)'],
    ['Norm.norm', 'Nat', 'norm(1, 2)'],
    ['Set', 'Type', 'Set(1, 2)'],
    ['Matrix', 'Type', 'Matrix(1, 2)'],
    ['User.pow', 'Int', 'User.pow(1, 2)'],
  ])
    it(name + ' on ' + type, () =>
      expect(render(app(name, type)).statement).toBe('Then ' + value + '.')
    );
});

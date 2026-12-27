import { describe, expect, it } from 'vitest';
import { proofMath, proofText } from '../src/read/proof-math.js';

describe('Lean proof line typesetting', () => {
  it('keeps binders, arguments and grouping visible in the printed goal', () => {
    expect(proofMath('∀ (x y : Nat), x = y → x + 1 = y + 1', 'latex')).toBe(
      '\\forall ( x \\, y : \\mathbb{N} ) , x = y \\to x + 1 = y + 1'
    );
    expect(proofMath('⊢ 0 + (n + 1) = n + 1', 'mathml')).toBe(
      '<mo>⊢</mo><mn>0</mn><mo>+</mo><mo>(</mo><mi>n</mi><mo>+</mo><mn>1</mn><mo>)</mo>' +
        '<mo>=</mo><mi>n</mi><mo>+</mo><mn>1</mn>'
    );
    expect(proofMath('p ∨ q → ¬ r', 'latex')).toBe('p \\lor q \\to \\neg r');
    expect(proofMath('⊢ x < y ∧ y > z', 'mathml')).toContain(
      '<mo>&lt;</mo><mi>y</mi><mo>∧</mo><mi>y</mi><mo>&gt;</mo>'
    );
    expect(proofMath('⊢ ∃ n : Int, n ≤ 0', 'latex')).toBe(
      '\\vdash \\exists n : \\mathbb{Z} , n \\le 0'
    );
    expect(proofMath('λ x ↦ x', 'latex')).toBe('\\lambda x \\mapsto x');
  });

  it('preserves ambiguous operator meanings and printed numbers without conversion', () => {
    expect(proofMath('x / 0001', 'latex')).toBe('x / 0001');
    expect(proofMath('1.0050 + 9007199254740993', 'mathml')).toBe(
      '<mn>1.0050</mn><mo>+</mo><mn>9007199254740993</mn>'
    );
    expect(proofMath('x ^ 2 % 3', 'latex')).toBe('x \\text{\\textasciicircum{}} 2 \\% 3');
  });

  it('does not relabel parts of qualified names or reinterpret Lean identifiers', () => {
    for (const name of ['User.Nat', 'Nat.succ', 'Nat_', 'alpha', 'foo_bar', 'ℕℤ', 'constructor']) {
      expect(proofMath(name, 'mathml')).toBe('<mi>' + name + '</mi>');
    }
    expect(proofMath('h_step : Rat', 'latex')).toBe('\\text{h\\_step} : \\mathbb{Q}');
    expect(proofMath('a b : Real', 'mathml')).toBe(
      '<mi>a</mi><mspace width="0.167em"/><mi>b</mi><mo>:</mo><mi>ℝ</mi>'
    );
  });

  it('quotes case labels, goal messages, tactic text and unfamiliar syntax', () => {
    for (const s of ['case inl', 'no goals', 'f "Nat"', '«Nat»']) {
      expect(proofMath(s, 'mathml')).toBe('<mtext>' + s + '</mtext>');
      expect(proofMath(s, 'latex')).toBe('\\texttt{' + s + '}');
    }
    expect(proofText('| inl hp => exact hp', 'latex')).toBe(
      '\\texttt{| inl hp =\\textgreater{} exact hp}'
    );
    const hostile = '\\end{aligned}&%#$_^~';
    expect(proofMath(hostile, 'latex')).toBe(
      '\\texttt{\\textbackslash{}end\\{aligned\\}\\&\\%\\#\\$\\_\\textasciicircum{}\\textasciitilde{}}'
    );
    expect(proofText('a<&>\0\u202e\ud800', 'mathml')).toBe('<mtext>a&lt;&amp;&gt;���</mtext>');
    expect(proofMath('<script>', 'mathml')).toBe('<mo>&lt;</mo><mi>script</mi><mo>&gt;</mo>');
  });
});

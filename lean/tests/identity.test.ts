import { describe, expect, it } from 'vitest';
import { toLeanIdentity } from '../src/index.js';
import { checkLeanIdentities } from '../src/node.js';

const x = { type: 'SymbolNode', name: 'x' };
const one = { type: 'ConstantNode', value: 1 };

describe('preview arithmetic claims', () => {
  it('shares binders across both sides while retaining all denominator guards', () => {
    const left = { type: 'OperatorNode', op: '/', fn: 'divide', args: [x, x] };
    const claim = { left, right: one, witness: { x: '-1/3' } };
    const item = toLeanIdentity(claim);
    expect(item.name).toBe('cert0');
    expect(item.hypotheses).toEqual(['x0 ≠ (0 : Rat)']);
    expect(item.source).toContain('(h0 : x0 ≠ (0 : Rat))');
    expect(item.source).toContain(':= by grind');
    expect(item.variables).toEqual([{ name: 'x', lean: 'x0' }]);
    expect(() => toLeanIdentity({ ...claim, witness: { x: '0' } })).toThrow('nonzero');
    expect(() => toLeanIdentity({ ...claim, witness: { other: '1' } })).toThrow('witness');
  });
  it('never uses symbol names as source and rejects injected terms', async () => {
    const bad = { type: 'SymbolNode', name: '\n#eval IO.println "run"\n' };
    expect(toLeanIdentity({ left: bad, right: bad }).source).not.toContain('#eval');
    expect(() => toLeanIdentity({ left: one, right: one }, -1)).toThrow();
    await expect(checkLeanIdentities([{ left: 'by sorry', right: one }])).rejects.toThrow();
    await expect(checkLeanIdentities([])).rejects.toThrow();
  });
});

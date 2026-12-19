import { runtimeFunction } from '../../helpers/runtime-surface.js';
import { describe, it, expect } from 'vitest';
import { create, all } from '../../../src/index.js';
import { chainTypedFromInstance, createChain } from '../../../src/instance/chain-create.js';

describe('G20 chain implementation branches (#1575)', () => {
  it('chainTypedFromInstance rejects non-typed values', () => {
    expect(chainTypedFromInstance(null)).toBeUndefined();
    expect(chainTypedFromInstance({})).toBeUndefined();
  });

  it('import registers new chain methods via the instance on listener', () => {
    const math = create(all);
    const calls: string[] = [];
    math.on('import', (name: unknown) => {
      if (typeof name === 'string') calls.push(name);
    });
    const custom = math.factory('customChain', [], () => (x: unknown) => x);
    math.import({ customChain: custom });
    expect(calls).toContain('customChain');
    expect(typeof math.chain(1).customChain).toBe('function');
    expect(math.chain(5).customChain().done()).toBe(5);
  });

  it('createChain builds a working fluent chain', () => {
    const math = create(all);
    const { chain, Chain } = createChain(math as Record<string, unknown>, {
      on: math.on.bind(math),
    });
    expect(chain(2).add(3).done()).toBe(5);
    expect(new Chain(4).multiply(2).done()).toBe(8);
    expect(String(chain(math.complex(1, 2)))).toMatch(/Chain|1|2/);
  });

  it('Chain constructor, fromJSON, and nested chain unwrap values', () => {
    const math = create(all);
    const ChainCtor = math.Chain;
    const c = new ChainCtor(math.chain(2));
    expect(c.type).toBe('Chain');
    expect(c.done()).toBe(2);
    const revived = ChainCtor.fromJSON({ value: 7 });
    expect(revived.done()).toBe(7);
    const bareCall = runtimeFunction(ChainCtor);
    expect(() => bareCall(3)).toThrow(/Constructor must be called with the new operator/);
  });
});

import { describe, it, expect } from 'vitest';
import * as host from '@danielsimonjr/mathts-functions';
import * as domain from '@danielsimonjr/mathts-arithmetic';
import * as internal from '@danielsimonjr/mathts-arithmetic/internal';
import { factory_sqrt } from '@danielsimonjr/mathts-functions/internal/factories';

describe('arithmetic package identity', () => {
  it('re-exports all 128 root bindings by reference', () => {
    const keys = Object.keys(domain) as (keyof typeof domain)[];
    expect(keys).toHaveLength(128);
    for (const key of keys) expect(host[key]).toBe(domain[key]);
  });
  it('shares the factory creators and activated square root', () => {
    for (const [key, creator] of Object.entries(internal)) {
      if (key.startsWith('create') && key in host)
        expect(host[key as keyof typeof host]).toBe(creator);
    }
    expect(host.createAbs).toBe(internal.createAbs);
    expect(host.inv).toBe(internal.arithmeticFactories.inverse);
    expect(factory_sqrt).toBe(internal.arithmeticFactories.sqrt);
  });
});

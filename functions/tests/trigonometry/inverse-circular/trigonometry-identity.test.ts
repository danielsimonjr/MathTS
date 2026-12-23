import { describe, it, expect } from 'vitest';
import * as host from '@danielsimonjr/mathts-functions';
import * as domain from '@danielsimonjr/mathts-trigonometry';
import * as internal from '@danielsimonjr/mathts-trigonometry/internal';
import { factory_atan2 } from '@danielsimonjr/mathts-functions/internal/factories';

describe('trigonometry package identity', () => {
  it('re-exports all 47 root bindings by reference', () => {
    const keys = Object.keys(domain) as (keyof typeof domain)[];
    expect(keys).toHaveLength(47);
    for (const key of keys) expect(host[key]).toBe(domain[key]);
  });
  it('shares the factory creators and activated collection atan2', () => {
    for (const [key, creator] of Object.entries(internal)) {
      if (key.startsWith('create') && key in host)
        expect(host[key as keyof typeof host]).toBe(creator);
    }
    expect(host.createAtan2).toBe(internal.createAtan2);
    expect(factory_atan2).toBe(internal.factoryAtan2);
  });
});

import * as kernels from '../src/native.js';
import * as functions from '@danielsimonjr/mathts-functions';
import * as statistics from '@danielsimonjr/mathts-statistics';
import { describe, it, expect } from 'vitest';
import {
  chiSquaredCDF as fromFunctions,
  normalCDF as normalFunctions,
} from '@danielsimonjr/mathts-functions';
import {
  chiSquaredCDF as fromStatistics,
  normalCDF as normalStatistics,
} from '@danielsimonjr/mathts-statistics';

describe('D7 one distribution owner', () => {
  it('shares distribution implementations with functions', () => {
    expect(fromStatistics).toBe(fromFunctions);
    expect(normalStatistics).toBe(normalFunctions);
  });
});

it('shares the statistics API except for the former kernel-only exports', () => {
  for (const [name, value] of Object.entries(statistics)) {
    // The statistics root also exposes the native helpers that used to have
    // their own entry. Do not widen the functions root to expose those helpers.
    if (!Object.hasOwn(functions, name)) {
      expect(Object.hasOwn(kernels, name), name).toBe(true);
    } else {
      expect(Reflect.get(functions, name), name).toBe(value);
    }
  }
});

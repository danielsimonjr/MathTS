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

it('shares every public statistics binding with functions', () => {
  for (const [name, value] of Object.entries(statistics)) {
    expect(Reflect.get(functions, name), name).toBe(value);
  }
});

import { Unit } from '@danielsimonjr/mathts-core';
import { validPair } from './catalog.mjs';

/** Use the same case-sensitive unit allowlist on desktop and in the browser worker. */
export function convertUnit(value: number, from: string, to: string): number {
  if (!Number.isFinite(value) || !validPair(from, to))
    throw new Error('Choose compatible units and a finite value.');
  const answer = new Unit(value, from).toNumeric(to);
  if (typeof answer !== 'number' || !Number.isFinite(answer))
    throw new Error('Conversion out of range.');
  return answer;
}

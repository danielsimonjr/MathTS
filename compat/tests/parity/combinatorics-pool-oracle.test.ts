import { expect, it } from 'vitest';
import { sweepPool } from './sweep.js';

it.each(['combinations', 'composition', 'permutations'])(
  'matches %s on inputs built by each library',
  (name) => {
    expect([...sweepPool({ only: [name] }).labels]).toEqual([]);
  }
);

import { expect, it } from 'vitest';
import { sweepPool } from './sweep.js';

it.each(['diag', 'diff', 'row', 'column', 'partitionSelect'])(
  'matches %s for matrices from each library',
  (name) => {
    expect([...sweepPool({ only: [name] }).labels]).toEqual([]);
  }
);

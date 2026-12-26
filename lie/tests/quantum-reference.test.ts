import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Fraction } from '@danielsimonjr/mathts-core';
import { evaluateLaurent } from '@danielsimonjr/mathts-algebra';
import { quantumDimension, vectorRMatrix } from '../src/index.js';

interface Reference {
  q: string;
  integers: string[];
  exterior: string[][];
  flipped: string[][];
}

const rows = readFileSync(new URL('./fixtures/quantum.jsonl', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line) as Reference);

it('retains the three exact specializations', () => {
  expect(rows.map((r) => r.q)).toEqual(['2', '3/2', '-2/3']);
});
for (const row of rows) {
  const q = new Fraction(row.q);
  it('QuantumGroup.qInt and qBinomial at q = ' + row.q, () => {
    expect(row.integers).toHaveLength(8);
    row.integers.forEach((expected, m) => {
      expect(evaluateLaurent(quantumDimension('A1', [m]), [q]).toFraction()).toBe(expected);
    });
    expect(row.exterior).toHaveLength(4);
    row.exterior.forEach((expected, i) => {
      const rank = i + 2;
      expect(expected).toHaveLength(rank);
      expected.forEach((value, j) => {
        const highest = Array.from({ length: rank }, (_, k) => Number(j === k));
        expect(evaluateLaurent(quantumDimension('A' + rank, highest), [q]).toFraction()).toBe(
          value
        );
      });
    });
  });
  it('QuantumGroup.jimboRMatrix at q = ' + row.q, () => {
    // Result 868 acts by PR. Flip the output tensor indices only, keeping each input column fixed.
    const r = vectorRMatrix(3, 'gl');
    const columns = Array.from({ length: r.size }, () => Array<string>(r.size).fill('0'));
    for (const entry of r.entries) {
      const output = 3 * (entry.row % 3) + Math.floor(entry.row / 3);
      columns[entry.column][output] = evaluateLaurent(entry.value, [q]).toFraction();
    }
    expect(columns).toEqual(row.flipped);
  });
}

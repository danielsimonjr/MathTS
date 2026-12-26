import { expect, it } from 'vitest';
import { islocalmax2 } from '@danielsimonjr/mathts-statistics';
import { arrayMesh, eulerCharacteristic } from '@danielsimonjr/mathts-geometry';
import {
  cubicalComplex,
  cubicalChains,
  chainHomology,
  persistenceBarcode,
} from '../../topology/src/index.js';

it('matches the mesh Euler characteristic on closed pixel grids', () => {
  for (const grid of [
    [
      [1, 1, 1],
      [1, 0, 1],
      [1, 1, 1],
    ],
    [[1, 0, 1]],
    [
      [1, 1],
      [1, 1],
    ],
  ]) {
    const cells = grid.flatMap((row, i) => row.flatMap((x, j) => (x ? [[i, j]] : [])));
    const groups = chainHomology(cubicalChains(cubicalComplex(cells)));
    expect(groups.reduce((s, h, i) => s + (i % 2 ? -1 : 1) * h.freeRank, 0)).toBe(
      eulerCharacteristic(arrayMesh(grid))
    );
  }
});

it('matches descending four-neighbor prominence for every finite persistence lifetime', () => {
  const grid = [
    [0, 0, 0, 0, 0],
    [0, 9, 2, 6, 0],
    [0, 3, 5, 1, 0],
    [0, 7, 4, 8, 0],
    [0, 0, 0, 0, 0],
  ];
  const heights = grid.flat();
  const f = heights.map((h, i) => ({ face: [i], value: -h }));
  for (const [i, h] of heights.entries()) {
    for (const j of [i - 1, i - 5]) {
      if (j < 0 || (j === i - 1 && i % 5 === 0)) continue;
      f.push({ face: [j, i], value: -Math.min(h, heights[j]) });
    }
  }
  const finite = persistenceBarcode(f, 2).filter(
    (x) => x.dimension === 0 && Number.isFinite(x.death)
  );
  expect(finite).toHaveLength(4);
  for (const b of finite) {
    const index = heights.indexOf(-b.birth);
    const lifetime = b.death - b.birth;
    expect(islocalmax2(grid, { connectivity: 4, minProminence: lifetime }).flat()[index]).toBe(
      true
    );
    expect(
      islocalmax2(grid, { connectivity: 4, minProminence: lifetime + 0.5 }).flat()[index]
    ).toBe(false);
  }
});

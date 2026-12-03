import { all as compatAll, create as createCompat } from '@danielsimonjr/mathts-compat';
import { all, create } from 'mathjs';
import { expect, it } from 'vitest';

const examples = [
  'rotate([1, 0, 0], unit("90deg"), [0, 0, 1])',
  'rotate(matrix([1, 0, 0]), unit("90deg"), matrix([0, 0, 1]))',
  'rotationMatrix(unit("90deg"), [0, 0, 1])',
  'unit("90deg").toNumeric("rad")',
];

it.each([20, 64, 80])('preserves angular-unit precision at %i digits', (precision) => {
  const config = { number: 'BigNumber', precision } as const;
  const shim = createCompat(compatAll, config);
  const oracle = create(all, config);
  const compare = () => {
    for (const example of examples) {
      expect(String(shim.evaluate(example))).toBe(String(oracle.evaluate(example)));
    }
  };
  compare();
  shim.config({ precision: precision + 5 });
  oracle.config({ precision: precision + 5 });
  compare();
});

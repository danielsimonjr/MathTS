import { isMatrixLikeValue, keepSurface } from './mathjs-parity-g02.js';

type ShapeFn = (...args: unknown[]) => unknown;

/** Builds the typed dispatcher used to validate bigint shape dimensions. */
export type ShapeRegistry = (
  name: string,
  signatures: Record<string, (...args: never[]) => unknown>
) => ShapeFn;

const dimension = 'number | BigNumber';

/** Match the compatibility registry's implicit conversion for scalar bigint dimensions. */
export function withShapeBigintDimensions(
  name: 'identity' | 'ones' | 'zeros',
  construct: ShapeFn,
  getTyped: () => ShapeRegistry
): ShapeFn {
  const getDimensions = (value: unknown): unknown[] => {
    if (!isMatrixLikeValue(value)) return [];
    const dimensions = (value as { valueOf(): unknown }).valueOf();
    return Array.isArray(dimensions) ? dimensions : [];
  };
  const hasBigint = (values: unknown[]): boolean =>
    values.some((value) => typeof value === 'bigint');
  const fromDimensions: ShapeFn = (...args) => {
    const dimensions = getDimensions(args[0]);
    if (hasBigint(dimensions)) {
      throw new Error(
        name === 'identity' && dimensions.length > 2
          ? 'Vector containing two values expected'
          : `Parameters in function ${name} must be positive integers`
      );
    }
    return construct(...args);
  };

  let dispatch: ShapeFn | undefined;
  return keepSurface(construct, (...args: unknown[]) => {
    if (!hasBigint(args) && !hasBigint(getDimensions(args[0]))) return construct(...args);

    dispatch ??= getTyped()(name, {
      '': construct,
      Array: fromDimensions,
      Matrix: fromDimensions,
      'Array | Matrix, string': fromDimensions,
      ...(name === 'identity'
        ? {
            string: construct,
            [dimension]: construct,
            [`${dimension}, string`]: construct,
            [`${dimension}, ${dimension}`]: construct,
            [`${dimension}, ${dimension}, string`]: construct,
          }
        : {
            [`...${dimension} | string`]: (size: unknown[]) => construct(...size),
          }),
    });
    return dispatch(...args);
  });
}

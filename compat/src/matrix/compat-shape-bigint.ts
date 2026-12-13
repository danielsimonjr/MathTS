import { defineLazyTypedSurface } from '../function-metadata.js';
import { isMatrixLikeValue, keepSurface } from '../parity/mathjs-parity-g02.js';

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
  getTyped: () => ShapeRegistry,
  invoke: ShapeFn,
  finish: (value: unknown) => unknown
): ShapeFn {
  const getDimensions = (value: unknown): unknown[] => {
    if (!isMatrixLikeValue(value)) return [];
    const dimensions = (value as { valueOf(): unknown }).valueOf();
    return Array.isArray(dimensions) ? dimensions : [];
  };
  const hasBigint = (values: unknown[]): boolean =>
    values.some((value) => typeof value === 'bigint');
  const fromDimensions = (value: unknown, ...format: unknown[]): unknown => {
    if (name === 'identity') {
      const dimensions = getDimensions(value);
      if (hasBigint(dimensions)) {
        throw new Error(
          dimensions.length > 2
            ? 'Vector containing two values expected'
            : 'Parameters in function identity must be positive integers'
        );
      }
    }
    return invoke(value, ...format);
  };
  const fromFormattedDimensions = (value: unknown, format: unknown): unknown =>
    fromDimensions(value, format);

  let dispatch: ShapeFn | undefined;
  const getDispatch = (): ShapeFn =>
    (dispatch ??= getTyped()(
      name,
      name === 'identity'
        ? {
            '': () => invoke(),
            string: (format: unknown) => invoke(format),
            [dimension]: (size: unknown) => invoke(size),
            [`${dimension}, string`]: (size: unknown, format: unknown) => invoke(size, format),
            [`${dimension}, ${dimension}`]: (rows: unknown, columns: unknown) =>
              invoke(rows, columns),
            [`${dimension}, ${dimension}, string`]: (
              rows: unknown,
              columns: unknown,
              format: unknown
            ) => invoke(rows, columns, format),
            Array: fromDimensions,
            'Array,string': fromFormattedDimensions,
            Matrix: fromDimensions,
            'Matrix,string': fromFormattedDimensions,
          }
        : {
            '': () => invoke(),
            [`...${dimension} | string`]: (size: unknown[]) => invoke(...size),
            Array: (value: unknown, format?: unknown) =>
              format === undefined ? fromDimensions(value) : fromDimensions(value, format),
            Matrix: fromDimensions,
            'Array | Matrix, string': fromFormattedDimensions,
          }
    ));
  const shape = keepSurface(construct, (...args: unknown[]) =>
    hasBigint(args) || (name === 'identity' && hasBigint(getDimensions(args[0])))
      ? getDispatch()(...args)
      : finish(construct(...args))
  );
  defineLazyTypedSurface(shape, getDispatch);
  return shape;
}

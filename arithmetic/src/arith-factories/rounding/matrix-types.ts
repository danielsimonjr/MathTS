import type {
  createMatAlgo12xSfs,
  createMatAlgo14xDs,
} from '@danielsimonjr/mathts-core/factory-substrate';

/** Dense matrix input accepted by element-wise rounding algorithms. */
export type DenseInput = Parameters<ReturnType<typeof createMatAlgo14xDs>>[0];

/** Sparse matrix input accepted by element-wise rounding algorithms. */
export type SparseInput = Parameters<ReturnType<typeof createMatAlgo12xSfs>>[0];

/** Matrix output returned by dense or sparse rounding algorithms. */
export type MatrixResult =
  | ReturnType<ReturnType<typeof createMatAlgo12xSfs>>
  | ReturnType<ReturnType<typeof createMatAlgo14xDs>>;

/** Dense or sparse matrix supporting size, storage kind, and nested-array extraction. */
export type RoundingMatrix = (DenseInput | SparseInput) & {
  size(): number[];
  storage(): string;
  valueOf(): unknown[] | unknown[][];
};

/** Type guard narrowing a rounding matrix input to its dense storage representation. */
export function isDenseRoundingInput(y: RoundingMatrix): y is RoundingMatrix & DenseInput {
  return y.storage() === 'dense';
}

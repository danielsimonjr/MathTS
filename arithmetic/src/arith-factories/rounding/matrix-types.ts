import type {
  createMatAlgo12xSfs,
  createMatAlgo14xDs,
} from '@danielsimonjr/mathts-core/factory-substrate';
export type DenseInput = Parameters<ReturnType<typeof createMatAlgo14xDs>>[0];
export type SparseInput = Parameters<ReturnType<typeof createMatAlgo12xSfs>>[0];
export type MatrixResult =
  | ReturnType<ReturnType<typeof createMatAlgo12xSfs>>
  | ReturnType<ReturnType<typeof createMatAlgo14xDs>>;
export type RoundingMatrix = (DenseInput | SparseInput) & {
  size(): number[];
  storage(): string;
  valueOf(): unknown[] | unknown[][];
};
export function isDenseRoundingInput(y: RoundingMatrix): y is RoundingMatrix & DenseInput {
  return y.storage() === 'dense';
}

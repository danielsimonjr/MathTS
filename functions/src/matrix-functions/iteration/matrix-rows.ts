/** Matrix algorithm options accepted by a typed dispatch suite. */
export interface MatrixDispatchAlgorithms {
  SS: (...args: never[]) => { _size: number[] };
  DS: (...args: never[]) => { _size: number[] };
  SD?: (...args: never[]) => { _size: number[] };
  Ss?: (...args: never[]) => { _size: number[] };
  scalar?: string;
}

/** Narrowed supertype accepted by createMatrixAlgorithmSuite without runtime wrappers. */
export type MatrixDispatchOptions = Pick<MatrixDispatchAlgorithms, 'scalar'>;

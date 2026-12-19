import type { createMatrixAlgorithmSuite } from '@danielsimonjr/mathts-core/factory-substrate';

type Suite = ReturnType<typeof createMatrixAlgorithmSuite>;
type Leaf = (...args: never[]) => { _size: number[] };
interface Algorithms {
  SS: Leaf;
  DS: Leaf;
  SD?: Leaf;
  Ss?: Leaf;
  scalar?: string;
}

/** Register matrix kernels whose input fields depend on the dispatch signature. */
export function matrixDispatchRows(suite: Suite, algorithms: Algorithms): ReturnType<Suite> {
  // The suite supplies concrete arguments after typed dispatch. Its public callback
  // type instead asks each leaf to handle every possible matrix.
  const options: Pick<Algorithms, 'scalar'> = algorithms;
  return suite(options);
}

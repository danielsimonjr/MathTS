import type * as substrate from '@danielsimonjr/mathts-core/factory-substrate';

type Suite = ReturnType<typeof substrate.createMatrixAlgorithmSuite>;
type Options = Parameters<Suite>[0];
type Algorithm<K extends keyof typeof substrate> = ReturnType<
  Extract<(typeof substrate)[K], (...args: never[]) => unknown>
>;

// Core describes the complete matrix interface. Each kernel accepts only the
// storage fields it reads. Keep the actual factory signatures for each slot.
type Pair = Algorithm<'createMatAlgo01xDSid' | 'createMatAlgo02xDS0' | 'createMatAlgo03xDSf'>;
type Scalar = Algorithm<'createMatAlgo10xSids' | 'createMatAlgo11xS0s' | 'createMatAlgo12xSfs'>;
type KernelOptions = Omit<Options, 'SS' | 'DS' | 'SD' | 'Ss' | 'sS'> & {
  SS?: Algorithm<
    | 'createMatAlgo04xSidSid'
    | 'createMatAlgo05xSfSf'
    | 'createMatAlgo06xS0S0'
    | 'createMatAlgo07xSSf'
    | 'createMatAlgo09xS0Sf'
  >;
  DS?: Pair;
  SD?: Pair;
  Ss?: Scalar;
  sS?: Scalar | false;
};

/** Matrix algorithm suite builder accepting full or kernel-narrowed algorithm options. */
export type MatrixSuite = (options: Options | KernelOptions) => ReturnType<Suite>;

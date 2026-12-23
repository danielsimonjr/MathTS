/**
 * Matrix constructors, special matrices, image-processing kernels, and
 * structure predicates (#1705).
 *
 * @packageDocumentation
 */

export {
  magic,
  rosser,
  wilkinson,
  invpascal,
  fiedler_companion,
  fiedlerCompanion,
  convolution_matrix,
  convolutionMatrix,
  toeplitz,
  type InvPascalKind,
  type ConvolutionMode,
  type ToeplitzResult,
} from './matlab-constructors.js';

export { gallery, type GalleryName } from './gallery.js';

export {
  BoxMatrix,
  CrossMatrix,
  DiamondMatrix,
  DiskMatrix,
  GaussianMatrix,
  GaborMatrix,
  ShenCastanMatrix,
  type KernelRadiusSpec,
  type KernelWidthSpec,
  type ScaleKernelSpec,
  type GaussianMatrixOptions,
  type GaborMatrixOptions,
  type ShenCastanMatrixOptions,
} from './image-kernels.js';

export {
  CauchyMatrix,
  JordanMatrix,
  PermutationMatrix,
  ReflectionMatrix,
  ScalingMatrix,
  ShearingMatrix,
  SymmetricMatrix,
  HermitianMatrix,
  LowerTriangularMatrix,
  UpperTriangularMatrix,
  OrthogonalMatrix,
  BlockLowerTriangularMatrix,
  BlockUpperTriangularMatrix,
  type SymmetryMode,
  type JordanBlockSpec,
} from './mathematica-builders.js';

export {
  issymmetric,
  ishermitian,
  isdiag,
  istril,
  istriu,
  isbanded,
  SquareMatrixQ,
  VectorQ,
  SymmetricMatrixQ,
  AntisymmetricMatrixQ,
  HermitianMatrixQ,
  AntihermitianMatrixQ,
  DiagonalMatrixQ,
  LowerTriangularMatrixQ,
  UpperTriangularMatrixQ,
  OrthogonalMatrixQ,
  type OrthogonalityOptions,
  NormalMatrixQ,
  PositiveDefiniteMatrixQ,
  PositiveSemidefiniteMatrixQ,
  NegativeDefiniteMatrixQ,
  NegativeSemidefiniteMatrixQ,
  IndefiniteMatrixQ,
  DiagonalizableMatrixQ,
  type SkewFlag,
  type TriangularPredicateOptions,
} from './matrix-predicates.js';

export type {
  ComplexEntry,
  ScalarEntry,
  BoxedMatrixLike,
  ComplexOrRealMatrixInput,
  SpecialMatrixVectorInput,
  ComplexVectorInput,
} from './matrix-input.js';

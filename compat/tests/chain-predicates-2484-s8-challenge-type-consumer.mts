// Slice 8 challenge fixture (Refs #2484, Refs #1855). mathjs 15.3.0 declares
// `isFinite(A: MathCollection): MathCollection`, so both calls below compile
// against `mathjs`; both runtimes return a collection of booleans
// (`isFinite(sparse([[1, 0]]))` is a SparseMatrix `[[true, true]]`).
import { all, create, type MathCollection } from '@danielsimonjr/mathts-compat';

const math = create(all);

declare const collection: MathCollection;

export const finiteCollection: MathCollection = math.isFinite(collection);
export const finiteSparse: MathCollection = math.isFinite(math.sparse([[1, 0]]));

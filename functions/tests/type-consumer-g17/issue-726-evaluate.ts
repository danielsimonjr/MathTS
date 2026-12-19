/** Exact repro from dogfood #726 (GPU types + evaluate) */
import { evaluate } from '@danielsimonjr/mathts-functions';

const v: number = evaluate('1+1');

type MustBeFalse<T extends false> = T;

// evaluate(string) is number, not string
const bad = evaluate('1+1');
export type EvaluateReturnsNoString = MustBeFalse<typeof bad extends string ? true : false>;

export { v, bad };

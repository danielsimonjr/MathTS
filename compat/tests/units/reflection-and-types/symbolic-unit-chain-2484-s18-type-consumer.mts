// Slice 18 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` `fraction(denominator)`, `rationalize`
// and `splitUnit` chain assertions, plus the direct calls behind them.
import {
  all,
  create,
  type Fraction,
  type MathJsChain,
  type MathNode,
  type Unit,
} from '@danielsimonjr/mathts-compat';

const math = create(all);

export const frac: MathJsChain<Fraction> = math.chain('123').fraction(2);
export const node: MathJsChain<MathNode> = math.chain('1.23').rationalize();
export const parts: MathJsChain<Unit[]> = math.chain(math.unit('furlong')).splitUnit([]);
export const direct: Fraction = math.fraction('3', 2);
export const details: string[] = math.rationalize('x/2+1', true).variables;
export const scoped: MathNode = math.rationalize('x/2+1', { x: 1 });
export const split: Unit[] = math.splitUnit(math.unit('1.5 ft'), ['ft', 'inch']);

// A boolean `detailed` that is not a literal types as the union (review F1).
declare const flag: boolean;
const either: MathNode | { variables: string[] } = math.rationalize('x', {}, flag);
void either;

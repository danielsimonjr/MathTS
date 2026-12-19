/** Exact repro from dogfood #737 */
import { create, all } from '@danielsimonjr/mathts-compat';
import { sin } from '@danielsimonjr/mathts-trigonometry';

const math = create(all);
const n: number = math.add(1, 2);
const s: number = sin(0);

type MustBeFalse<T extends false> = T;

// add(number, number) is number, not string
const bad = math.add(1, 2);
export type AddReturnsNoString = MustBeFalse<typeof bad extends string ? true : false>;

export { n, s, bad };

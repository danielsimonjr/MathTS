// Challenge F1 (Refs #2484, Refs #1855): mathjs 15.3.0 declares the named
// `createUnit` export with the same Unit result as the instance method, and
// both runtimes return a Unit from it.
import { createUnit, type Unit } from '@danielsimonjr/mathts-compat';

export const named: Unit = createUnit('s14chal', '1 m');
export const record: Unit = createUnit({ s14chal2: '2 m' });

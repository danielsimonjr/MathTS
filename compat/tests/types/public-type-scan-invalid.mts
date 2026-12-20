// Negative type fixture (Refs #2691): each INVALID line is a call the public compat
// declarations reject. `public-type-scan-consumer-2691.test.ts` compiles this file and
// checks that every INVALID line is reported.
import { type MathScope } from '@danielsimonjr/mathts-compat';

const numericScope: MathScope<number> = { a: 3 };

numericScope.a(2); // INVALID: Explicit numeric bindings are not callable.

// Slice 14 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` `createUnit` assertions. Both runtimes
// return a `Unit` for a name, a name with a definition, and a record.
import { all, create, type MathJsChain, type Unit } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const byName: Unit = math.createUnit('s14foo');
export const byDefinition: Unit = math.createUnit('s14bar', '2 m', { override: false });
export const byObject: Unit = math.createUnit('s14baz', {
  definition: '3 m',
  aliases: ['s14bazs'],
});
export const byRecord: Unit = math.createUnit({ s14qux: '4 m', s14quux: { definition: '5 m' } });
export const chained: MathJsChain<Unit> = math.chain(math.createUnit('s14fresnel'));

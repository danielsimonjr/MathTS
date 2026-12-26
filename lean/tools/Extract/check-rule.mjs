import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, simplify } from '@danielsimonjr/mathts-functions';
import { reviewNatRule } from './rewrite.mjs';

const data = JSON.parse(
  readFileSync(new URL('../../tests/fixtures/lean-translation.json', import.meta.url), 'utf8')
);
data.declarations = data.declarations.filter((d) => d.name === 'LeanTranslation.natSwap');
const source = {
  repository: 'https://github.com/danielsimonjr/MathTS',
  commit: 'working tree',
  license: 'MIT',
};
const generate = () => reviewNatRule(JSON.stringify(data), source);
const { rule, property, status } = generate();
assert.equal(status, 'unchecked');
assert.match(property, /x0 < x1/);
assert.equal(simplify(parse('1 + 2'), [rule]).toString(), '2 + 1');
for (const text of [
  '2+1',
  '2+2',
  'x+y',
  '2*3',
  '1.5+2',
  '0+(-1)',
  '1+9007199254740991',
  '1+9007199254740992',
]) {
  const node = parse(text);
  assert.equal(rule(node), node);
}
const theorem = data.declarations[0];
const second = theorem.type.body;
const guard = second.body;
second.body = guard.body;
assert.throws(generate, /strict order/);
second.body = guard;
guard.domain.name = 'LE.le';
guard.domain.args[1].name = 'instLENat';
assert.throws(generate, /strict order/);
guard.domain.name = 'LT.lt';
guard.domain.args[1].name = 'instLTNat';
const lhs = guard.body.args[1];
guard.body.args[2] = lhs;
assert.throws(generate, /commutativity/);
data.declarations.push(
  JSON.parse(
    JSON.stringify({ ...theorem, name: 'Other' }, (key, value) =>
      key === 'id' ? value + 1000 : value
    )
  )
);
assert.throws(generate, /single theorem/);
console.log('Checked opt-in Nat rule, order, arithmetic domain and refusals.');

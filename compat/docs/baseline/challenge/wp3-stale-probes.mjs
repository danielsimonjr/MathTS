#!/usr/bin/env node
/**
 * WP3 of plan-1855.md claims named ConstantNode constructor identity is false
 * and that fresh Complex enumerates an extra `type` key. Issue #2432's 2026-12-07
 * audit says both already match mathjs. This probe records the live values.
 */
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';

const node = new compat.ConstantNode(2);
const namedCtor = node.constructor === compat.ConstantNode;
const defaultCtor = new compat.default.ConstantNode(2).constructor === compat.default.ConstantNode;
const mathjsCtor = new mathjs.ConstantNode(2).constructor === mathjs.ConstantNode;

const dense = new compat.DenseMatrix([[1]], 'number');
const namedDenseProto = Object.getPrototypeOf(dense) === compat.DenseMatrix.prototype;
const inst = compat.create(compat.all);
const instDense = new inst.DenseMatrix([[1]], 'number');
const instanceDenseProto = Object.getPrototypeOf(instDense) === inst.DenseMatrix.prototype;
const mathjsDense = new mathjs.DenseMatrix([[1]], 'number');
const mathjsDenseProto = Object.getPrototypeOf(mathjsDense) === mathjs.DenseMatrix.prototype;

const sparseKeys = Object.keys(new compat.SparseMatrix([[1]]));
const mathjsSparseKeys = Object.keys(new mathjs.SparseMatrix([[1]]));
const complexKeys = Object.keys(new compat.Complex(2, -3));
const mathjsComplexKeys = Object.keys(new mathjs.Complex(2, -3));
const unitNames = Object.getOwnPropertyNames(compat.unit('5 cm'));
const mathjsUnitNames = Object.getOwnPropertyNames(mathjs.unit('5 cm'));

const out = {
  constantNodeNamedConstructorIsSelf: namedCtor,
  constantNodeDefaultConstructorIsSelf: defaultCtor,
  constantNodeMathjsConstructorIsSelf: mathjsCtor,
  planWp3ClaimNamedConstantNodeFalse: namedCtor === false,
  complexOwnKeysCompat: complexKeys,
  complexOwnKeysMathjs: mathjsComplexKeys,
  planWp3ClaimExtraTypeKey: complexKeys.includes('type') && !mathjsComplexKeys.includes('type'),
  namedDensePrototypeIsConstructorPrototype: namedDenseProto,
  instanceDensePrototypeIsConstructorPrototype: instanceDenseProto,
  mathjsDensePrototypeIsConstructorPrototype: mathjsDenseProto,
  sparseKeysCompat: sparseKeys,
  sparseKeysMathjs: mathjsSparseKeys,
  unitOwnNamesCompat: unitNames,
  unitOwnNamesMathjs: mathjsUnitNames,
  remaining2432: {
    namedDenseProtoMismatch: namedDenseProto !== mathjsDenseProto,
    sparseKeyMismatch: JSON.stringify(sparseKeys) !== JSON.stringify(mathjsSparseKeys),
    unitNameMismatch: JSON.stringify(unitNames) !== JSON.stringify(mathjsUnitNames),
  },
};
console.log(JSON.stringify(out, null, 2));
if (out.planWp3ClaimNamedConstantNodeFalse || out.planWp3ClaimExtraTypeKey) {
  process.exitCode = 0;
} else {
  console.error('[challenge] WP3 root-cause claims are stale on this build');
  process.exitCode = 2;
}

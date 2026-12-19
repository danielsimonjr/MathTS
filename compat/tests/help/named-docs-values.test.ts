import { requireMembers } from '../helpers/runtime-surface.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { show, type HarnessInstance } from '../parity/oracle-harness/oracle.js';
import witnesses from '../parity/overload-witnesses/named-overload-witnesses.json' with { type: 'json' };
import { oracleSignature } from '../parity/oracle-harness/oracle-signature.js';
import { docsExamples } from '../parity/oracle-harness/sweep.js';

// Each selected MathJS 15.3.0 example is a self-contained, deterministic direct call.
// The generic named pool reaches these functions with arguments they reject. The full
// docs oracle separately runs the examples through configured expression evaluators.
const exampleIndex = {
  abs: 0,
  acos: 0,
  acosh: 0,
  acot: 0,
  acoth: 0,
  acsc: 0,
  acsch: 0,
  arg: 0,
  asec: 0,
  asech: 0,
  asin: 0,
  asinh: 0,
  atan: 0,
  atanh: 0,
  bellNumbers: 0,
  bernoulli: 0,
  bigint: 1,
  bignumber: 2,
  bitNot: 2,
  boolean: 0,
  catalan: 0,
  cbrt: 0,
  clone: 0,
  conj: 0,
  corr: 0,
  cos: 0,
  cosh: 0,
  cot: 0,
  coth: 0,
  count: 3,
  cross: 0,
  csc: 0,
  csch: 0,
  cube: 0,
  den: 0,
  derivative: 0,
  det: 0,
  distance: 0,
  dot: 0,
  erf: 0,
  exp: 0,
  expm: 0,
  expm1: 0,
  fft: 0,
  filter: 1,
  freqz: 0,
  gamma: 0,
  getMatrixDataType: 0,
  hasNumericValue: 0,
  ifft: 0,
  im: 0,
  intersect: 0,
  inv: 0,
  isBounded: 0,
  isFinite: 0,
  isInteger: 0,
  isNaN: 0,
  isNegative: 0,
  isNumeric: 0,
  isPositive: 0,
  isPrime: 0,
  isZero: 0,
  kron: 0,
  leafCount: 0,
  lgamma: 0,
  log10: 0,
  log2: 0,
  lup: 0,
  lyap: 0,
  map: 0,
  matrix: 3,
  matrixFromColumns: 0,
  matrixFromRows: 0,
  num: 0,
  number: 3,
  pinv: 0,
  qr: 0,
  rationalize: 0,
  re: 0,
  reshape: 0,
  resize: 0,
  resolve: 0,
  rotationMatrix: 0,
  schur: 0,
  sec: 0,
  sech: 0,
  setCartesian: 0,
  setDifference: 0,
  setDistinct: 0,
  setIntersect: 0,
  setIsSubset: 0,
  setMultiplicity: 0,
  setPowerset: 0,
  setSize: 0,
  setSymDifference: 0,
  setUnion: 0,
  sign: 0,
  simplify: 0,
  simplifyConstant: 1,
  simplifyCore: 0,
  sin: 0,
  sinh: 0,
  size: 0,
  slu: 0,
  sort: 0,
  sparse: 0,
  splitUnit: 0,
  sqrt: 0,
  sqrtm: 0,
  square: 0,
  string: 1,
  sylvester: 0,
  symbolicEqual: 0,
  tan: 0,
  tanh: 0,
  toBest: 0,
  typeOf: 0,
  unit: 2,
  zeta: 0,
  zpk2tf: 0,
} as const;

function renderCall(
  surface: typeof mathjs | typeof compat | typeof compat.default,
  name: keyof typeof exampleIndex,
  argumentsAsText: string[]
): string {
  // Evaluate only the operands. Calling the selected binding directly keeps constructors
  // and callbacks owned by the surface while exercising the actual public export.
  const args = argumentsAsText.map((source) => surface.evaluate(source));
  const expectedKey = witnesses.docs[name];
  if (surface === mathjs && expectedKey !== null) {
    expect(oracleSignature(surface[name], args), name).toBe(expectedKey);
  }
  const result: unknown = Reflect.apply(surface[name], surface, args);
  return show(requireMembers<HarnessInstance>(surface, 'typeOf', 'format'), result);
}

it('returns the MathJS values for pinned examples through named and default bindings', async () => {
  expect(Object.values(witnesses.docs).filter((key) => key !== null)).toHaveLength(116);
  const { perName } = await docsExamples();
  for (const name of Object.keys(exampleIndex) as Array<keyof typeof exampleIndex>) {
    const expression = perName.get(name)?.[exampleIndex[name]];
    if (!expression) throw new Error(`Missing MathJS example for ${name}`);
    const node = mathjs.parse(expression);
    if (node.type !== 'FunctionNode') throw new Error(`Expected a direct call: ${expression}`);
    const call = node as mathjs.FunctionNode;
    expect(call.fn.name, expression).toBe(name);
    const args = call.args.map((arg) => arg.toString());
    const expected = renderCall(mathjs, name, args);
    expect(renderCall(compat, name, args), `named: ${expression}`).toBe(expected);
    expect(renderCall(compat.default, name, args), `default: ${expression}`).toBe(expected);
  }
});

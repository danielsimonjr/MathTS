/**
 * Live WP3b reflection probe: mathjs 15.3.0 vs @danielsimonjr/mathts-compat.
 * Run from repo root after build: node --experimental-vm-modules compat/docs/baseline/challenge/wp3b-live-probe.mjs
 */
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';

function descFlags(obj, key) {
  const d = Object.getOwnPropertyDescriptor(obj, key);
  if (!d) return null;
  return {
    e: d.enumerable,
    w: 'writable' in d ? d.writable : 'acc',
    c: d.configurable,
    g: typeof d.get,
    s: typeof d.set,
    v: typeof d.value,
  };
}

function names(x) {
  return Object.getOwnPropertyNames(x);
}

function dumpCtor(label, Ctor) {
  const proto = Ctor.prototype;
  const protoOfCtor = Object.getPrototypeOf(Ctor);
  return {
    label,
    name: Ctor.name,
    length: Ctor.length,
    ctorOwn: names(Ctor),
    ctorProtoIsFn: protoOfCtor === Function.prototype,
    ctorProtoName: protoOfCtor?.name,
    protoWritable: Object.getOwnPropertyDescriptor(Ctor, 'prototype')?.writable,
    protoEnumerable: Object.getOwnPropertyDescriptor(Ctor, 'prototype')?.enumerable,
    protoConfigurable: Object.getOwnPropertyDescriptor(Ctor, 'prototype')?.configurable,
    protoOwn: names(proto),
    protoKeys: Object.keys(proto),
    protoCtor: proto.constructor === Ctor,
    protoOfProtoIsObject: Object.getPrototypeOf(proto) === Object.prototype,
  };
}

function compare(a, b, path) {
  const diffs = [];
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  for (const k of new Set([...ka, ...kb])) {
    const va = JSON.stringify(a[k]);
    const vb = JSON.stringify(b[k]);
    if (va !== vb) diffs.push(`${path}.${k}: compat=${va} mathjs=${vb}`);
  }
  return diffs;
}

const mathA = mathjs.create(mathjs.all);
const mathB = mathjs.create(mathjs.all);
const compatA = compat.create(compat.all);
const compatB = compat.create(compat.all);

const diffs = [];

for (const name of ['DenseMatrix', 'SparseMatrix', 'Matrix', 'BigNumber', 'Fraction', 'Complex', 'Unit', 'Range', 'Index']) {
  diffs.push(...compare(dumpCtor(`compat.${name}`, compat[name]), dumpCtor(`mathjs.${name}`, mathjs[name]), `named.${name}`));
  diffs.push(...compare(dumpCtor(`compatA.${name}`, compatA[name]), dumpCtor(`mathA.${name}`, mathA[name]), `create.${name}`));
}

function protoChain(Ctor) {
  const chain = [];
  let p = Ctor.prototype;
  while (p && p !== Object.prototype) {
    chain.push({
      names: names(p),
      ctorName: p.constructor?.name,
    });
    p = Object.getPrototypeOf(p);
  }
  return chain;
}

for (const name of ['DenseMatrix', 'SparseMatrix', 'BigNumber', 'Fraction']) {
  const c = protoChain(compat[name]);
  const m = protoChain(mathjs[name]);
  if (JSON.stringify(c.map((x) => x.names)) !== JSON.stringify(m.map((x) => x.names))) {
    diffs.push(`named.${name}.protoChain names:\n  compat ${JSON.stringify(c)}\n  mathjs ${JSON.stringify(m)}`);
  }
}

const builds = {
  dense: (api) => new api.DenseMatrix([[1, 2], [3, 4]]),
  sparse: (api) => new api.SparseMatrix([[1, 0], [0, 2]]),
  matrix: (api) => api.matrix([[1]]),
  sparseFn: (api) => api.sparse([[1, 0], [0, 1]]),
  complex: (api) => new api.Complex(1, 2),
  fraction: (api) => new api.Fraction(1, 2),
  bignumber: (api) => new api.BigNumber(2),
  unit: (api) => api.unit('5 cm'),
};

for (const [k, build] of Object.entries(builds)) {
  const c = {
    same: build(compatA) instanceof (k === 'dense' ? compatA.DenseMatrix : k === 'sparse' ? compatA.SparseMatrix : k === 'complex' ? compatA.Complex : k === 'fraction' ? compatA.Fraction : k === 'bignumber' ? compatA.BigNumber : k === 'unit' ? compatA.Unit : compatA.Matrix),
    foreign:
      k === 'dense'
        ? build(compatA) instanceof compatB.DenseMatrix
        : k === 'sparse'
          ? build(compatA) instanceof compatB.SparseMatrix
          : k === 'complex'
            ? build(compatA) instanceof compatB.Complex
            : k === 'fraction'
              ? build(compatA) instanceof compatB.Fraction
              : k === 'bignumber'
                ? build(compatA) instanceof compatB.BigNumber
                : k === 'unit'
                  ? build(compatA) instanceof compatB.Unit
                  : build(compatA) instanceof compatB.Matrix,
    namedForeign:
      k === 'dense'
        ? build(compatA) instanceof compat.DenseMatrix
        : k === 'sparse'
          ? build(compatA) instanceof compat.SparseMatrix
          : k === 'complex'
            ? build(compatA) instanceof compat.Complex
            : k === 'fraction'
              ? build(compatA) instanceof compat.Fraction
              : k === 'bignumber'
                ? build(compatA) instanceof compat.BigNumber
                : k === 'unit'
                  ? build(compatA) instanceof compat.Unit
                  : build(compatA) instanceof compat.Matrix,
  };
  const m = {
    same:
      k === 'dense'
        ? build(mathA) instanceof mathA.DenseMatrix
        : k === 'sparse'
          ? build(mathA) instanceof mathA.SparseMatrix
          : k === 'complex'
            ? build(mathA) instanceof mathA.Complex
            : k === 'fraction'
              ? build(mathA) instanceof mathA.Fraction
              : k === 'bignumber'
                ? build(mathA) instanceof mathA.BigNumber
                : k === 'unit'
                  ? build(mathA) instanceof mathA.Unit
                  : build(mathA) instanceof mathA.Matrix,
    foreign:
      k === 'dense'
        ? build(mathA) instanceof mathB.DenseMatrix
        : k === 'sparse'
          ? build(mathA) instanceof mathB.SparseMatrix
          : k === 'complex'
            ? build(mathA) instanceof mathB.Complex
            : k === 'fraction'
              ? build(mathA) instanceof mathB.Fraction
              : k === 'bignumber'
                ? build(mathA) instanceof mathB.BigNumber
                : k === 'unit'
                  ? build(mathA) instanceof mathB.Unit
                  : build(mathA) instanceof mathB.Matrix,
    namedForeign:
      k === 'dense'
        ? build(mathA) instanceof mathjs.DenseMatrix
        : k === 'sparse'
          ? build(mathA) instanceof mathjs.SparseMatrix
          : k === 'complex'
            ? build(mathA) instanceof mathjs.Complex
            : k === 'fraction'
              ? build(mathA) instanceof mathjs.Fraction
            : k === 'bignumber'
              ? build(mathA) instanceof mathjs.BigNumber
              : k === 'unit'
                ? build(mathA) instanceof mathjs.Unit
                : build(mathA) instanceof mathjs.Matrix,
  };
  if (JSON.stringify(c) !== JSON.stringify(m)) {
    diffs.push(`cross.${k}: compat=${JSON.stringify(c)} mathjs=${JSON.stringify(m)}`);
  }
}

// subclass
function subclassProbe(api, name, args) {
  class Sub extends api[name] {}
  let inst;
  let err = null;
  try {
    inst = new Sub(...args);
  } catch (e) {
    err = String(e);
  }
  if (err) return { err };
  return {
    protoIsSub: Object.getPrototypeOf(inst) === Sub.prototype,
    instanceofSub: inst instanceof Sub,
    instanceofBase: inst instanceof api[name],
    constructorIsSub: inst.constructor === Sub,
    ownOnSubProto: names(Sub.prototype),
  };
}

for (const [name, args] of [
  ['DenseMatrix', [[[1, 2], [3, 4]]]],
  ['SparseMatrix', [[[1, 0], [0, 2]]]],
  ['BigNumber', [2]],
  ['Fraction', [1, 2]],
  ['Complex', [1, 2]],
]) {
  const c = subclassProbe(compat, name, args);
  const m = subclassProbe(mathjs, name, args);
  if (JSON.stringify(c) !== JSON.stringify(m)) {
    diffs.push(`subclass.named.${name}:\n  compat ${JSON.stringify(c)}\n  mathjs ${JSON.stringify(m)}`);
  }
  const c2 = subclassProbe(compatA, name, args);
  const m2 = subclassProbe(mathA, name, args);
  if (JSON.stringify(c2) !== JSON.stringify(m2)) {
    diffs.push(`subclass.create.${name}:\n  compat ${JSON.stringify(c2)}\n  mathjs ${JSON.stringify(m2)}`);
  }
}

// DenseMatrix(2,2)
for (const [label, api] of [
  ['named', compat],
  ['create', compatA],
  ['math-named', mathjs],
  ['math-create', mathA],
]) {
  try {
    const x = new api.DenseMatrix(2, 2);
    diffs.push(`DenseMatrix(2,2) ${label} SUCCEEDED type=${x?.constructor?.name} proto=${Object.getPrototypeOf(x) === api.DenseMatrix.prototype} keys=${names(x)}`);
  } catch (e) {
    diffs.push(`DenseMatrix(2,2) ${label} THREW ${String(e).slice(0, 80)}`);
  }
}

// BigNumber clone / precision isolation
function bnConfig(api) {
  const Ctor = api.BigNumber;
  const Clone = Ctor.clone();
  const origP = Ctor.precision;
  Clone.precision = origP + 3;
  const isolated = Ctor.precision === origP;
  Ctor.precision = origP + 1;
  const cloneUnchanged = Clone.precision === origP + 3;
  Ctor.precision = origP;
  Clone.precision = origP;
  return {
    name: Ctor.name,
    cloneName: Clone.name,
    isolated,
    cloneUnchanged,
    atan2own: Object.hasOwn(Ctor, 'atan2'),
    fromNumberOwn: Object.hasOwn(Ctor, 'fromNumber'),
    rounding: Ctor.rounding,
    cloneProtoEq: Object.getPrototypeOf(Clone) === Function.prototype,
  };
}
diffs.push(...compare(bnConfig(compat), bnConfig(mathjs), 'bn.named'));
diffs.push(...compare(bnConfig(compatA), bnConfig(mathA), 'bn.create'));

// JSON roundtrip with reviver
function jsonRound(api, build) {
  const v = build(api);
  const s = JSON.stringify(v);
  const r = JSON.parse(s, api.reviver);
  return {
    s,
    ctor: r.constructor === v.constructor,
    proto: Object.getPrototypeOf(r) === Object.getPrototypeOf(v),
    json: JSON.stringify(r),
  };
}
for (const [k, build] of Object.entries({
  dense: (api) => new api.DenseMatrix([[1, 2], [3, 4]]),
  sparse: (api) => new api.SparseMatrix([[1, 0], [0, 2]]),
  bn: (api) => new api.BigNumber(2),
  fr: (api) => new api.Fraction(1, 2),
  cx: (api) => new api.Complex(1, 2),
})) {
  const c = jsonRound(compatA, build);
  const m = jsonRound(mathA, build);
  if (c.s !== m.s || c.json !== m.json || c.ctor !== m.ctor || c.proto !== m.proto) {
    diffs.push(`json.${k}: compat=${JSON.stringify(c)} mathjs=${JSON.stringify(m)}`);
  }
}

// Matrix.prototype identity
diffs.push(
  `named Dense proto of proto is Matrix.proto: ${Object.getPrototypeOf(compat.DenseMatrix.prototype) === compat.Matrix.prototype} mathjs ${Object.getPrototypeOf(mathjs.DenseMatrix.prototype) === mathjs.Matrix.prototype}`
);
diffs.push(
  `create Dense proto of proto is Matrix.proto: ${Object.getPrototypeOf(compatA.DenseMatrix.prototype) === compatA.Matrix.prototype} mathjs ${Object.getPrototypeOf(mathA.DenseMatrix.prototype) === mathA.Matrix.prototype}`
);
diffs.push(
  `named vs create Matrix.proto same? ${compat.Matrix.prototype === compatA.Matrix.prototype} mathjs ${mathjs.Matrix.prototype === mathA.Matrix.prototype}`
);
diffs.push(
  `named vs create DenseMatrix same? ${compat.DenseMatrix === compatA.DenseMatrix} mathjs ${mathjs.DenseMatrix === mathA.DenseMatrix}`
);
diffs.push(
  `default vs named DenseMatrix ${compat.default.DenseMatrix === compat.DenseMatrix} mathjs ${mathjs.default?.DenseMatrix === mathjs.DenseMatrix}`
);

// enumerability of prototype methods
function enumFlags(Ctor) {
  const out = {};
  for (const k of names(Ctor.prototype)) {
    out[k] = descFlags(Ctor.prototype, k);
  }
  return out;
}
for (const name of ['DenseMatrix', 'SparseMatrix', 'Matrix', 'Fraction', 'BigNumber']) {
  const c = enumFlags(compat[name]);
  const m = enumFlags(mathjs[name]);
  const keys = new Set([...Object.keys(c), ...Object.keys(m)]);
  for (const k of keys) {
    if (JSON.stringify(c[k]) !== JSON.stringify(m[k])) {
      diffs.push(`desc.named.${name}.prototype.${k}: compat=${JSON.stringify(c[k])} mathjs=${JSON.stringify(m[k])}`);
    }
  }
}

// static descriptors
function staticFlags(Ctor) {
  const out = {};
  for (const k of names(Ctor)) {
    out[k] = descFlags(Ctor, k);
  }
  return out;
}
for (const name of ['BigNumber', 'Fraction', 'DenseMatrix', 'SparseMatrix', 'Matrix']) {
  const c = staticFlags(compat[name]);
  const m = staticFlags(mathjs[name]);
  const keys = new Set([...Object.keys(c), ...Object.keys(m)]);
  for (const k of keys) {
    if (JSON.stringify(c[k]) !== JSON.stringify(m[k])) {
      diffs.push(`desc.named.${name}.${k}: compat=${JSON.stringify(c[k])} mathjs=${JSON.stringify(m[k])}`);
    }
  }
}

// native matrix instanceof named Matrix
try {
  const { DenseMatrix: NativeDense } = await import('@danielsimonjr/mathts-matrix');
  const n = new NativeDense([[1]]);
  diffs.push(
    `native Dense instanceof named Matrix: ${n instanceof compat.Matrix} named Dense: ${n instanceof compat.DenseMatrix} create Matrix: ${n instanceof compatA.Matrix}`
  );
} catch (e) {
  diffs.push(`native import failed ${e}`);
}

console.log('=== DIFFS ===');
for (const d of diffs) console.log(d);
console.log(`\n${diffs.length} lines`);

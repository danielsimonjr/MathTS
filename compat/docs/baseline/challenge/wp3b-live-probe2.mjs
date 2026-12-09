import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';

function d(obj, key) {
  const x = Object.getOwnPropertyDescriptor(obj, key);
  if (!x) return null;
  return {
    e: x.enumerable,
    w: 'writable' in x ? x.writable : 'acc',
    c: x.configurable,
    g: typeof x.get,
    own: true,
    vtype: typeof x.value,
    name: typeof x.value === 'function' ? x.value.name : undefined,
  };
}

function report(title, fn) {
  console.log('\n## ' + title);
  fn();
}

report('BigNumber subclass constructor', () => {
  for (const [label, api] of [
    ['compat-named', compat],
    ['mathjs-named', mathjs],
    ['compat-create', compat.create(compat.all)],
    ['mathjs-create', mathjs.create(mathjs.all)],
  ]) {
    class Sub extends api.BigNumber {}
    const inst = new Sub(2);
    console.log(label, {
      protoIsSub: Object.getPrototypeOf(inst) === Sub.prototype,
      ctor: inst.constructor?.name,
      ctorIsSub: inst.constructor === Sub,
      ctorIsBN: inst.constructor === api.BigNumber,
      ownCtor: Object.hasOwn(inst, 'constructor'),
      instOwn: Object.getOwnPropertyNames(inst),
      protoCtorDesc: d(Object.getPrototypeOf(inst), 'constructor'),
      bnProtoCtor: d(api.BigNumber.prototype, 'constructor'),
      subProtoCtor: d(Sub.prototype, 'constructor'),
      valueOf: String(inst),
    });
  }
});

report('Fraction proto parent', () => {
  for (const [label, api] of [
    ['compat', compat],
    ['mathjs', mathjs],
  ]) {
    const p = api.Fraction.prototype;
    const parent = Object.getPrototypeOf(p);
    console.log(label, {
      parentIsObject: parent === Object.prototype,
      parentNames: parent && parent !== Object.prototype ? Object.getOwnPropertyNames(parent) : [],
      parentDescs: parent && parent !== Object.prototype
        ? Object.fromEntries(Object.getOwnPropertyNames(parent).map((k) => [k, d(parent, k)]))
        : null,
      numOnP: d(p, 'numerator'),
      denOnP: d(p, 'denominator'),
      mulOnP: d(p, 'multiply'),
      inst: (() => {
        const f = new api.Fraction(1, 2);
        return {
          n: f.n,
          numerator: f.numerator,
          own: Object.getOwnPropertyNames(f),
          proto: Object.getPrototypeOf(f) === p,
        };
      })(),
    });
  }
});

report('create Dense/Sparse statics vs mathjs', () => {
  const c = compat.create(compat.all);
  const m = mathjs.create(mathjs.all);
  for (const name of ['DenseMatrix', 'SparseMatrix', 'Matrix']) {
    console.log(name, {
      compatOwn: Object.getOwnPropertyNames(c[name]),
      mathOwn: Object.getOwnPropertyNames(m[name]),
      swapCompat: typeof c[name]._swapRows,
      swapMath: typeof m[name]._swapRows,
      swapOnProtoC: typeof c[name].prototype._swapRows,
      swapOnProtoM: typeof m[name].prototype._swapRows,
      enumC: Object.fromEntries(
        Object.getOwnPropertyNames(c[name]).map((k) => [k, d(c[name], k)])
      ),
      enumM: Object.fromEntries(
        Object.getOwnPropertyNames(m[name]).map((k) => [k, d(m[name], k)])
      ),
    });
  }
});

report('named vs create BigNumber identity and clone', () => {
  const c = compat.create(compat.all);
  const m = mathjs.create(mathjs.all);
  console.log({
    namedVsDefault: compat.BigNumber === compat.default.BigNumber,
    mathNamedVsDefault: mathjs.BigNumber === mathjs.default.BigNumber,
    namedVsCreate: compat.BigNumber === c.BigNumber,
    mathNamedVsCreate: mathjs.BigNumber === m.BigNumber,
    namedName: compat.BigNumber.name,
    createName: c.BigNumber.name,
    mathName: mathjs.BigNumber.name,
  });
  const CloneC = c.BigNumber.clone();
  const CloneM = m.BigNumber.clone();
  const CloneN = compat.BigNumber.clone();
  console.log('clone', {
    cName: CloneC.name,
    mName: CloneM.name,
    nName: CloneN.name,
    cProtoFn: Object.getPrototypeOf(CloneC) === Function.prototype,
    mProtoFn: Object.getPrototypeOf(CloneM) === Function.prototype,
    cOwn: Object.getOwnPropertyNames(CloneC),
    mOwn: Object.getOwnPropertyNames(CloneM),
    jsonC: new CloneC(2).toJSON(),
    jsonM: new CloneM(2).toJSON(),
    jsonN: new CloneN(2).toJSON(),
  });
});

report('precision isolation named vs create', () => {
  const c = compat.create(compat.all);
  const m = mathjs.create(mathjs.all);
  const origC = c.BigNumber.precision;
  const origN = compat.BigNumber.precision;
  const origM = m.BigNumber.precision;
  const origMN = mathjs.BigNumber.precision;
  c.BigNumber.precision = origC + 5;
  console.log('after create precision bump', {
    create: c.BigNumber.precision,
    named: compat.BigNumber.precision,
    mathCreate: (m.BigNumber.precision = origM + 5, m.BigNumber.precision),
    mathNamed: mathjs.BigNumber.precision,
  });
  c.BigNumber.precision = origC;
  m.BigNumber.precision = origM;
  compat.BigNumber.precision = origN;
  mathjs.BigNumber.precision = origMN;
});

report('fromJSON constructor identity', () => {
  for (const [label, api] of [
    ['compat-named', compat],
    ['mathjs-named', mathjs],
    ['compat-create', compat.create(compat.all)],
    ['mathjs-create', mathjs.create(mathjs.all)],
  ]) {
    const dense = new api.DenseMatrix([[1, 2], [3, 4]]);
    const json = dense.toJSON();
    const back = api.DenseMatrix.fromJSON(json);
    const sparse = new api.SparseMatrix([[1, 0], [0, 2]]);
    const sback = api.SparseMatrix.fromJSON(sparse.toJSON());
    const bn = api.bignumber(2);
    const bnBack = JSON.parse(JSON.stringify(bn), api.reviver);
    console.log(label, {
      denseCtor: back.constructor === api.DenseMatrix,
      denseInst: back instanceof api.DenseMatrix,
      denseProto: Object.getPrototypeOf(back) === api.DenseMatrix.prototype,
      sparseCtor: sback.constructor === api.SparseMatrix,
      sparseInst: sback instanceof api.SparseMatrix,
      bnInst: bnBack instanceof api.BigNumber,
      bnCtor: bnBack.constructor === api.BigNumber,
    });
  }
});

report('Matrix.prototype method order vs Dense', () => {
  const c = Object.getOwnPropertyNames(compat.Matrix.prototype);
  const m = Object.getOwnPropertyNames(mathjs.Matrix.prototype);
  const cd = Object.getOwnPropertyNames(compat.DenseMatrix.prototype);
  const md = Object.getOwnPropertyNames(mathjs.DenseMatrix.prototype);
  console.log({ matrixEqual: JSON.stringify(c) === JSON.stringify(m), c, m, denseEqual: JSON.stringify(cd) === JSON.stringify(md) });
});

report('hasInstance native vs create', async () => {
  const { DenseMatrix: NativeDense, SparseMatrix: NativeSparse, Matrix: NativeMatrix } =
    await import('@danielsimonjr/mathts-matrix');
  const n = new NativeDense([[1]]);
  const s = new NativeSparse([[1, 0], [0, 1]]);
  const created = compat.create(compat.all);
  console.log({
    nativeDense_namedMatrix: n instanceof compat.Matrix,
    nativeDense_createMatrix: n instanceof created.Matrix,
    nativeDense_namedDense: n instanceof compat.DenseMatrix,
    nativeDense_createDense: n instanceof created.DenseMatrix,
    nativeSparse_namedMatrix: s instanceof compat.Matrix,
    nativeSparse_createMatrix: s instanceof created.Matrix,
    nativeIsNativeMatrix: n instanceof NativeMatrix,
  });
});

report('diag with foreign factory dense', () => {
  const a = compat.create(compat.all);
  const b = compat.create(compat.all);
  const ma = mathjs.create(mathjs.all);
  const mb = mathjs.create(mathjs.all);
  const dA = a.diag([1, 2, 3]);
  const dM = ma.diag([1, 2, 3]);
  try {
    console.log('compat foreign instanceof', dA instanceof b.Matrix, dA instanceof a.Matrix);
    console.log('mathjs foreign instanceof', dM instanceof mb.Matrix, dM instanceof ma.Matrix);
    const rebuilt = b.diag(dA);
    console.log('compat b.diag(a.diag) ok', rebuilt.toArray?.() ?? rebuilt);
  } catch (e) {
    console.log('compat b.diag(a.diag) threw', String(e).slice(0, 200));
  }
  try {
    const rebuilt = mb.diag(dM);
    console.log('mathjs b.diag(a.diag) ok', rebuilt.toArray?.() ?? rebuilt);
  } catch (e) {
    console.log('mathjs b.diag(a.diag) threw', String(e).slice(0, 200));
  }
});

report('add foreign matrices', () => {
  const a = compat.create(compat.all);
  const b = compat.create(compat.all);
  const ma = mathjs.create(mathjs.all);
  const mb = mathjs.create(mathjs.all);
  const x = a.matrix([[1, 2]]);
  const y = b.matrix([[3, 4]]);
  try {
    console.log('compat a.add(x,y)', a.add(x, y).toArray());
  } catch (e) {
    console.log('compat a.add threw', String(e).slice(0, 200));
  }
  try {
    console.log('mathjs ma.add(x,y)', ma.add(ma.matrix([[1, 2]]), mb.matrix([[3, 4]])).toArray());
  } catch (e) {
    console.log('mathjs ma.add threw', String(e).slice(0, 200));
  }
});

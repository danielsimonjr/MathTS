import { describe, it, expect } from 'vitest';
import { Tensor, randomTensor } from '@danielsimonjr/mathts-tensor';
import { Tape, TapedTensor, grad, jacobian, valueAndGrad } from '../src/index.js';

const fdScalar = (f: (x: number) => number, x: number, eps = 1e-6) =>
  (f(x + eps) - f(x - eps)) / (2 * eps);

const fdVector = (f: (x: Float64Array) => number, x: Float64Array, eps = 1e-6): Float64Array => {
  const g = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const xp = new Float64Array(x);
    const xm = new Float64Array(x);
    xp[i] += eps;
    xm[i] -= eps;
    g[i] = (f(xp) - f(xm)) / (2 * eps);
  }
  return g;
};

describe('backward uses the values from the forward pass', () => {
  it('preserves the ReLU mask when input and output buffers change', () => {
    const tape = new Tape();
    const x = TapedTensor.fromTensorAsInput(new Tensor([3], Float64Array.of(-1, 0, 2)), tape);
    const y = x.relu();
    x.data.fill(1);
    y.data.fill(0);
    tape.backward(y.id, Float64Array.of(1, 2, 3));
    expect([...tape.getInputGrad(x.id)!]).toEqual([0, 0, 3]);
  });

  for (const shape of [
    [2, 1],
    [2, 1, 1],
  ]) {
    it(`preserves both operands of rank-${shape.length} matmul with a weight matrix`, () => {
      const tape = new Tape();
      const x = TapedTensor.fromTensorAsInput(new Tensor(shape, Float64Array.of(2, 4)), tape);
      const w = TapedTensor.fromTensorAsInput(new Tensor([1, 1], Float64Array.of(3)), tape);
      const y = x.matmul(w);
      x.data.fill(-5);
      w.data.fill(9);
      tape.backward(y.id, Float64Array.of(1, 2));
      expect([...tape.getInputGrad(x.id)!]).toEqual([3, 6]);
      expect([...tape.getInputGrad(w.id)!]).toEqual([10]);
    });
  }
});

describe('#756 second backward accumulates 2× not 3×', () => {
  it('issue exact repro', () => {
    const tape = new Tape();
    const x = TapedTensor.fromTensorAsInput(new Tensor([2], new Float64Array([1, 2])), tape);
    const y = x.square().sum();
    tape.backward(y.id, Float64Array.of(1));
    const g1 = [...tape.getInputGrad(x.id)!];
    expect(g1).toEqual([2, 4]);
    tape.backward(y.id, Float64Array.of(1));
    const g2 = [...tape.getInputGrad(x.id)!];
    expect(g2).toEqual([4, 8]);
    expect(g2[0] / g1[0]).toBe(2);
    expect(g2[1] / g1[1]).toBe(2);
  });
});

describe('#764 graph seal after backward prevents tape growth', () => {
  it('throws when recording a new forward without reset', () => {
    const param = new Tensor([4, 4], randomTensor([4, 4], { seed: 3 }).data);
    const tape = new Tape();
    const p = TapedTensor.fromTensorAsInput(param, tape);
    const y = p.mul(p).sum();
    tape.backward(y.id, Float64Array.of(1));
    expect(() => TapedTensor.fromTensorAsInput(param, tape)).toThrow(/consumed by backward/);
    tape.reset();
    expect(() => TapedTensor.fromTensorAsInput(param, tape)).not.toThrow();
  });

  it('pre-reset tensors throw and do not write into a reused id', () => {
    const tape = new Tape();
    const stale = TapedTensor.fromTensorAsInput(new Tensor([2], new Float64Array([1, 2])), tape);
    tape.reset();
    const fresh = TapedTensor.fromTensorAsInput(new Tensor([2], new Float64Array([3, 4])), tape);
    expect(() => stale.square()).toThrow(/reset/);
    expect(() => stale.detach()).toThrow(/reset/);
    const y = fresh.square().sum();
    tape.backward(y.id, Float64Array.of(1));
    expect([...tape.getInputGrad(fresh.id)!]).toEqual([6, 8]);
  });
});

describe('#755 detach and noGrad', () => {
  it('data getter returns the primal buffer', () => {
    const tape = new Tape();
    const x = TapedTensor.fromTensorAsInput(new Tensor([2], new Float64Array([1, 2])), tape);
    expect(x.data).toBe(x.primal);
  });

  it('detach breaks gradient to the source', () => {
    const tape = new Tape();
    const x = TapedTensor.fromTensorAsInput(new Tensor([2], new Float64Array([1, 2])), tape);
    const y = x.detach().square().sum();
    tape.backward(y.id, Float64Array.of(1), { retainGraph: true });
    expect([...tape.getInputGrad(x.id)!]).toEqual([0, 0]);
  });

  it('add(1) works without tape mismatch', () => {
    const tape = new Tape();
    const x = TapedTensor.fromTensorAsInput(new Tensor([3], new Float64Array([1, 2, 3])), tape);
    const y = x.add(1);
    expect([...y.primal]).toEqual([2, 3, 4]);
  });

  it('noGrad does not grow the tape node list', () => {
    const tape = new Tape();
    const x = TapedTensor.fromTensorAsInput(new Tensor([2], new Float64Array([1, 2])), tape);
    const n0 = tape['nodes'].length;
    tape.noGrad(() => {
      x.square();
    });
    const nodes = tape['nodes'];
    expect(nodes.length).toBe(n0);
  });
});

describe('#754 activations', () => {
  it('exports relu, softmax, gelu, sigmoid on prototype', () => {
    expect(typeof TapedTensor.prototype.relu).toBe('function');
    expect(typeof TapedTensor.prototype.softmax).toBe('function');
    expect(typeof TapedTensor.prototype.logSoftmax).toBe('function');
    expect(typeof TapedTensor.prototype.gelu).toBe('function');
    expect(typeof TapedTensor.prototype.sigmoid).toBe('function');
    expect(typeof TapedTensor.prototype.crossEntropy).toBe('function');
    expect(typeof TapedTensor.prototype.binaryCrossEntropy).toBe('function');
  });

  it('sigmoid gradient matches finite differences on both sides of 0', () => {
    const x = new Float64Array([1.5, -0.7, 0]);
    const tape = new Tape();
    const { id } = tape.allocate(3);
    const leaf = new TapedTensor([3], x, tape, id);
    const out = leaf.sigmoid().sum();
    tape.backward(out.id, Float64Array.of(1), { retainGraph: true });
    const ana = tape.getInputGrad(id)!;
    const sig = (v: number) => (v >= 0 ? 1 / (1 + Math.exp(-v)) : Math.exp(v) / (1 + Math.exp(v)));
    const num = fdVector((d) => {
      let s = 0;
      for (let i = 0; i < d.length; i++) s += sig(d[i]);
      return s;
    }, x);
    for (let i = 0; i < 3; i++) expect(ana[i]).toBeCloseTo(num[i], 5);
  });

  it('relu gradient matches finite differences', () => {
    const x = new Float64Array([0.5, -1, 2]);
    const tape = new Tape();
    const { id } = tape.allocate(3);
    const leaf = new TapedTensor([3], x, tape, id);
    const out = leaf.relu().sum();
    tape.backward(out.id, Float64Array.of(1), { retainGraph: true });
    const ana = tape.getInputGrad(id)!;
    const num = fdVector((d) => {
      let s = 0;
      for (let i = 0; i < d.length; i++) s += d[i] > 0 ? d[i] : 0;
      return s;
    }, x);
    for (let i = 0; i < 3; i++) expect(ana[i]).toBeCloseTo(num[i], 6);
  });

  it('XOR ReLU MLP reaches 4/4 training labels', () => {
    const X = [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ];
    const Y = [0, 1, 1, 0];
    let w1 = new Float64Array([0.5, -0.3, 0.2, 0.4, -0.1, 0.6, 0.25, -0.4]);
    let b1 = new Float64Array([0.1, -0.2, 0.05, -0.1]);
    let w2 = new Float64Array([0.7, -0.5, 0.3, -0.2]);
    let b2 = new Float64Array([0.0]);
    const lr = 0.3;

    const trainStep = (xi: number[], target: number) => {
      const tape = new Tape();
      const { id: idW1 } = tape.allocate(8);
      const { id: idB1 } = tape.allocate(4);
      const { id: idW2 } = tape.allocate(4);
      const { id: idB2 } = tape.allocate(1);
      const { id: idX } = tape.allocate(2);
      const leafX = new TapedTensor([1, 2], new Float64Array(xi), tape, idX);
      const leafW1 = new TapedTensor([2, 4], new Float64Array(w1), tape, idW1);
      const leafB1 = new TapedTensor([1, 4], new Float64Array(b1), tape, idB1);
      const leafW2 = new TapedTensor([4, 1], new Float64Array(w2), tape, idW2);
      const leafB2 = new TapedTensor([1, 1], new Float64Array(b2), tape, idB2);
      const h = leafX.matmul(leafW1).add(leafB1).relu();
      const logits = h.matmul(leafW2).add(leafB2);
      const loss = logits.binaryCrossEntropy(Float64Array.of(target)).sum();
      tape.backward(loss.id, Float64Array.of(1));
      w1 = new Float64Array(w1.map((v, i) => v - lr * tape.getInputGrad(idW1)![i]));
      b1 = new Float64Array(b1.map((v, i) => v - lr * tape.getInputGrad(idB1)![i]));
      w2 = new Float64Array(w2.map((v, i) => v - lr * tape.getInputGrad(idW2)![i]));
      b2 = new Float64Array([b2[0] - lr * tape.getInputGrad(idB2)![0]]);
    };

    for (let step = 0; step < 1200; step++) {
      const idx = step % 4;
      trainStep(X[idx], Y[idx]);
    }

    let correct = 0;
    for (let i = 0; i < 4; i++) {
      const tape = new Tape();
      const { id: idX } = tape.allocate(2);
      const leafX = new TapedTensor([1, 2], new Float64Array(X[i]), tape, idX);
      const leafW1 = new TapedTensor([2, 4], w1, tape, tape.allocate(8).id);
      const leafB1 = new TapedTensor([1, 4], b1, tape, tape.allocate(4).id);
      const leafW2 = new TapedTensor([4, 1], w2, tape, tape.allocate(4).id);
      const leafB2 = new TapedTensor([1, 1], b2, tape, tape.allocate(1).id);
      const logit = leafX.matmul(leafW1).add(leafB1).relu().matmul(leafW2).add(leafB2).primal[0];
      const pred = logit > 0 ? 1 : 0;
      if (pred === Y[i]) correct++;
    }
    expect(correct).toBe(4);
  });
});

describe('#763 reshape and grad on ranked tensors', () => {
  it('reshape exists and backward matches FD', () => {
    expect(typeof TapedTensor.prototype.reshape).toBe('function');
    const data = new Float64Array([1, 2, 3, 4]);
    const tape = new Tape();
    const { id } = tape.allocate(4);
    const leaf = new TapedTensor([2, 2], data, tape, id);
    const out = leaf.reshape([4]).square().sum();
    tape.backward(out.id, Float64Array.of(1), { retainGraph: true });
    const ana = tape.getInputGrad(id)!;
    const num = fdVector((d) => {
      let s = 0;
      for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      return s;
    }, data);
    for (let i = 0; i < 4; i++) expect(ana[i]).toBeCloseTo(num[i], 6);
  });

  it('sum keepDims records backward', () => {
    const data = new Float64Array([1, 2, 3, 4]);
    const tape = new Tape();
    const { id } = tape.allocate(4);
    const leaf = new TapedTensor([2, 2], data, tape, id);
    const out = leaf.sum(1, { keepDims: true });
    expect([...out.shape]).toEqual([2, 1]);
    tape.backward(out.id, new Float64Array([1, 1]), { retainGraph: true });
    expect([...tape.getInputGrad(id)!]).toEqual([1, 1, 1, 1]);
  });

  it('grad accepts Tensor shape [2,2]', () => {
    const t = new Tensor([2, 2], new Float64Array([1, 2, 3, 4]));
    const g = grad((x) => x.square().sum())(t);
    expect([...g]).toEqual([2, 4, 6, 8]);
  });

  it('grad accepts scalar number and plain number[] inputs', () => {
    expect([...grad((x) => x.square())(4)]).toEqual([8]);
    expect([...grad((x) => x.sum())([1, 2, 3])]).toEqual([1, 1, 1]);
  });

  it('valueAndGrad rejects non-scalar outputs', () => {
    expect(() => valueAndGrad((x) => x.mul(x), new Float64Array([1, 2]))).toThrow(/scalar/);
  });

  it('jacobian on [2,2] input returns 4 rows', () => {
    const J = jacobian((x) => x.reshape([4]), new Tensor([2, 2], new Float64Array([1, 0, 0, 1])));
    expect(J.length).toBe(4);
    expect(J[0].length).toBe(4);
  });
});

describe('#754 softmax / CE finite differences', () => {
  // Shape [batch, class, position]. Each strided class group has a different
  // distribution and a large common offset that cancels under normalization.
  const shape = [2, 3, 2];
  const groups = [
    [0, 2, 4],
    [1, 3, 5],
    [6, 8, 10],
    [7, 9, 11],
  ];
  const p = [0.1, 0.5, 0.3, 0.2, 0.6, 0.3, 0.7, 0.2, 0.2, 0.4, 0.1, 0.4];
  const logits = Float64Array.from(p, (v, i) => Math.log(v) + (i % 2 ? -1000 : 1000));

  for (const op of ['softmax', 'logSoftmax'] as const) {
    it(`${op} normalizes a middle axis and differentiates nonuniform weights`, () => {
      const tape = new Tape();
      const x = TapedTensor.fromTensorAsInput(new Tensor(shape, logits), tape);
      const y = x[op](1);
      const weights = Float64Array.of(2, 3, -4, 1, 7, 0, 5, -2, 1, 4, -3, 2);
      expect(y.shape).toEqual(shape);
      tape.backward(y.id, weights);
      const grad = tape.getInputGrad(x.id)!;
      for (const group of groups) {
        const total = group.reduce((sum, i) => sum + weights[i] * (op === 'softmax' ? p[i] : 1), 0);
        for (const i of group) {
          expect(y.primal[i]).toBeCloseTo(op === 'softmax' ? p[i] : Math.log(p[i]), 10);
          const expected =
            op === 'softmax' ? p[i] * (weights[i] - total) : weights[i] - p[i] * total;
          expect(grad[i]).toBeCloseTo(expected, 10);
        }
      }
    });
  }

  it('crossEntropy removes only the class axis and applies each position’s own target and weight', () => {
    const tape = new Tape();
    const x = TapedTensor.fromTensorAsInput(new Tensor(shape, logits), tape);
    const loss = x.crossEntropy([2, 0, 1, 2], 1);
    expect(loss.shape).toEqual([2, 2]);
    const weights = Float64Array.of(3, -1, 0, 2);
    const targets = [4, 1, 8, 11]; // flat positions of the four chosen classes
    tape.backward(loss.id, weights);
    const grad = tape.getInputGrad(x.id)!;
    groups.forEach((group, g) => {
      expect(loss.primal[g]).toBeCloseTo(-Math.log(p[targets[g]]), 10);
      for (const i of group) {
        expect(grad[i]).toBeCloseTo(weights[g] * (p[i] - Number(i === targets[g])), 10);
      }
    });
  });

  it('softmax weighted sum matches finite differences', () => {
    const x = new Float64Array([1, 2, 3]);
    const w = new Float64Array([1, -2, 0.5]);
    const tape = new Tape();
    const { id } = tape.allocate(3);
    const leaf = new TapedTensor([3], x, tape, id);
    const weights = new TapedTensor([3], w, tape, tape.allocate(3).id);
    const out = leaf.softmax().mul(weights).sum();
    tape.backward(out.id, Float64Array.of(1), { retainGraph: true });
    const ana = tape.getInputGrad(id)!;
    const num = fdVector((d) => {
      const m = Math.max(...d);
      let s = 0;
      const ex = new Float64Array(d.length);
      for (let i = 0; i < d.length; i++) {
        ex[i] = Math.exp(d[i] - m);
        s += ex[i];
      }
      let sum = 0;
      for (let i = 0; i < d.length; i++) sum += (ex[i] / s) * w[i];
      return sum;
    }, x);
    for (let i = 0; i < 3; i++) expect(ana[i]).toBeCloseTo(num[i], 5);
  });

  it('softmax of large logits stays finite and sums to 1', () => {
    const tape = new Tape();
    const { id } = tape.allocate(2);
    const leaf = new TapedTensor([2], new Float64Array([1000, 1001]), tape, id);
    const p = leaf.softmax().primal;
    expect(Number.isFinite(p[0])).toBe(true);
    expect(Number.isFinite(p[1])).toBe(true);
    expect(p[0] + p[1]).toBeCloseTo(1, 10);
    expect(p[1]).toBeGreaterThan(p[0]);
  });

  it('logSoftmax matches finite differences and stays finite', () => {
    const x = new Float64Array([1000, 1001, 999]);
    const w = new Float64Array([0.2, -0.4, 0.7]);
    const tape = new Tape();
    const { id } = tape.allocate(3);
    const leaf = new TapedTensor([3], x, tape, id);
    const weights = new TapedTensor([3], w, tape, tape.allocate(3).id);
    const y = leaf.logSoftmax();
    expect(y.primal.every((v) => Number.isFinite(v))).toBe(true);
    const out = y.mul(weights).sum();
    tape.backward(out.id, Float64Array.of(1), { retainGraph: true });
    const ana = tape.getInputGrad(id)!;
    const num = fdVector((d) => {
      const m = Math.max(...d);
      let s = 0;
      for (let i = 0; i < d.length; i++) s += Math.exp(d[i] - m);
      const lse = m + Math.log(s);
      let sum = 0;
      for (let i = 0; i < d.length; i++) sum += (d[i] - lse) * w[i];
      return sum;
    }, x);
    for (let i = 0; i < 3; i++) expect(ana[i]).toBeCloseTo(num[i], 4);
  });
});

describe('crossEntropy and BCE', () => {
  it('crossEntropy scalar loss matches finite differences', () => {
    const logits = new Float64Array([1, 2, 0.5]);
    const shape = [3];
    const tape = new Tape();
    const { id } = tape.allocate(3);
    const leaf = new TapedTensor(shape, logits, tape, id);
    const loss = leaf.crossEntropy([1]);
    tape.backward(loss.id, Float64Array.of(1), { retainGraph: true });
    const ana = tape.getInputGrad(id)!;
    const target = 1;
    const num = fdVector((d) => {
      let max = -Infinity;
      for (let i = 0; i < 3; i++) if (d[i] > max) max = d[i];
      let s = 0;
      for (let i = 0; i < 3; i++) s += Math.exp(d[i] - max);
      const logSum = max + Math.log(s);
      return logSum - d[target];
    }, logits);
    for (let i = 0; i < 3; i++) expect(ana[i]).toBeCloseTo(num[i], 5);
  });

  it('binaryCrossEntropy matches finite differences', () => {
    const x0 = 0.8;
    const target = 0.3;
    const tape = new Tape();
    const { id } = tape.allocate(1);
    const leaf = new TapedTensor([1], Float64Array.of(x0), tape, id);
    const loss = leaf.binaryCrossEntropy(Float64Array.of(target));
    tape.backward(loss.id, Float64Array.of(1), { retainGraph: true });
    const ana = tape.getInputGrad(id)![0];
    const bce = (x: number) => Math.max(x, 0) - target * x + Math.log1p(Math.exp(-Math.abs(x)));
    expect(ana).toBeCloseTo(fdScalar(bce, x0), 5);
  });
});

describe('retainGraph and 2-D softmax', () => {
  it('retainGraph keeps the tape open for another forward', () => {
    const tape = new Tape();
    const x = TapedTensor.fromTensorAsInput(new Tensor([1], new Float64Array([3])), tape);
    const y = x.square();
    tape.backward(y.id, Float64Array.of(1), { retainGraph: true });
    const z = x.mul(x);
    expect(z.primal[0]).toBe(9);
  });

  it('softmax along axis 0 on a 2×2 tensor sums to 1 per column group', () => {
    const tape = new Tape();
    const { id } = tape.allocate(4);
    const leaf = new TapedTensor([2, 2], new Float64Array([0, 1, 2, 3]), tape, id);
    const probs = leaf.softmax(0);
    const p = probs.primal;
    expect(p[0] + p[2]).toBeCloseTo(1, 10);
    expect(p[1] + p[3]).toBeCloseTo(1, 10);
  });

  it('2-D crossEntropy reduces batch', () => {
    const tape = new Tape();
    const { id } = tape.allocate(6);
    const leaf = new TapedTensor([2, 3], new Float64Array([1, 2, 0, 0.5, 1, 2]), tape, id);
    const loss = leaf.crossEntropy([0, 2], 1).sum();
    tape.backward(loss.id, Float64Array.of(1), { retainGraph: true });
    expect(tape.getInputGrad(id)!.some((v) => v !== 0)).toBe(true);
  });
});

describe('Tape.recording and validation', () => {
  it('recording is false inside noGrad', () => {
    const tape = new Tape();
    expect(tape.recording).toBe(true);
    tape.noGrad(() => expect(tape.recording).toBe(false));
    expect(tape.recording).toBe(true);
  });

  it('softmax rejects an out-of-range axis', () => {
    const tape = new Tape();
    const { id } = tape.allocate(4);
    const leaf = new TapedTensor([2, 2], new Float64Array(4), tape, id);
    expect(() => leaf.softmax(-1)).toThrow(/axis/);
    expect(() => leaf.logSoftmax(5)).toThrow(/axis/);
  });
});

describe('gelu FD', () => {
  it('matches central difference', () => {
    const x0 = 1.2;
    const tape = new Tape();
    const { id } = tape.allocate(1);
    const leaf = new TapedTensor([1], Float64Array.of(x0), tape, id);
    const out = leaf.gelu();
    tape.backward(out.id, Float64Array.of(1), { retainGraph: true });
    const ana = tape.getInputGrad(id)![0];
    const gelu = (x: number) => {
      const c = Math.sqrt(2 / Math.PI);
      const u = c * (x + 0.044715 * x * x * x);
      return 0.5 * x * (1 + Math.tanh(u));
    };
    expect(ana).toBeCloseTo(fdScalar(gelu, x0), 5);
  });
});

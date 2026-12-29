import { Tensor } from '@danielsimonjr/mathts-tensor';

/** Compute `(outerSize, axisLen, innerSize)` for direct strided traversal along `axis`. */
function _axisLayout(
  shape: ReadonlyArray<number>,
  axis: number
): { outerSize: number; axisLen: number; innerSize: number } {
  let outerSize = 1;
  for (let k = 0; k < axis; k++) outerSize *= shape[k];
  const axisLen = shape[axis];
  let innerSize = 1;
  for (let k = axis + 1; k < shape.length; k++) innerSize *= shape[k];
  return { outerSize, axisLen, innerSize };
}

/** Stable softmax forward on one axis; returns probabilities with the same shape as `t`. */
export function _softmaxForward(t: Tensor, axis: number): Tensor {
  const shape = [...t.shape];
  const data = t.data;
  const out = new Float64Array(data.length);
  const { outerSize, axisLen, innerSize } = _axisLayout(shape, axis);

  if (innerSize === 1) {
    for (let o = 0; o < outerSize; o++) {
      const base = o * axisLen;
      let maxVal = -Infinity;
      for (let c = 0; c < axisLen; c++) {
        const v = data[base + c];
        if (v > maxVal) maxVal = v;
      }
      let sum = 0;
      for (let c = 0; c < axisLen; c++) {
        const e = Math.exp(data[base + c] - maxVal);
        out[base + c] = e;
        sum += e;
      }
      for (let c = 0; c < axisLen; c++) out[base + c] /= sum;
    }
  } else {
    const stride = axisLen * innerSize;
    for (let o = 0; o < outerSize; o++) {
      const oBase = o * stride;
      for (let inner = 0; inner < innerSize; inner++) {
        const base = oBase + inner;
        let maxVal = -Infinity;
        for (let c = 0; c < axisLen; c++) {
          const v = data[base + c * innerSize];
          if (v > maxVal) maxVal = v;
        }
        let sum = 0;
        for (let c = 0; c < axisLen; c++) {
          const idx = base + c * innerSize;
          const e = Math.exp(data[idx] - maxVal);
          out[idx] = e;
          sum += e;
        }
        for (let c = 0; c < axisLen; c++) out[base + c * innerSize] /= sum;
      }
    }
  }
  return new Tensor(shape, out, t.axisLabels);
}

/** Log-softmax via max-shifted log-sum-exp. Values are log-probabilities. */
export function _logSoftmaxForward(t: Tensor, axis: number): Tensor {
  const shape = [...t.shape];
  const data = t.data;
  const out = new Float64Array(data.length);
  const { outerSize, axisLen, innerSize } = _axisLayout(shape, axis);

  if (innerSize === 1) {
    for (let o = 0; o < outerSize; o++) {
      const base = o * axisLen;
      let maxVal = -Infinity;
      for (let c = 0; c < axisLen; c++) {
        const v = data[base + c];
        if (v > maxVal) maxVal = v;
      }
      let sum = 0;
      for (let c = 0; c < axisLen; c++) sum += Math.exp(data[base + c] - maxVal);
      const logSum = maxVal + Math.log(sum);
      for (let c = 0; c < axisLen; c++) out[base + c] = data[base + c] - logSum;
    }
  } else {
    const stride = axisLen * innerSize;
    for (let o = 0; o < outerSize; o++) {
      const oBase = o * stride;
      for (let inner = 0; inner < innerSize; inner++) {
        const base = oBase + inner;
        let maxVal = -Infinity;
        for (let c = 0; c < axisLen; c++) {
          const v = data[base + c * innerSize];
          if (v > maxVal) maxVal = v;
        }
        let sum = 0;
        for (let c = 0; c < axisLen; c++) sum += Math.exp(data[base + c * innerSize] - maxVal);
        const logSum = maxVal + Math.log(sum);
        for (let c = 0; c < axisLen; c++) {
          const idx = base + c * innerSize;
          out[idx] = data[idx] - logSum;
        }
      }
    }
  }
  return new Tensor(shape, out, t.axisLabels);
}

/**
 * Log-softmax VJP. `logY` is the forward output.
 * grad_x = grad_logy - softmax * sum(grad_logy), with softmax = exp(logY).
 */
export function _logSoftmaxBackward(
  logY: Float64Array,
  shape: ReadonlyArray<number>,
  gradOut: Float64Array,
  axis: number
): Float64Array {
  const gradIn = new Float64Array(logY.length);
  const { outerSize, axisLen, innerSize } = _axisLayout(shape, axis);

  if (innerSize === 1) {
    for (let o = 0; o < outerSize; o++) {
      const base = o * axisLen;
      let dot = 0;
      for (let c = 0; c < axisLen; c++) dot += gradOut[base + c];
      for (let c = 0; c < axisLen; c++) {
        gradIn[base + c] = gradOut[base + c] - Math.exp(logY[base + c]) * dot;
      }
    }
  } else {
    const stride = axisLen * innerSize;
    for (let o = 0; o < outerSize; o++) {
      const oBase = o * stride;
      for (let inner = 0; inner < innerSize; inner++) {
        const base = oBase + inner;
        let dot = 0;
        for (let c = 0; c < axisLen; c++) dot += gradOut[base + c * innerSize];
        for (let c = 0; c < axisLen; c++) {
          const idx = base + c * innerSize;
          gradIn[idx] = gradOut[idx] - Math.exp(logY[idx]) * dot;
        }
      }
    }
  }
  return gradIn;
}

/**
 * Softmax VJP: grad_input_i = y_i * (grad_out_i - sum_j grad_out_j * y_j) along `axis`.
 */
export function _softmaxBackward(
  y: Float64Array,
  shape: ReadonlyArray<number>,
  gradOut: Float64Array,
  axis: number
): Float64Array {
  const gradIn = new Float64Array(y.length);
  const { outerSize, axisLen, innerSize } = _axisLayout(shape, axis);

  if (innerSize === 1) {
    for (let o = 0; o < outerSize; o++) {
      const base = o * axisLen;
      let dot = 0;
      for (let c = 0; c < axisLen; c++) dot += gradOut[base + c] * y[base + c];
      for (let c = 0; c < axisLen; c++) {
        gradIn[base + c] = y[base + c] * (gradOut[base + c] - dot);
      }
    }
  } else {
    const stride = axisLen * innerSize;
    for (let o = 0; o < outerSize; o++) {
      const oBase = o * stride;
      for (let inner = 0; inner < innerSize; inner++) {
        const base = oBase + inner;
        let dot = 0;
        for (let c = 0; c < axisLen; c++) {
          const idx = base + c * innerSize;
          dot += gradOut[idx] * y[idx];
        }
        for (let c = 0; c < axisLen; c++) {
          const idx = base + c * innerSize;
          gradIn[idx] = y[idx] * (gradOut[idx] - dot);
        }
      }
    }
  }
  return gradIn;
}

/**
 * Compute both negative log-likelihood loss and softmax probabilities in one
 * pass along `axis` (avoids computing `exp` twice for `TapedTensor.crossEntropy`).
 */
export function _crossEntropyWithProbForward(
  logitsData: Float64Array,
  shape: ReadonlyArray<number>,
  targets: ReadonlyArray<number>,
  axis: number
): { loss: Float64Array; outShape: number[]; prob: Float64Array } {
  const outShape = shape.filter((_, k) => k !== axis);
  if (outShape.length === 0) outShape.push(1);
  const loss = new Float64Array(Tensor.sizeOf(outShape));
  const prob = new Float64Array(logitsData.length);
  const { outerSize, axisLen, innerSize } = _axisLayout(shape, axis);

  let g = 0;
  if (innerSize === 1) {
    for (let o = 0; o < outerSize; o++) {
      const base = o * axisLen;
      let maxVal = -Infinity;
      for (let c = 0; c < axisLen; c++) {
        const v = logitsData[base + c];
        if (v > maxVal) maxVal = v;
      }
      let sum = 0;
      for (let c = 0; c < axisLen; c++) {
        const e = Math.exp(logitsData[base + c] - maxVal);
        prob[base + c] = e;
        sum += e;
      }
      const invSum = 1 / sum;
      for (let c = 0; c < axisLen; c++) prob[base + c] *= invSum;
      const cls = targets[g];
      loss[g] = maxVal + Math.log(sum) - logitsData[base + cls];
      g++;
    }
  } else {
    const stride = axisLen * innerSize;
    for (let o = 0; o < outerSize; o++) {
      const oBase = o * stride;
      for (let inner = 0; inner < innerSize; inner++) {
        const base = oBase + inner;
        let maxVal = -Infinity;
        for (let c = 0; c < axisLen; c++) {
          const v = logitsData[base + c * innerSize];
          if (v > maxVal) maxVal = v;
        }
        let sum = 0;
        for (let c = 0; c < axisLen; c++) {
          const idx = base + c * innerSize;
          const e = Math.exp(logitsData[idx] - maxVal);
          prob[idx] = e;
          sum += e;
        }
        const invSum = 1 / sum;
        for (let c = 0; c < axisLen; c++) prob[base + c * innerSize] *= invSum;
        const cls = targets[g];
        loss[g] = maxVal + Math.log(sum) - logitsData[base + cls * innerSize];
        g++;
      }
    }
  }
  return { loss, outShape, prob };
}

/** Compute the negative log probability of each target along the class axis. */
export function _crossEntropyForward(
  logits: Tensor,
  targets: ReadonlyArray<number>,
  axis: number
): Tensor {
  const { loss, outShape } = _crossEntropyWithProbForward(logits.data, logits.shape, targets, axis);
  return new Tensor(outShape, loss);
}

/** Accumulate cross-entropy gradient directly into `gradSlot`. */
export function _crossEntropyBackwardInto(
  prob: Float64Array,
  shape: ReadonlyArray<number>,
  targets: ReadonlyArray<number>,
  axis: number,
  classes: number,
  upstream: Float64Array,
  gradSlot: Float64Array
): void {
  const { outerSize, axisLen, innerSize } = _axisLayout(shape, axis);
  let g = 0;
  if (innerSize === 1) {
    for (let o = 0; o < outerSize; o++) {
      const base = o * axisLen;
      const scale = upstream[g];
      const cls = targets[g];
      for (let c = 0; c < classes; c++) {
        gradSlot[base + c] += scale * (prob[base + c] - (c === cls ? 1 : 0));
      }
      g++;
    }
  } else {
    const stride = axisLen * innerSize;
    for (let o = 0; o < outerSize; o++) {
      const oBase = o * stride;
      for (let inner = 0; inner < innerSize; inner++) {
        const base = oBase + inner;
        const scale = upstream[g];
        const cls = targets[g];
        for (let c = 0; c < classes; c++) {
          const idx = base + c * innerSize;
          gradSlot[idx] += scale * (prob[idx] - (c === cls ? 1 : 0));
        }
        g++;
      }
    }
  }
}

/** Scale each probability minus its target indicator by the upstream gradient. */
export function _crossEntropyBackward(
  prob: Float64Array,
  shape: ReadonlyArray<number>,
  targets: ReadonlyArray<number>,
  axis: number,
  classes: number,
  upstream: Float64Array
): Float64Array {
  const grad = new Float64Array(prob.length);
  _crossEntropyBackwardInto(prob, shape, targets, axis, classes, upstream, grad);
  return grad;
}

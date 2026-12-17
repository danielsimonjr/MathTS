import { Tensor } from '@danielsimonjr/mathts-tensor';

/** Group flat indices sharing all coordinates except `axis`. */
function _axisGroups(
  shape: ReadonlyArray<number>,
  axis: number
): ReadonlyArray<ReadonlyArray<number>> {
  const rank = shape.length;
  const inCoords = new Array<number>(rank).fill(0);
  const map = new Map<string, number[]>();
  for (let n = 0; n < Tensor.sizeOf(shape); n++) {
    const keyParts: number[] = [];
    for (let k = 0; k < rank; k++) {
      if (k !== axis) keyParts.push(inCoords[k]);
    }
    const key = keyParts.join(',');
    const bucket = map.get(key);
    if (bucket === undefined) map.set(key, [n]);
    else bucket.push(n);
    for (let k = rank - 1; k >= 0; k--) {
      if (++inCoords[k] < shape[k]) break;
      inCoords[k] = 0;
    }
  }
  return [...map.values()];
}

/** Stable softmax forward on one axis; returns probabilities with the same shape as `t`. */
export function _softmaxForward(t: Tensor, axis: number): Tensor {
  const shape = [...t.shape];
  const out = new Float64Array(t.data.length);
  for (const group of _axisGroups(shape, axis)) {
    let maxVal = -Infinity;
    for (const idx of group) {
      const v = t.data[idx];
      if (v > maxVal) maxVal = v;
    }
    let sum = 0;
    for (const idx of group) {
      const e = Math.exp(t.data[idx] - maxVal);
      out[idx] = e;
      sum += e;
    }
    for (const idx of group) out[idx] /= sum;
  }
  return new Tensor(shape, out, t.axisLabels);
}

/** Log-softmax via max-shifted log-sum-exp. Values are log-probabilities. */
export function _logSoftmaxForward(t: Tensor, axis: number): Tensor {
  const shape = [...t.shape];
  const out = new Float64Array(t.data.length);
  for (const group of _axisGroups(shape, axis)) {
    let maxVal = -Infinity;
    for (const idx of group) {
      const v = t.data[idx];
      if (v > maxVal) maxVal = v;
    }
    let sum = 0;
    for (const idx of group) sum += Math.exp(t.data[idx] - maxVal);
    const logSum = maxVal + Math.log(sum);
    for (const idx of group) out[idx] = t.data[idx] - logSum;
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
  for (const group of _axisGroups(shape, axis)) {
    let dot = 0;
    for (const idx of group) dot += gradOut[idx];
    for (const idx of group) {
      gradIn[idx] = gradOut[idx] - Math.exp(logY[idx]) * dot;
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
  for (const group of _axisGroups(shape, axis)) {
    let dot = 0;
    for (const idx of group) dot += gradOut[idx] * y[idx];
    for (const idx of group) {
      gradIn[idx] = y[idx] * (gradOut[idx] - dot);
    }
  }
  return gradIn;
}

/** Compute the negative log probability of each target along the class axis. */
export function _crossEntropyForward(
  logits: Tensor,
  targets: ReadonlyArray<number>,
  axis: number
): Tensor {
  const shape = [...logits.shape];
  const outShape = shape.filter((_, k) => k !== axis);
  if (outShape.length === 0) outShape.push(1);
  const out = new Float64Array(Tensor.sizeOf(outShape));
  const groups = _axisGroups(shape, axis);
  for (let g = 0; g < groups.length; g++) {
    const group = groups[g];
    let maxVal = -Infinity;
    for (const idx of group) {
      if (logits.data[idx] > maxVal) maxVal = logits.data[idx];
    }
    let logSum = 0;
    for (const idx of group) logSum += Math.exp(logits.data[idx] - maxVal);
    logSum = maxVal + Math.log(logSum);
    const cls = targets[g];
    const logitIdx = group[cls];
    out[g] = logSum - logits.data[logitIdx];
  }
  return new Tensor(outShape, out);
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
  const groups = _axisGroups(shape, axis);
  for (let g = 0; g < groups.length; g++) {
    const group = groups[g];
    const scale = upstream[g];
    const cls = targets[g];
    for (let c = 0; c < classes; c++) {
      const idx = group[c];
      grad[idx] = scale * (prob[idx] - (c === cls ? 1 : 0));
    }
  }
  return grad;
}

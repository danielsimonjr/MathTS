// Private helpers shared by the typed signal-processing modules.

type f64 = number;
type i32 = number;

/**
 * Next power of 2
 */
export function nextPowerOf2(n: i32): i32 {
  if (n <= 1) return 1;
  return Math.pow(2, Math.ceil(Math.log2(n))) as i32;
}

/**
 * Direct cross-correlation of two sample arrays, shared by `crossCorrelation` and `correlate`.
 */
export function crossCorrelationValues(a: number[], b: number[]): number[] {
  const na: i32 = a.length;
  const nb: i32 = b.length;
  if (na === 0 || nb === 0) return [];
  const len: i32 = na + nb - 1;
  const result: number[] = new Array(len).fill(0);
  // Output index k corresponds to lag = k - (nb - 1)
  // R[k] = sum_j a[j] * b[j - lag] = sum_j a[j] * b[j - k + nb - 1]
  for (let k: i32 = 0; k < len; k++) {
    let sum: f64 = 0;
    const lag: i32 = k - (nb - 1);
    for (let j: i32 = 0; j < na; j++) {
      const bi: i32 = j - lag;
      if (bi >= 0 && bi < nb) {
        sum += a[j] * b[bi];
      }
    }
    result[k] = sum;
  }
  return result;
}

/**
 * Frame length for a PSD or spectrogram call. An explicit length is used as given and validated.
 * A defaulted one is 256 clamped to the signal length, as `scipy.signal.welch` clamps
 * `nperseg`. An empty signal keeps the 256 default, so it still returns an empty result.
 */
export function resolvePsdFrameLength(signalLength: i32, requested: i32 | undefined): i32 {
  if (requested !== undefined) return requested;
  return signalLength === 0 ? 256 : Math.min(256, signalLength);
}

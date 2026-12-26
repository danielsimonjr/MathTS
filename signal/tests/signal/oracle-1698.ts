/** Reference data of the #1698 and #1699 differential tests. The comparisons are those of #1697. */
import { readFileSync } from 'node:fs';

export { callRaw, expectClose, expectRangeError, expectTypeError, type Cx } from './oracle-1697.js';

function read(path: string, section: string): unknown {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))[section];
}

/** One section of the reference values for spectra, linear prediction and measurements. */
export function spectralReference<T>(section: string): T {
  return read(
    '../../../functions/tests/fixtures/signal-spectral-1698/signal-spectral-1698-ref.json',
    section
  ) as T;
}

/** One section of the reference values for wavelets. */
export function waveletReference<T>(section: string): T {
  return read(
    '../../../functions/tests/fixtures/signal-wavelets-1699/signal-wavelets-1699-ref.json',
    section
  ) as T;
}

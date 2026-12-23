/**
 * N-D morphology, labels, distances, Fourier filters and cosine transforms (#1674, #1675)
 * against scipy; see the three `*-ref.py` generators.
 */
import { loadFixture, runCases } from './oracle-cases.js';

const fixture = (name: string) => loadFixture(new URL(`./${name}-ref.json`, import.meta.url));

runCases('N-D morphology against scipy.ndimage', fixture('nd-morphology'));
runCases('labels, distances and watershed against scipy.ndimage', fixture('nd-labels'));
runCases('Fourier filters and cosine transforms against scipy', fixture('fourier-dct'));

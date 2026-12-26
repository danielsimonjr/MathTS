/**
 * MATLAB image functions (#1674) against GNU Octave with the image package; see the
 * `matlab-*-ref.m` generators.
 */
import { loadFixture, runCases } from './oracle-cases.js';

const fixture = (name: string) => loadFixture(new URL(`./${name}-ref.json`, import.meta.url));

runCases('MATLAB morphology against Octave', fixture('matlab-morph'));
runCases('MATLAB geometry and projections against Octave', fixture('matlab-transform'));
runCases('MATLAB geometry and skeletons against scipy and scikit-image', fixture('image-geometry'));
runCases('projections against independent numpy code', fixture('projections'));

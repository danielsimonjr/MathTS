import { type Generator } from '../random-generators/generator.js';
import { parseMatlabCallArgs, type MatlabRandOptions } from '../random-generators/matlab-rng.js';

/** Where a random function draws from: `stream`, a new stream from `seed`, or the global stream. */
export type StreamOptions = Pick<MatlabRandOptions, 'stream' | 'seed'>;

/** The generator that the options select; without `stream` and `seed` the global MATLAB stream. */
export function streamOf(fn: string, options: StreamOptions): Generator {
  const { stream, seed } = options;
  if (stream === undefined && seed === undefined) return parseMatlabCallArgs(fn, []).gen;
  return parseMatlabCallArgs(fn, [{ stream, seed }]).gen;
}

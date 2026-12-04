import {
  all,
  create,
  map as mapVector,
  forEach as visitVector,
} from '@danielsimonjr/mathts-compat';

const vectorSamples = [6, -2, 3];
export const squaredSamples: number[] = mapVector(
  vectorSamples,
  (value, index, source) => value * source[index[0]]
);
export const positiveSamples = create(all).filter(
  vectorSamples,
  (value, index, source) => value > 0 && source === vectorSamples && index[0] >= 0
);
visitVector(vectorSamples, (value, index, source) => {
  const coordinate: number = index[0];
  const element: number = source[coordinate];
  return value + element;
});

import { it, expect } from 'vitest';
import {
  currentImage,
  imageContents,
  imageCases,
  imageIdentify,
  imageSynthesize,
  type ImageProviders,
} from '../src/index.js';
const gray = [
  [0, 0.2],
  [0.4, 1],
];
const detect: ImageProviders['detect'] = async () => [
  { label: 'a', score: 0.3, bounds: [0, 0, 2, 1] },
  { label: 'b', score: 0.9, bounds: [1, 1, 2, 2] },
];
it('validates frames and propagates device and model failures', async () => {
  expect(await currentImage(async () => gray)).toEqual(gray);
  await expect(
    currentImage(async () => {
      throw new Error('permission denied');
    })
  ).rejects.toThrow('permission denied');
  await expect(
    imageIdentify(gray, async () => {
      throw new Error('offline');
    })
  ).rejects.toThrow('offline');
  for (const frame of [[], [[NaN]], [[2]], [[[0, 1]]], [[0], [1, 0]]])
    await expect(currentImage(async () => frame)).rejects.toThrow();
});
it('ranks predictions and crops half-open bounds without losing channels', async () => {
  expect((await imageContents(gray, detect)).map((m) => m.label)).toEqual(['b', 'a']);
  expect(await imageCases(gray, 'a', detect)).toEqual([[[0], [0.4]]]);
  expect(await imageCases(gray, 'z', detect)).toEqual([]);
  const rgb = gray.map((row) => row.map((x) => [x, x, x]));
  expect(await imageCases(rgb, 'b', detect)).toEqual([[[[1, 1, 1]]]]);
  expect(
    await imageIdentify(gray, async () => [
      { label: 'b', score: 0 },
      { label: 'a', score: 1 },
    ])
  ).toEqual([
    { label: 'a', score: 1 },
    { label: 'b', score: 0 },
  ]);
});
it('rejects invalid scores and boxes', async () => {
  await expect(imageIdentify(gray, async () => [{ label: 'x', score: NaN }])).rejects.toThrow();
  for (const bounds of [
    [-1, 0, 1, 1],
    [0, 0, 3, 2],
    [1, 0, 1, 1],
    [0, 0.1, 1, 1],
  ] as const)
    await expect(
      imageContents(gray, async () => [{ label: 'x', score: 1, bounds }])
    ).rejects.toThrow();
});
it('passes a prompt to the generator and checks the output', async () => {
  expect(await imageSynthesize('sky', async (p) => (p === 'sky' ? [[[0, 0, 1, 1]]] : []))).toEqual([
    [[0, 0, 1, 1]],
  ]);
  await expect(imageSynthesize('sky', async () => [[-1]])).rejects.toThrow();
  await expect(imageSynthesize(' ', async () => gray)).rejects.toThrow();
});

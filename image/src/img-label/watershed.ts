/**
 * Watershed from markers by the image foresting transform (`scipy.ndimage.watershed_ift`).
 *
 * @packageDocumentation
 */

import { type NDImage, flattenND, unflattenND } from '../img-core/types.js';
import { padForKernel, withDataOf } from '../img-morph/neighborhood.js';
import { neighborStructure } from './labeling.js';

/** Doubly linked queues of elements, one per cost. */
class CostQueues {
  private readonly head: Int32Array;
  private readonly tail: Int32Array;
  private readonly next: Int32Array;
  private readonly prev: Int32Array;

  constructor(size: number, costs: number) {
    this.head = new Int32Array(costs).fill(-1);
    this.tail = new Int32Array(costs).fill(-1);
    this.next = new Int32Array(size).fill(-1);
    this.prev = new Int32Array(size).fill(-1);
  }

  first(cost: number): number {
    return this.head[cost];
  }

  insert(p: number, cost: number, atFront: boolean): void {
    const neighbor = atFront ? this.head[cost] : this.tail[cost];
    this.next[p] = atFront ? neighbor : -1;
    this.prev[p] = atFront ? -1 : neighbor;
    if (neighbor < 0) {
      this.head[cost] = p;
      this.tail[cost] = p;
    } else if (atFront) {
      this.prev[neighbor] = p;
      this.head[cost] = p;
    } else {
      this.next[neighbor] = p;
      this.tail[cost] = p;
    }
  }

  remove(p: number, cost: number): void {
    const [a, b] = [this.prev[p], this.next[p]];
    if (a < 0) this.head[cost] = b;
    else this.next[a] = b;
    if (b < 0) this.tail[cost] = a;
    else this.prev[b] = a;
  }
}

/**
 * Watershed from markers with the image foresting transform (`scipy.ndimage.watershed_ift`,
 * Falcao et al.): every element takes the label of the marker that reaches it along the path
 * whose largest grey-level step is smallest.
 *
 * Markers with a positive label win ties over negative (background) ones. Between equal paths the
 * first one found wins, and the search starts at the last positive marker. Two defects of SciPy 1.18.1 are not reproduced: its neighbour test
 * lets paths wrap from the end of one row to the start of the next, and it leaves an element
 * that is alone in its queue there after the cost has changed.
 *
 * @param input - N-D array of integers in `[0, 65535]`
 * @param markers - Integer markers with the shape of `input`; 0 is unmarked
 * @param structure - `3 x 3 x ...` array of the neighbours that connect (default: the cross)
 * @returns Array of labels; an element that no marker reaches is 0
 *
 * @example
 * watershedIft([0, 0, 9, 0, 0], [1, 0, 0, 0, 2]) // [1, 1, 2, 2, 2]
 */
export function watershedIft(input: NDImage, markers: NDImage, structure?: NDImage): NDImage {
  const fn = 'watershedIft';
  const img = flattenND(fn, input);
  if (img.data.some((v) => !Number.isInteger(v) || v < 0 || v > 65535)) {
    throw new RangeError(`${fn}: input must hold integers in [0, 65535]`);
  }
  const seeds = flattenND(fn, markers);
  if (seeds.shape.join() !== img.shape.join()) {
    throw new RangeError(`${fn}: input and markers must have equal shapes`);
  }
  if (seeds.data.some((v) => !Number.isInteger(v))) {
    throw new RangeError(`${fn}: markers must be integers`);
  }
  const kernel = neighborStructure(fn, structure, img.shape.length, false);
  const grey = padForKernel(img, kernel, 'constant', 0);
  const label = padForKernel(withDataOf(img, seeds.data), kernel, 'constant', 0).data;
  const { data, positions, deltas } = grey;
  const costs = img.data.reduce((a, b) => Math.max(a, b), 0) + 1;
  const cost = new Int32Array(data.length).fill(costs);
  const done = new Uint8Array(data.length).fill(1); // the margin counts as visited
  const queues = new CostQueues(data.length, costs);
  for (const p of positions) {
    done[p] = 0;
    if (label[p] === 0) continue;
    cost[p] = 0;
    queues.insert(p, 0, label[p] > 0);
  }
  for (let level = 0; level < costs; level++) {
    for (let v = queues.first(level); v >= 0; v = queues.first(level)) {
      queues.remove(v, level);
      done[v] = 1;
      for (const d of deltas) {
        const p = v + d;
        if (done[p] === 1) continue;
        const reach = Math.max(cost[v], Math.abs(data[p] - data[v]));
        if (reach >= cost[p]) continue;
        if (cost[p] < costs) queues.remove(p, cost[p]);
        cost[p] = reach;
        label[p] = label[v];
        queues.insert(p, reach, label[v] > 0);
      }
    }
  }
  return unflattenND(
    Float64Array.from(positions, (p) => label[p]),
    img.shape
  );
}

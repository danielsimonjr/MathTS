/**
 * Tape — records the sequence of ops during a forward pass so we can
 * replay them in reverse to compute the vector-Jacobian product.
 *
 * Each TapedTensor wraps a primal Tensor + a tape-node id. Ops on
 * TapedTensors record their backward closures into a shared Tape.
 * After the forward pass, calling Tape.backward(outputGrad) walks the
 * tape in reverse, accumulating gradients into each input slot.
 *
 * v0.1.0 supports the same ops as DualTensor: add, sub, mul, scale.
 * v0.2.0 adds: contract (named-index), matmul (batched rank-N).
 */
type BackwardFn = (outputGrad: Float64Array) => void;

interface TapeNode {
  readonly inputIds: ReadonlyArray<number>;
  readonly backward: BackwardFn;
  readonly outputGradSlot: Float64Array;
}

/**
 * Throw when two TapedTensors come from different Tapes: their ids index
 * different gradient-slot tables, so combining them would corrupt gradients.
 */
export function assertSameTape(
  a: { readonly tape: Tape; readonly epoch?: number },
  b: { readonly tape: Tape; readonly epoch?: number }
): void {
  if (b?.tape === undefined) {
    throw new TypeError(
      'TapedTensor: expected a tracked TapedTensor operand. Track the operand in the same computation before combining them.'
    );
  }
  if (a.tape !== b.tape) {
    throw new Error(
      'TapedTensor: operands belong to different Tapes. Create both operands in the same tracked computation.'
    );
  }
  if (a.epoch !== undefined) a.tape.assertCurrentEpoch(a.epoch, 'TapedTensor');
  if (b.epoch !== undefined) b.tape.assertCurrentEpoch(b.epoch, 'TapedTensor');
}

/**
 * Records the operations of a forward pass so that `backward` can replay them in reverse.
 *
 * `allocate` gives inputs negative ids. `record` gives operations non-negative ids.
 * Each id owns a gradient slot. `backward` writes `outputGrad` into the output slot: it replaces the
 * value in that slot. Before replay it clears every op-output slot so a stale cotangent is not added
 * again. Input slots (negative ids) stay, so a second `backward` adds one more copy of the gradient.
 */
export class Tape {
  private nodes: TapeNode[] = [];
  private inputGradSlots = new Map<number, Float64Array>();

  /** Set after {@link backward}; new ops must call {@link reset} first. */
  private graphSealed = false;

  /** Nesting depth for {@link noGrad} — ops do not append tape nodes while &gt; 0. */
  private noGradDepth = 0;

  // S3 fix: disjoint ID namespaces. Inputs use negative IDs, ops use
  // non-negative IDs. Eliminates the v0.4.0-review collision where
  // id = nodes.length + 1000 would collide with op ids past 1000 entries.
  private nextOpId = 0;
  private nextInputId = -1; // negatives = inputs; non-negatives = ops

  private assertGraphOpen(what: string): void {
    if (this.graphSealed) {
      throw new Error(
        `${what}: tape graph was consumed by backward(); call Tape.reset() before recording a new forward pass`
      );
    }
  }

  /** Allocate a fresh id for an input or intermediate. */
  allocate(size: number): { id: number; gradSlot: Float64Array } {
    this.assertGraphOpen('Tape.allocate');
    const id = this.nextInputId--;
    const gradSlot = new Float64Array(size);
    this.inputGradSlots.set(id, gradSlot);
    return { id, gradSlot };
  }

  record(
    inputIds: ReadonlyArray<number>,
    outputSize: number,
    backward: BackwardFn
  ): { id: number; gradSlot: Float64Array } {
    if (this.noGradDepth > 0) {
      const id = this.nextInputId--;
      const gradSlot = new Float64Array(outputSize);
      this.inputGradSlots.set(id, gradSlot);
      return { id, gradSlot };
    }
    this.assertGraphOpen('Tape.record');
    const outputGradSlot = new Float64Array(outputSize);
    const id = this.nextOpId++;
    this.nodes.push({ inputIds, backward, outputGradSlot });
    this.inputGradSlots.set(id, outputGradSlot);
    return { id, gradSlot: outputGradSlot };
  }

  /**
   * Run `fn` without recording new tape nodes (inference / frozen subgraph).
   * Gradients do not flow through values created inside the callback.
   */
  noGrad<T>(fn: () => T): T {
    this.noGradDepth++;
    try {
      return fn();
    } finally {
      this.noGradDepth--;
    }
  }

  /** True when {@link noGrad} is not active and ops record nodes on this tape. */
  get recording(): boolean {
    return this.noGradDepth === 0;
  }

  /**
   * Seed the final output's gradient slot, then replay in reverse.
   *
   * Input gradient slots accumulate across calls. Intermediate op output slots
   * are cleared before each replay so a second backward does not read stale
   * cotangents left from the previous pass (which would triple accumulated input
   * gradients on chains such as square → sum).
   */
  backward(outputId: number, outputGrad: Float64Array, opts?: { retainGraph?: boolean }): void {
    const slot = this.inputGradSlots.get(outputId);
    if (!slot) throw new Error(`Tape.backward: unknown outputId ${outputId}`);

    for (const node of this.nodes) {
      node.outputGradSlot.fill(0);
    }

    // E19 fix: overwrite the seed (slot starts at 0). The previous += was
    // wasteful and could double-count if backward() were re-invoked.
    slot.set(outputGrad);
    // Op ids are monotonic and equal the node index, and a node only reads
    // slots of earlier ids, so nodes recorded after `outputId` cannot
    // contribute: start the replay at the output op itself.
    const start = outputId >= 0 ? outputId : this.nodes.length - 1;
    for (let n = start; n >= 0; n--) {
      this.nodes[n].backward(this.nodes[n].outputGradSlot);
    }

    if (opts?.retainGraph !== true) {
      this.graphSealed = true;
    }
  }

  /**
   * Drop every recorded node, closure and gradient slot and restart id allocation.
   * TapedTensors created before the reset are invalid afterwards: do not use them.
   *
   * Reusing a tape across training steps without `reset()` (or `new Tape()`)
   * after each `backward()` will leak memory because each forward pass appends
   * nodes until the graph is sealed; call `reset()` before the next forward.
   */
  reset(): void {
    this.nodes = [];
    this.inputGradSlots.clear();
    this.nextOpId = 0;
    this.nextInputId = -1;
    this.graphSealed = false;
    this.epoch++;
  }

  /** Incremented by {@link reset}; a TapedTensor records the epoch it was created in. */
  epoch = 0;

  /** Throw when `tensorEpoch` predates the last {@link reset} (its id may now name another slot). */
  assertCurrentEpoch(tensorEpoch: number, what: string): void {
    if (tensorEpoch !== this.epoch) {
      throw new Error(
        `${what}: this TapedTensor was created before Tape.reset() and is no longer valid`
      );
    }
  }

  getInputGrad(id: number): Float64Array | undefined {
    return this.inputGradSlots.get(id);
  }
}

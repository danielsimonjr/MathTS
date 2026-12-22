/**
 * NumPy 2.5.5 bit-exact {@link PCG64} (XSL-RR-128/64) and {@link PCG64DXSM} (DXSM-128/64)
 * BitGenerators.
 *
 * The hot-path 128-bit LCG step and 64-bit output permutations operate on 32-bit/16-bit
 * numeric limbs (exact inside IEEE-754 53-bit integers) so scalar draws perform zero
 * `BigInt` allocations. `advance()`, `jumped()`, and `state` use exact 128-bit `BigInt`
 * arithmetic matching `numpy.random.PCG64` and `numpy.random.PCG64DXSM` bit-for-bit.
 */

import {
  assertRngNonNegInt,
  type BitGeneratorState,
  type PCG64DXSMState,
  type PCG64State,
} from './types.js';
import { type SeedInput } from './seed-sequence.js';
import { BitGenerator64 } from './bit-generator.js';

const MASK128 = (1n << 128n) - 1n;
const MASK64 = (1n << 64n) - 1n;

// PCG_DEFAULT_MULTIPLIER_128 = 0x2360ed051fc65da44385df649fccf645
const PCG_DEFAULT_MUL_128 = 0x2360ed051fc65da44385df649fccf645n;
const DEF_M0 = 0xf645;
const DEF_M1 = 0x9fcc;
const DEF_M2 = 0xdf64;
const DEF_M3 = 0x4385;
const DEF_M4 = 0x5da4;
const DEF_M5 = 0x1fc6;
const DEF_M6 = 0xed05;
const DEF_M7 = 0x2360;

// PCG_CHEAP_MULTIPLIER_128 = 0xda942042e4dd58b5
const PCG_CHEAP_MUL_64 = 0xda942042e4dd58b5n;
const CHP_M0 = 0x58b5;
const CHP_M1 = 0xe4dd;
const CHP_M2 = 0x2042;
const CHP_M3 = 0xda94;

// NumPy PCG64 / PCG64DXSM golden-ratio jump delta = ceil((phi - 1) * 2^128)
const PCG_JUMP_DELTA = 0x9e3779b97f4a7c15f39cc0605cedc835n;

/**
 * Exact O(log delta) LCG advance over mod 2^128: Brown's algorithm (same as pcg_advance_lcg_128).
 */
function advanceLcg128(state: bigint, delta: bigint, curMult: bigint, curPlus: bigint): bigint {
  let d = BigInt.asUintN(128, delta);
  let mult = curMult;
  let plus = curPlus;
  let accMult = 1n;
  let accPlus = 0n;
  while (d > 0n) {
    if ((d & 1n) !== 0n) {
      accMult = (accMult * mult) & MASK128;
      accPlus = (accPlus * mult + plus) & MASK128;
    }
    plus = ((mult + 1n) * plus) & MASK128;
    mult = (mult * mult) & MASK128;
    d >>= 1n;
  }
  return (accMult * state + accPlus) & MASK128;
}

function pack128(s0: number, s1: number, s2: number, s3: number): bigint {
  return (
    BigInt(s0 >>> 0) |
    (BigInt(s1 >>> 0) << 32n) |
    (BigInt(s2 >>> 0) << 64n) |
    (BigInt(s3 >>> 0) << 96n)
  );
}

/** Multiply two 64-bit unsigned integers (lo, hi) modulo 2^64 using 16-bit limbs. */
function mul64Mod(aLo: number, aHi: number, bLo: number, bHi: number, out: Uint32Array): void {
  const a0 = aLo & 0xffff;
  const a1 = aLo >>> 16;
  const a2 = aHi & 0xffff;
  const a3 = aHi >>> 16;

  const b0 = bLo & 0xffff;
  const b1 = bLo >>> 16;
  const b2 = bHi & 0xffff;
  const b3 = bHi >>> 16;

  let t = a0 * b0;
  const r0 = t & 0xffff;
  t = Math.floor(t / 65536) + a0 * b1 + a1 * b0;
  const r1 = t & 0xffff;
  t = Math.floor(t / 65536) + a0 * b2 + a1 * b1 + a2 * b0;
  const r2 = t & 0xffff;
  t = Math.floor(t / 65536) + a0 * b3 + a1 * b2 + a2 * b1 + a3 * b0;
  const r3 = t & 0xffff;

  out[0] = (r0 | (r1 << 16)) >>> 0;
  out[1] = (r2 | (r3 << 16)) >>> 0;
}

function coerceDelta(fn: string, delta: number | bigint): bigint {
  if (typeof delta === 'bigint') {
    return delta;
  }
  if (typeof delta === 'number') {
    if (!Number.isInteger(delta) || !Number.isFinite(delta)) {
      throw new TypeError(`${fn}: delta must be an integer`);
    }
    return BigInt(delta);
  }
  throw new TypeError(`${fn}: delta must be an integer or bigint`);
}

function coerceJumps(fn: string, jumps: number): number {
  if (typeof jumps !== 'number' || !Number.isSafeInteger(jumps)) {
    throw new TypeError(`${fn}: jumps must be an integer`);
  }
  if (jumps < 0) {
    throw new RangeError(`${fn}: jumps must be non-negative (got ${jumps})`);
  }
  return jumps;
}

/**
 * Permuted Congruential Generator (PCG-XSL-RR-128/64) matching `numpy.random.PCG64`
 * (NumPy 2.5.5, bit-exact).
 *
 * Uses a 128-bit LCG state with 128-bit odd increment and the XSL-RR-128/64 output function.
 * Default BitGenerator backing {@link defaultRng}.
 *
 * @example
 * ```ts
 * const bg = new PCG64(0);
 * bg.nextUint64(); // 11749869230777074271n
 * ```
 */
export class PCG64 extends BitGenerator64 {
  readonly name = 'PCG64';

  // 128-bit state as four unsigned 32-bit limbs (little-endian: s0 = bits 0..31)
  private _s0 = 0;
  private _s1 = 0;
  private _s2 = 0;
  private _s3 = 0;

  // 128-bit odd increment as four unsigned 32-bit limbs
  private _i0 = 1;
  private _i1 = 0;
  private _i2 = 0;
  private _i3 = 0;

  /**
   * Create a new {@link PCG64} BitGenerator seeded from `seed`.
   *
   * @param seed - Optional integer, bigint, array, `Uint32Array`, `SeedSequence`, or `null`.
   */
  constructor(seed?: SeedInput) {
    super(seed);
    const data = this.seedSeq.generateState(4, 'uint64');
    const initState = (data[0] << 64n) | data[1];
    const initSeq = (data[2] << 64n) | data[3];
    const inc = ((initSeq << 1n) | 1n) & MASK128;
    // pcg_setseq_128_srandom_r: state = 0; step(); state += initState; step();
    const state = ((inc + initState) * PCG_DEFAULT_MUL_128 + inc) & MASK128;
    this._setLimbs(state, inc);
  }

  private _setLimbs(state: bigint, inc: bigint): void {
    const st = state & MASK128;
    const ic = inc & MASK128;
    this._s0 = Number(st & 0xffffffffn);
    this._s1 = Number((st >> 32n) & 0xffffffffn);
    this._s2 = Number((st >> 64n) & 0xffffffffn);
    this._s3 = Number((st >> 96n) & 0xffffffffn);
    this._i0 = Number(ic & 0xffffffffn);
    this._i1 = Number((ic >> 32n) & 0xffffffffn);
    this._i2 = Number((ic >> 64n) & 0xffffffffn);
    this._i3 = Number((ic >> 96n) & 0xffffffffn);
  }

  /** Advance the 128-bit LCG state by one step using exact 16-bit limb arithmetic. */
  private _step(): void {
    const a0 = this._s0 & 0xffff;
    const a1 = this._s0 >>> 16;
    const a2 = this._s1 & 0xffff;
    const a3 = this._s1 >>> 16;
    const a4 = this._s2 & 0xffff;
    const a5 = this._s2 >>> 16;
    const a6 = this._s3 & 0xffff;
    const a7 = this._s3 >>> 16;

    let t = a0 * DEF_M0 + (this._i0 & 0xffff);
    const r0 = t & 0xffff;

    t = Math.floor(t / 65536) + a0 * DEF_M1 + a1 * DEF_M0 + (this._i0 >>> 16);
    const r1 = t & 0xffff;

    t = Math.floor(t / 65536) + a0 * DEF_M2 + a1 * DEF_M1 + a2 * DEF_M0 + (this._i1 & 0xffff);
    const r2 = t & 0xffff;

    t =
      Math.floor(t / 65536) +
      a0 * DEF_M3 +
      a1 * DEF_M2 +
      a2 * DEF_M1 +
      a3 * DEF_M0 +
      (this._i1 >>> 16);
    const r3 = t & 0xffff;

    t =
      Math.floor(t / 65536) +
      a0 * DEF_M4 +
      a1 * DEF_M3 +
      a2 * DEF_M2 +
      a3 * DEF_M1 +
      a4 * DEF_M0 +
      (this._i2 & 0xffff);
    const r4 = t & 0xffff;

    t =
      Math.floor(t / 65536) +
      a0 * DEF_M5 +
      a1 * DEF_M4 +
      a2 * DEF_M3 +
      a3 * DEF_M2 +
      a4 * DEF_M1 +
      a5 * DEF_M0 +
      (this._i2 >>> 16);
    const r5 = t & 0xffff;

    t =
      Math.floor(t / 65536) +
      a0 * DEF_M6 +
      a1 * DEF_M5 +
      a2 * DEF_M4 +
      a3 * DEF_M3 +
      a4 * DEF_M2 +
      a5 * DEF_M1 +
      a6 * DEF_M0 +
      (this._i3 & 0xffff);
    const r6 = t & 0xffff;

    t =
      Math.floor(t / 65536) +
      a0 * DEF_M7 +
      a1 * DEF_M6 +
      a2 * DEF_M5 +
      a3 * DEF_M4 +
      a4 * DEF_M3 +
      a5 * DEF_M2 +
      a6 * DEF_M1 +
      a7 * DEF_M0 +
      (this._i3 >>> 16);
    const r7 = t & 0xffff;

    this._s0 = (r0 | (r1 << 16)) >>> 0;
    this._s1 = (r2 | (r3 << 16)) >>> 0;
    this._s2 = (r4 | (r5 << 16)) >>> 0;
    this._s3 = (r6 | (r7 << 16)) >>> 0;
  }

  /** Step the 128-bit LCG and compute XSL-RR-128/64 into `rawLo`/`rawHi`. */
  override nextRaw64ToParts(): void {
    this._step();
    const xLo = (this._s0 ^ this._s2) >>> 0;
    const xHi = (this._s1 ^ this._s3) >>> 0;
    const rot = this._s3 >>> 26; // top 6 bits of state (hi >>> 58)
    if (rot === 0) {
      this._rawLo = xLo;
      this._rawHi = xHi;
    } else if (rot < 32) {
      this._rawLo = ((xLo >>> rot) | (xHi << (32 - rot))) >>> 0;
      this._rawHi = ((xHi >>> rot) | (xLo << (32 - rot))) >>> 0;
    } else if (rot === 32) {
      this._rawLo = xHi;
      this._rawHi = xLo;
    } else {
      const r = rot - 32;
      this._rawLo = ((xHi >>> r) | (xLo << (32 - r))) >>> 0;
      this._rawHi = ((xLo >>> r) | (xHi << (32 - r))) >>> 0;
    }
  }

  /**
   * Advance (or rewind for negative `delta`) the underlying 128-bit LCG by `delta` steps
   * in O(log |delta|) time, matching `numpy.random.PCG64.advance(delta)`.
   *
   * @param delta - Number of 64-bit draws to advance (may be negative modulo 2^128).
   * @returns `this` for chaining.
   */
  advance(delta: number | bigint): this {
    const d = coerceDelta('PCG64.advance', delta);
    const st = pack128(this._s0, this._s1, this._s2, this._s3);
    const ic = pack128(this._i0, this._i1, this._i2, this._i3);
    const next = advanceLcg128(st, d, PCG_DEFAULT_MUL_128, ic);
    this._setLimbs(next, ic);
    this._hasUint32 = 0;
    this._uinteger = 0;
    return this;
  }

  /**
   * Return a new {@link PCG64} instance whose state is jumped ahead by `jumps` golden-ratio
   * steps (`jumps * 0x9e3779b97f4a7c15f39cc0605cedc835`), matching `numpy.random.PCG64.jumped`.
   *
   * @param jumps - Non-negative integer number of jumps (default `1`).
   * @returns New jumped {@link PCG64} instance.
   */
  jumped(jumps = 1): PCG64 {
    const n = coerceJumps('PCG64.jumped', jumps);
    const clone = new PCG64(this.seedSeq);
    const st = pack128(this._s0, this._s1, this._s2, this._s3);
    const ic = pack128(this._i0, this._i1, this._i2, this._i3);
    const next = advanceLcg128(st, BigInt(n) * PCG_JUMP_DELTA, PCG_DEFAULT_MUL_128, ic);
    clone._setLimbs(next, ic);
    clone._hasUint32 = 0;
    clone._uinteger = 0;
    return clone;
  }

  /**
   * Spawn `nChildren` independent child {@link PCG64} generators.
   *
   * @param nChildren - Number of children to spawn.
   * @returns Array of `nChildren` independent {@link PCG64} instances.
   */
  override spawn(nChildren: number): PCG64[] {
    assertRngNonNegInt('PCG64.spawn', 'nChildren', nChildren);
    return this.seedSeq.spawn(nChildren).map((seq) => new PCG64(seq));
  }

  /** Snapshot of the internal 128-bit LCG state, increment, and 32-bit buffer. */
  override get state(): PCG64State {
    return {
      bitGenerator: 'PCG64',
      state: {
        state: pack128(this._s0, this._s1, this._s2, this._s3),
        inc: pack128(this._i0, this._i1, this._i2, this._i3),
      },
      hasUint32: this._hasUint32,
      uinteger: this._uinteger >>> 0,
    };
  }

  override set state(value: BitGeneratorState) {
    if (value.bitGenerator !== 'PCG64') {
      throw new TypeError(`PCG64.state: expected state for 'PCG64', got '${value.bitGenerator}'`);
    }
    this._setLimbs(value.state.state, value.state.inc);
    this._hasUint32 = value.hasUint32 ? 1 : 0;
    this._uinteger = value.uinteger >>> 0;
  }
}

/**
 * Permuted Congruential Generator (PCG-DXSM-128/64) matching `numpy.random.PCG64DXSM`
 * (NumPy 2.5.5, bit-exact).
 *
 * Uses the stronger DXSM (double xor-shift-multiply) output permutation evaluated on the
 * pre-step state and a fast 64-bit LCG multiplier (`0xda942042e4dd58b5`) for stepping.
 *
 * @example
 * ```ts
 * const bg = new PCG64DXSM(0);
 * bg.nextUint64(); // 15672045205194312304n
 * ```
 */
export class PCG64DXSM extends BitGenerator64 {
  readonly name = 'PCG64DXSM';

  private _s0 = 0;
  private _s1 = 0;
  private _s2 = 0;
  private _s3 = 0;

  private _i0 = 1;
  private _i1 = 0;
  private _i2 = 0;
  private _i3 = 0;

  private readonly _mulScratch = new Uint32Array(2);

  /**
   * Create a new {@link PCG64DXSM} BitGenerator seeded from `seed`.
   *
   * @param seed - Optional integer, bigint, array, `Uint32Array`, `SeedSequence`, or `null`.
   */
  constructor(seed?: SeedInput) {
    super(seed);
    const data = this.seedSeq.generateState(4, 'uint64');
    const initState = (data[0] << 64n) | data[1];
    const initSeq = (data[2] << 64n) | data[3];
    const inc = ((initSeq << 1n) | 1n) & MASK128;
    // NumPy seeds PCG64DXSM identically to PCG64 using PCG_DEFAULT_MULTIPLIER_128.
    const state = ((inc + initState) * PCG_DEFAULT_MUL_128 + inc) & MASK128;
    this._setLimbs(state, inc);
  }

  private _setLimbs(state: bigint, inc: bigint): void {
    const st = state & MASK128;
    const ic = inc & MASK128;
    this._s0 = Number(st & 0xffffffffn);
    this._s1 = Number((st >> 32n) & 0xffffffffn);
    this._s2 = Number((st >> 64n) & 0xffffffffn);
    this._s3 = Number((st >> 96n) & 0xffffffffn);
    this._i0 = Number(ic & 0xffffffffn);
    this._i1 = Number((ic >> 32n) & 0xffffffffn);
    this._i2 = Number((ic >> 64n) & 0xffffffffn);
    this._i3 = Number((ic >> 96n) & 0xffffffffn);
  }

  /** Advance 128-bit state with the 64-bit cheap multiplier `0xda942042e4dd58b5`. */
  private _stepCheap(): void {
    const a0 = this._s0 & 0xffff;
    const a1 = this._s0 >>> 16;
    const a2 = this._s1 & 0xffff;
    const a3 = this._s1 >>> 16;
    const a4 = this._s2 & 0xffff;
    const a5 = this._s2 >>> 16;
    const a6 = this._s3 & 0xffff;
    const a7 = this._s3 >>> 16;

    let t = a0 * CHP_M0 + (this._i0 & 0xffff);
    const r0 = t & 0xffff;

    t = Math.floor(t / 65536) + a0 * CHP_M1 + a1 * CHP_M0 + (this._i0 >>> 16);
    const r1 = t & 0xffff;

    t = Math.floor(t / 65536) + a0 * CHP_M2 + a1 * CHP_M1 + a2 * CHP_M0 + (this._i1 & 0xffff);
    const r2 = t & 0xffff;

    t =
      Math.floor(t / 65536) +
      a0 * CHP_M3 +
      a1 * CHP_M2 +
      a2 * CHP_M1 +
      a3 * CHP_M0 +
      (this._i1 >>> 16);
    const r3 = t & 0xffff;

    t =
      Math.floor(t / 65536) +
      a1 * CHP_M3 +
      a2 * CHP_M2 +
      a3 * CHP_M1 +
      a4 * CHP_M0 +
      (this._i2 & 0xffff);
    const r4 = t & 0xffff;

    t =
      Math.floor(t / 65536) +
      a2 * CHP_M3 +
      a3 * CHP_M2 +
      a4 * CHP_M1 +
      a5 * CHP_M0 +
      (this._i2 >>> 16);
    const r5 = t & 0xffff;

    t =
      Math.floor(t / 65536) +
      a3 * CHP_M3 +
      a4 * CHP_M2 +
      a5 * CHP_M1 +
      a6 * CHP_M0 +
      (this._i3 & 0xffff);
    const r6 = t & 0xffff;

    t =
      Math.floor(t / 65536) +
      a4 * CHP_M3 +
      a5 * CHP_M2 +
      a6 * CHP_M1 +
      a7 * CHP_M0 +
      (this._i3 >>> 16);
    const r7 = t & 0xffff;

    this._s0 = (r0 | (r1 << 16)) >>> 0;
    this._s1 = (r2 | (r3 << 16)) >>> 0;
    this._s2 = (r4 | (r5 << 16)) >>> 0;
    this._s3 = (r6 | (r7 << 16)) >>> 0;
  }

  /** Evaluate DXSM on pre-step state, then step LCG with cheap multiplier. */
  override nextRaw64ToParts(): void {
    // Read pre-step state (hi = [s2, s3], lo = [s0, s1])
    let hiLo = this._s2 >>> 0;
    let hiHi = this._s3 >>> 0;
    const loLo = (this._s0 | 1) >>> 0;
    const loHi = this._s1 >>> 0;

    // Step LCG immediately after capturing pre-step limbs
    this._stepCheap();

    // hi ^= hi >> 32
    hiLo = (hiLo ^ hiHi) >>> 0;

    // hi *= PCG_CHEAP_MUL_64 (lo = 0xe4dd58b5, hi = 0xda942042)
    mul64Mod(hiLo, hiHi, 0xe4dd58b5, 0xda942042, this._mulScratch);
    hiLo = this._mulScratch[0];
    hiHi = this._mulScratch[1];

    // hi ^= hi >> 48 (top 16 bits of hiHi XORed into low 16 bits of hiLo)
    hiLo = (hiLo ^ (hiHi >>> 16)) >>> 0;

    // hi *= (lo | 1)
    mul64Mod(hiLo, hiHi, loLo, loHi, this._mulScratch);
    this._rawLo = this._mulScratch[0];
    this._rawHi = this._mulScratch[1];
  }

  /**
   * Advance (or rewind) the 128-bit LCG by `delta` steps in O(log |delta|) time,
   * matching `numpy.random.PCG64DXSM.advance(delta)`.
   *
   * @param delta - Number of 64-bit draws to advance.
   * @returns `this` for chaining.
   */
  advance(delta: number | bigint): this {
    const d = coerceDelta('PCG64DXSM.advance', delta);
    const st = pack128(this._s0, this._s1, this._s2, this._s3);
    const ic = pack128(this._i0, this._i1, this._i2, this._i3);
    const next = advanceLcg128(st, d, PCG_CHEAP_MUL_64 & MASK64, ic);
    this._setLimbs(next, ic);
    this._hasUint32 = 0;
    this._uinteger = 0;
    return this;
  }

  /**
   * Return a new {@link PCG64DXSM} instance jumped ahead by `jumps` golden-ratio steps,
   * matching `numpy.random.PCG64DXSM.jumped`.
   *
   * @param jumps - Non-negative integer number of jumps (default `1`).
   * @returns New jumped {@link PCG64DXSM} instance.
   */
  jumped(jumps = 1): PCG64DXSM {
    const n = coerceJumps('PCG64DXSM.jumped', jumps);
    const clone = new PCG64DXSM(this.seedSeq);
    const st = pack128(this._s0, this._s1, this._s2, this._s3);
    const ic = pack128(this._i0, this._i1, this._i2, this._i3);
    const next = advanceLcg128(st, BigInt(n) * PCG_JUMP_DELTA, PCG_CHEAP_MUL_64, ic);
    clone._setLimbs(next, ic);
    clone._hasUint32 = 0;
    clone._uinteger = 0;
    return clone;
  }

  /**
   * Spawn `nChildren` independent child {@link PCG64DXSM} generators.
   *
   * @param nChildren - Number of children to spawn.
   * @returns Array of `nChildren` independent {@link PCG64DXSM} instances.
   */
  override spawn(nChildren: number): PCG64DXSM[] {
    assertRngNonNegInt('PCG64DXSM.spawn', 'nChildren', nChildren);
    return this.seedSeq.spawn(nChildren).map((seq) => new PCG64DXSM(seq));
  }

  /** Snapshot of the internal 128-bit LCG state, increment, and 32-bit buffer. */
  override get state(): PCG64DXSMState {
    return {
      bitGenerator: 'PCG64DXSM',
      state: {
        state: pack128(this._s0, this._s1, this._s2, this._s3),
        inc: pack128(this._i0, this._i1, this._i2, this._i3),
      },
      hasUint32: this._hasUint32,
      uinteger: this._uinteger >>> 0,
    };
  }

  override set state(value: BitGeneratorState) {
    if (value.bitGenerator !== 'PCG64DXSM') {
      throw new TypeError(
        `PCG64DXSM.state: expected state for 'PCG64DXSM', got '${value.bitGenerator}'`
      );
    }
    this._setLimbs(value.state.state, value.state.inc);
    this._hasUint32 = value.hasUint32 ? 1 : 0;
    this._uinteger = value.uinteger >>> 0;
  }
}

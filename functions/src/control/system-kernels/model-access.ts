/**
 * Shared access helpers for the control-design modules: coercion to state
 * space, delay-aware evaluation of a model at one complex point, and rebuilding
 * a model with its metadata.
 *
 * @packageDocumentation
 */

import { type LtiModel, type LtiModelInput, StateSpaceModel, toLtiModel } from '../models.js';
import type { ComplexPoint, LtiSystemOptions, NormalizedStateSpace } from '../types.js';
import { hasDelay } from './delay-channels.js';

export { channelDelays, delayFactor, hasDelay } from './delay-channels.js';

/** Coerce any LTI model input to a state-space model; improper transfer functions are rejected. */
export function toStateSpaceModel(
  sys: LtiModelInput,
  name: string,
  mode: 'any' | 'continuous' | 'discrete' = 'any'
): StateSpaceModel {
  const model = toLtiModel(sys, mode, name);
  if (!model.isProper) {
    throw new RangeError(`${name}: the system must be proper`);
  }
  return model instanceof StateSpaceModel ? model : model.toSs();
}

/** I/O metadata (sample time, channel names, delays) of a model as constructor options. */
export function ioMetadata(model: LtiModel): LtiSystemOptions {
  return {
    dt: model.dt,
    name: model.name,
    inputName: model.inputName,
    outputName: model.outputName,
    inputDelay: model.inputDelay,
    outputDelay: model.outputDelay,
    ioDelay: model.ioDelay,
  };
}

/** Build a state-space model from kernel matrices, keeping the I/O metadata of `like`. */
export function rebuildStateSpace(
  parts: NormalizedStateSpace,
  like: LtiModel,
  extra: LtiSystemOptions = {}
): StateSpaceModel {
  return new StateSpaceModel(parts.A, parts.B, parts.C, parts.D, {
    ...ioMetadata(like),
    ...extra,
  });
}

/** Evaluate the `outputs x inputs` transfer matrix at `s` (or `z`), transport delays included. */
export function evalModelAt(model: LtiModel, s: ComplexPoint): ComplexPoint[][] {
  const H = model.evalfr(s);
  return Array.isArray(H) ? H : [[H]];
}

/** Reject a model with delays where a design formula has no term for them. */
export function requireDelayFree<M extends LtiModel>(model: M, name: string): M {
  if (hasDelay(model)) {
    throw new RangeError(
      `${name}: models with delays are not supported; use ` +
        (model.isDiscrete ? 'absorbDelay' : 'pade') +
        ' first'
    );
  }
  return model;
}

/** Delay-free state-space model for the design functions; see {@link requireDelayFree}. */
export function toDesignModel(
  sys: LtiModelInput,
  name: string,
  mode: 'any' | 'continuous' | 'discrete' = 'any'
): StateSpaceModel {
  return requireDelayFree(toStateSpaceModel(sys, name, mode), name);
}

/** Point on the stability boundary for angular frequency `w` (rad/s): `jw` or `exp(j w dt)`. */
export function boundaryPoint(w: number, dt: number): ComplexPoint {
  return dt === 0 ? { re: 0, im: w } : { re: Math.cos(w * dt), im: Math.sin(w * dt) };
}

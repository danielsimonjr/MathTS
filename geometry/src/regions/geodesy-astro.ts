/**
 * Geodesy (WGS-84 ellipsoidal & spherical) and spherical astronomy functions for
 * #1656 (Mathematica parity).
 *
 * @packageDocumentation
 */

import { EARTH_RADIUS_KM } from '../transforms/geodesy.js';
import { assertRegionFiniteScalar } from './region-types.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/** WGS-84 ellipsoid parameters (metres). */
const WGS84_A = 6378137.0;
const WGS84_F = 1 / 298.257223563;
const WGS84_B = WGS84_A * (1 - WGS84_F);
const MEAN_EARTH_RADIUS_M = EARTH_RADIUS_KM * 1000;

/** Geodetic model selector (`'WGS84'` ellipsoid default, or `'sphere'`). */
export type GeoModel = 'WGS84' | 'sphere';

/** Geographic coordinate object matching Mathematica `GeoPosition[{lat, lon, elev?}]`. */
export interface GeoPositionObject {
  /** Runtime discriminator tag (`'GeoPosition'`). */
  readonly _type: 'GeoPosition';
  /** Geodetic latitude in degrees (`[-90, 90]`). */
  readonly latitude: number;
  /** Geodetic longitude in degrees (`[-180, 180]`). */
  readonly longitude: number;
  /** Optional elevation above datum in metres. */
  readonly elevation?: number;
  /** Geodetic datum name (default `'WGS84'`). */
  readonly datum: GeoModel;
}

/** Input accepted by geodetic functions: a {@link GeoPositionObject} or `[lat, lon, elev?]` tuple. */
export type GeoPositionInput = GeoPositionObject | readonly number[];

/** Geodetic displacement matching Mathematica `GeoDisplacement[{distance, bearing}]`. */
export interface GeoDisplacementObject {
  /** Runtime discriminator tag (`'GeoDisplacement'`). */
  readonly _type: 'GeoDisplacement';
  /** Surface distance in metres (`>= 0`). */
  readonly distance: number;
  /** Initial bearing / azimuth in degrees clockwise from true North (`[0, 360)`). */
  readonly bearing: number;
}

/** Geodesic calculation options. */
export interface GeoOptions {
  /** Geodetic Earth model (`'WGS84'` default, or `'sphere'`). */
  model?: GeoModel;
  /** Distance unit for displacement/destination (`'m'` default, or `'km'`). */
  units?: 'm' | 'km';
}

/** Geographic bounding box returned by {@link geoBoundingBox}. */
export interface GeoBoundingBoxResult {
  /** South-west corner position. */
  readonly sw: GeoPositionObject;
  /** North-east corner position. */
  readonly ne: GeoPositionObject;
}

/** Astronomical celestial coordinate frame. */
export type AstroFrame = 'ICRS' | 'equatorial' | 'galactic' | 'ecliptic' | 'horizon';

/** Astronomical position object matching Mathematica `AstroPosition[{lon, lat}, frame]`. */
export interface AstroPositionObject {
  /** Runtime discriminator tag (`'AstroPosition'`). */
  readonly _type: 'AstroPosition';
  /** Longitudinal coordinate in degrees (RA / l / lambda / azimuth, normalized to `[0, 360)`). */
  readonly lon: number;
  /** Latitudinal coordinate in degrees (Dec / b / beta / altitude, in `[-90, 90]`). */
  readonly lat: number;
  /** Celestial coordinate frame (default `'ICRS'`). */
  readonly frame: AstroFrame;
  /** Optional radial distance. */
  readonly distance?: number;
}

/** Options for {@link astroPosition}. */
export interface AstroPositionOptions {
  /** Celestial reference frame (default `'ICRS'`). */
  frame?: AstroFrame;
  /** Optional distance. */
  distance?: number;
  /** Input angle units (`'deg'` default, or `'rad'`). */
  units?: 'deg' | 'rad';
}

/** Options for {@link astroAngularSeparation}. */
export interface AstroSeparationOptions {
  /** Output angular units (`'deg'` default, or `'rad'`). */
  units?: 'deg' | 'rad';
}

function normalizeLon180(lon: number): number {
  if (lon >= -180 && lon <= 180) return lon === 0 ? 0 : lon;
  let x = ((((lon + 180) % 360) + 360) % 360) - 180;
  if (x === -180 && lon > 0) x = 180;
  return x === 0 ? 0 : x;
}

function normalizeDeg360(deg: number): number {
  const x = ((deg % 360) + 360) % 360;
  return x === 0 ? 0 : x;
}

function isGeoPositionObject(val: unknown): val is GeoPositionObject {
  return (
    typeof val === 'object' &&
    val !== null &&
    '_type' in val &&
    (val as { _type: unknown })._type === 'GeoPosition'
  );
}

function isGeoDisplacementObject(val: unknown): val is GeoDisplacementObject {
  return (
    typeof val === 'object' &&
    val !== null &&
    '_type' in val &&
    (val as { _type: unknown })._type === 'GeoDisplacement'
  );
}

function isAstroPositionObject(val: unknown): val is AstroPositionObject {
  return (
    typeof val === 'object' &&
    val !== null &&
    '_type' in val &&
    (val as { _type: unknown })._type === 'AstroPosition'
  );
}

function parseGeoPos(fn: string, input: unknown): GeoPositionObject {
  if (isGeoPositionObject(input)) return input;
  if (Array.isArray(input) && (input.length === 2 || input.length === 3)) {
    const lat = assertRegionFiniteScalar(fn, 'latitude', input[0]);
    const lon = assertRegionFiniteScalar(fn, 'longitude', input[1]);
    const elev =
      input.length === 3 ? assertRegionFiniteScalar(fn, 'elevation', input[2]) : undefined;
    return geoPosition(lat, lon, elev);
  }
  throw new TypeError(`${fn}: expected a GeoPosition or [lat, lon] tuple`);
}

/**
 * Construct a geodetic position matching Mathematica `GeoPosition[{lat, lon, elev?}]`.
 *
 * Accepts either `(lat, lon, elev?, datum?)` or `([lat, lon, elev?], datum?)`.
 * Latitude must lie in `[-90, 90]`; longitude is normalized to `[-180, 180]`.
 *
 * @param latOrTuple - Latitude in degrees or `[lat, lon, elev?]` tuple
 * @param lonOrDatum - Longitude in degrees (when first arg is number) or datum string
 * @param elevation - Optional elevation in metres
 * @param datum - Optional geodetic model (`'WGS84'` default or `'sphere'`)
 * @returns Frozen {@link GeoPositionObject}
 */
export function geoPosition(
  latOrTuple: number | readonly number[],
  lonOrDatum?: number | GeoModel,
  elevation?: number,
  datum?: GeoModel
): GeoPositionObject {
  let lat: number;
  let lon: number;
  let elev: number | undefined;
  let model: GeoModel = 'WGS84';

  if (Array.isArray(latOrTuple)) {
    if (latOrTuple.length !== 2 && latOrTuple.length !== 3) {
      throw new RangeError('geoPosition: coordinate tuple must have length 2 or 3');
    }
    lat = assertRegionFiniteScalar('geoPosition', 'latitude', latOrTuple[0]);
    lon = assertRegionFiniteScalar('geoPosition', 'longitude', latOrTuple[1]);
    elev =
      latOrTuple.length === 3
        ? assertRegionFiniteScalar('geoPosition', 'elevation', latOrTuple[2])
        : undefined;
    if (lonOrDatum !== undefined) {
      if (lonOrDatum !== 'WGS84' && lonOrDatum !== 'sphere') {
        throw new RangeError(`geoPosition: datum must be 'WGS84' or 'sphere'`);
      }
      model = lonOrDatum;
    }
  } else {
    lat = assertRegionFiniteScalar('geoPosition', 'latitude', latOrTuple);
    lon = assertRegionFiniteScalar('geoPosition', 'longitude', lonOrDatum);
    elev =
      elevation !== undefined
        ? assertRegionFiniteScalar('geoPosition', 'elevation', elevation)
        : undefined;
    if (datum !== undefined) {
      if (datum !== 'WGS84' && datum !== 'sphere') {
        throw new RangeError(`geoPosition: datum must be 'WGS84' or 'sphere'`);
      }
      model = datum;
    }
  }

  if (lat < -90 || lat > 90) {
    throw new RangeError(`geoPosition: latitude must be in [-90, 90], got ${lat}`);
  }
  const obj: GeoPositionObject =
    elev === undefined
      ? { _type: 'GeoPosition', latitude: lat, longitude: normalizeLon180(lon), datum: model }
      : {
          _type: 'GeoPosition',
          latitude: lat,
          longitude: normalizeLon180(lon),
          elevation: elev,
          datum: model,
        };
  return Object.freeze(obj);
}

/**
 * Extract latitude in degrees matching Mathematica `Latitude[pos]`.
 *
 * @param pos - Single {@link GeoPositionInput} or array of positions
 * @returns Latitude in degrees (or array of latitudes)
 */
export function latitude(pos: GeoPositionInput): number;
export function latitude(pos: readonly GeoPositionInput[]): number[];
export function latitude(pos: GeoPositionInput | readonly GeoPositionInput[]): number | number[] {
  if (
    Array.isArray(pos) &&
    (pos.length === 0 || Array.isArray(pos[0]) || isGeoPositionObject(pos[0]))
  ) {
    return (pos as readonly GeoPositionInput[]).map((p) => parseGeoPos('latitude', p).latitude);
  }
  return parseGeoPos('latitude', pos).latitude;
}

/**
 * Extract longitude in degrees matching Mathematica `Longitude[pos]`.
 *
 * @param pos - Single {@link GeoPositionInput} or array of positions
 * @returns Longitude in degrees (or array of longitudes)
 */
export function longitude(pos: GeoPositionInput): number;
export function longitude(pos: readonly GeoPositionInput[]): number[];
export function longitude(pos: GeoPositionInput | readonly GeoPositionInput[]): number | number[] {
  if (
    Array.isArray(pos) &&
    (pos.length === 0 || Array.isArray(pos[0]) || isGeoPositionObject(pos[0]))
  ) {
    return (pos as readonly GeoPositionInput[]).map((p) => parseGeoPos('longitude', p).longitude);
  }
  return parseGeoPos('longitude', pos).longitude;
}

/**
 * Extract `[latitude, longitude]` pair(s) in degrees matching Mathematica
 * `LatitudeLongitude[pos]`.
 *
 * @param pos - Single {@link GeoPositionInput} or array of positions
 * @returns `[latitude, longitude]` tuple or array of tuples
 */
export function latitudeLongitude(pos: GeoPositionInput): [number, number];
export function latitudeLongitude(pos: readonly GeoPositionInput[]): [number, number][];
export function latitudeLongitude(
  pos: GeoPositionInput | readonly GeoPositionInput[]
): [number, number] | [number, number][] {
  if (
    Array.isArray(pos) &&
    (pos.length === 0 || Array.isArray(pos[0]) || isGeoPositionObject(pos[0]))
  ) {
    return (pos as readonly GeoPositionInput[]).map((p) => {
      const gp = parseGeoPos('latitudeLongitude', p);
      return [gp.latitude, gp.longitude];
    });
  }
  const gp = parseGeoPos('latitudeLongitude', pos);
  return [gp.latitude, gp.longitude];
}

/**
 * Compute minimal geographic latitude and longitude bounds matching Mathematica
 * `GeoBounds[locs]`.
 *
 * Returns `[[latMin, latMax], [lonMin, lonMax]]`. Handles antimeridian wraparound
 * by choosing the smallest longitudinal arc containing all points.
 *
 * @param positions - Non-empty array of {@link GeoPositionInput} locations
 * @returns `[[latMin, latMax], [lonMin, lonMax]]` in degrees
 */
export function geoBounds(
  positions: readonly GeoPositionInput[]
): [[number, number], [number, number]] {
  if (!Array.isArray(positions) || positions.length === 0) {
    throw new RangeError('geoBounds: positions must be a non-empty array');
  }
  const pts = positions.map((p) => parseGeoPos('geoBounds', p));
  let latMin = Infinity;
  let latMax = -Infinity;
  const lons: number[] = [];
  for (const p of pts) {
    if (p.latitude < latMin) latMin = p.latitude;
    if (p.latitude > latMax) latMax = p.latitude;
    lons.push(p.longitude);
  }
  if (lons.length === 1) {
    return [
      [latMin, latMax],
      [lons[0], lons[0]],
    ];
  }
  // Find largest longitudinal gap on the circle to handle antimeridian crossing cleanly
  const sorted = lons.slice().sort((a, b) => a - b);
  let maxGap = -1;
  let gapIdx = sorted.length - 1;
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = sorted[i + 1] - sorted[i];
    if (gap > maxGap) {
      maxGap = gap;
      gapIdx = i;
    }
  }
  const wrapGap = 360 - (sorted[sorted.length - 1] - sorted[0]);
  if (wrapGap >= maxGap) {
    return [
      [latMin, latMax],
      [sorted[0], sorted[sorted.length - 1]],
    ];
  }
  // Arc crosses ±180° meridian
  return [
    [latMin, latMax],
    [sorted[gapIdx + 1], sorted[gapIdx]],
  ];
}

/**
 * Compute the South-West and North-East bounding box corners matching Mathematica
 * `GeoBoundingBox[locs]`.
 *
 * @param positions - Non-empty array of {@link GeoPositionInput} locations
 * @returns `{ sw, ne }` {@link GeoPositionObject} pair
 */
export function geoBoundingBox(positions: readonly GeoPositionInput[]): GeoBoundingBoxResult {
  const [[latMin, latMax], [lonMin, lonMax]] = geoBounds(positions);
  return {
    sw: geoPosition(latMin, lonMin),
    ne: geoPosition(latMax, lonMax),
  };
}

// =============================================================================
// Geodesic Inverse & Direct Solvers (Vincenty WGS-84 + Spherical)
// =============================================================================

function sphericalInverse(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number
): { distance: number; bearing: number } {
  const phi1 = lat1Deg * DEG2RAD;
  const phi2 = lat2Deg * DEG2RAD;
  const dPhi = (lat2Deg - lat1Deg) * DEG2RAD;
  const dLon = (lon2Deg - lon1Deg) * DEG2RAD;
  const sinDPhi = Math.sin(dPhi / 2);
  const sinDLon = Math.sin(dLon / 2);
  const a = sinDPhi * sinDPhi + Math.cos(phi1) * Math.cos(phi2) * sinDLon * sinDLon;
  const c = 2 * Math.atan2(Math.sqrt(Math.min(1, a)), Math.sqrt(Math.max(0, 1 - a)));
  const distance = MEAN_EARTH_RADIUS_M * c;
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  const bearing = distance === 0 ? 0 : normalizeDeg360(Math.atan2(y, x) * RAD2DEG);
  return { distance, bearing };
}

function vincentyInverse(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number
): { distance: number; bearing: number } {
  const phi1 = lat1Deg * DEG2RAD;
  const phi2 = lat2Deg * DEG2RAD;
  const L = (lon2Deg - lon1Deg) * DEG2RAD;
  if (Math.abs(phi1 - phi2) < 1e-15 && Math.abs(L) < 1e-15) {
    return { distance: 0, bearing: 0 };
  }

  const U1 = Math.atan((1 - WGS84_F) * Math.tan(phi1));
  const U2 = Math.atan((1 - WGS84_F) * Math.tan(phi2));
  const sinU1 = Math.sin(U1);
  const cosU1 = Math.cos(U1);
  const sinU2 = Math.sin(U2);
  const cosU2 = Math.cos(U2);

  let lambda = L;
  let sinSigma = 0;
  let cosSigma = 0;
  let sigma = 0;
  let sinAlpha = 0;
  let cosSqAlpha = 0;
  let cos2SigmaM = 0;
  let converged = false;

  for (let iter = 0; iter < 200; iter++) {
    const sinLambda = Math.sin(lambda);
    const cosLambda = Math.cos(lambda);
    const t1 = cosU2 * sinLambda;
    const t2 = cosU1 * sinU2 - sinU1 * cosU2 * cosLambda;
    sinSigma = Math.sqrt(t1 * t1 + t2 * t2);
    if (sinSigma === 0) return { distance: 0, bearing: 0 };
    cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLambda;
    sigma = Math.atan2(sinSigma, cosSigma);
    sinAlpha = (cosU1 * cosU2 * sinLambda) / sinSigma;
    cosSqAlpha = 1 - sinAlpha * sinAlpha;
    cos2SigmaM = cosSqAlpha !== 0 ? cosSigma - (2 * sinU1 * sinU2) / cosSqAlpha : 0;
    const C = (WGS84_F / 16) * cosSqAlpha * (4 + WGS84_F * (4 - 3 * cosSqAlpha));
    const lambdaPrev = lambda;
    lambda =
      L +
      (1 - C) *
        WGS84_F *
        sinAlpha *
        (sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)));
    if (Math.abs(lambda - lambdaPrev) < 1e-12) {
      converged = true;
      break;
    }
  }

  if (!converged) {
    // Nearly antipodal fallback to spherical geodesic
    return sphericalInverse(lat1Deg, lon1Deg, lat2Deg, lon2Deg);
  }

  const uSq = (cosSqAlpha * (WGS84_A * WGS84_A - WGS84_B * WGS84_B)) / (WGS84_B * WGS84_B);
  const A = 1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
  const B = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));
  const deltaSigma =
    B *
    sinSigma *
    (cos2SigmaM +
      (B / 4) *
        (cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM) -
          (B / 6) *
            cos2SigmaM *
            (-3 + 4 * sinSigma * sinSigma) *
            (-3 + 4 * cos2SigmaM * cos2SigmaM)));
  const distance = WGS84_B * A * (sigma - deltaSigma);
  const az1 = Math.atan2(
    cosU2 * Math.sin(lambda),
    cosU1 * sinU2 - sinU1 * cosU2 * Math.cos(lambda)
  );
  return { distance, bearing: normalizeDeg360(az1 * RAD2DEG) };
}

function sphericalDirect(
  lat1Deg: number,
  lon1Deg: number,
  distanceM: number,
  bearingDeg: number
): GeoPositionObject {
  const phi1 = lat1Deg * DEG2RAD;
  const lam1 = lon1Deg * DEG2RAD;
  const brng = bearingDeg * DEG2RAD;
  const delta = distanceM / MEAN_EARTH_RADIUS_M;
  const sinPhi1 = Math.sin(phi1);
  const cosPhi1 = Math.cos(phi1);
  const sinDelta = Math.sin(delta);
  const cosDelta = Math.cos(delta);
  const sinPhi2 = Math.max(
    -1,
    Math.min(1, sinPhi1 * cosDelta + cosPhi1 * sinDelta * Math.cos(brng))
  );
  const phi2 = Math.asin(sinPhi2);
  const lam2 = lam1 + Math.atan2(Math.sin(brng) * sinDelta * cosPhi1, cosDelta - sinPhi1 * sinPhi2);
  return geoPosition(phi2 * RAD2DEG, lam2 * RAD2DEG, undefined, 'sphere');
}

function vincentyDirect(
  lat1Deg: number,
  lon1Deg: number,
  distanceM: number,
  bearingDeg: number
): GeoPositionObject {
  if (distanceM === 0) return geoPosition(lat1Deg, lon1Deg, undefined, 'WGS84');
  const phi1 = lat1Deg * DEG2RAD;
  const lam1 = lon1Deg * DEG2RAD;
  const alpha1 = bearingDeg * DEG2RAD;
  const sinAlpha1 = Math.sin(alpha1);
  const cosAlpha1 = Math.cos(alpha1);

  const tanU1 = (1 - WGS84_F) * Math.tan(phi1);
  const cosU1 = 1 / Math.sqrt(1 + tanU1 * tanU1);
  const sinU1 = tanU1 * cosU1;
  const sigma1 = Math.atan2(tanU1, cosAlpha1);
  const sinAlpha = cosU1 * sinAlpha1;
  const cosSqAlpha = 1 - sinAlpha * sinAlpha;
  const uSq = (cosSqAlpha * (WGS84_A * WGS84_A - WGS84_B * WGS84_B)) / (WGS84_B * WGS84_B);
  const A = 1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
  const B = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));

  let sigma = distanceM / (WGS84_B * A);
  let sinSigma = 0;
  let cosSigma = 0;
  let cos2SigmaM = 0;
  for (let iter = 0; iter < 200; iter++) {
    cos2SigmaM = Math.cos(2 * sigma1 + sigma);
    sinSigma = Math.sin(sigma);
    cosSigma = Math.cos(sigma);
    const deltaSigma =
      B *
      sinSigma *
      (cos2SigmaM +
        (B / 4) *
          (cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM) -
            (B / 6) *
              cos2SigmaM *
              (-3 + 4 * sinSigma * sinSigma) *
              (-3 + 4 * cos2SigmaM * cos2SigmaM)));
    const sigmaPrev = sigma;
    sigma = distanceM / (WGS84_B * A) + deltaSigma;
    if (Math.abs(sigma - sigmaPrev) < 1e-12) break;
  }

  const tmp = sinU1 * sinSigma - cosU1 * cosSigma * cosAlpha1;
  const phi2 = Math.atan2(
    sinU1 * cosSigma + cosU1 * sinSigma * cosAlpha1,
    (1 - WGS84_F) * Math.sqrt(sinAlpha * sinAlpha + tmp * tmp)
  );
  const lambda = Math.atan2(sinSigma * sinAlpha1, cosU1 * cosSigma - sinU1 * sinSigma * cosAlpha1);
  const C = (WGS84_F / 16) * cosSqAlpha * (4 + WGS84_F * (4 - 3 * cosSqAlpha));
  const L =
    lambda -
    (1 - C) *
      WGS84_F *
      sinAlpha *
      (sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)));
  return geoPosition(phi2 * RAD2DEG, (lam1 + L) * RAD2DEG, undefined, 'WGS84');
}

/**
 * Initial geodesic bearing (azimuth) from `pos1` to `pos2` in degrees clockwise
 * from true North (`[0, 360)`), matching Mathematica `GeoDirection[pos1, pos2]`.
 *
 * Uses the WGS-84 ellipsoid (Vincenty inverse) by default, or mean-radius sphere
 * when `{ model: 'sphere' }` is passed.
 *
 * @param pos1 - Starting geographic position
 * @param pos2 - Target geographic position
 * @param opts - Optional `{ model?: 'WGS84' | 'sphere' }`
 * @returns Initial azimuth in degrees in `[0, 360)`
 */
export function geoDirection(
  pos1: GeoPositionInput,
  pos2: GeoPositionInput,
  opts?: GeoOptions
): number {
  const p1 = parseGeoPos('geoDirection', pos1);
  const p2 = parseGeoPos('geoDirection', pos2);
  const model: GeoModel = opts?.model ?? p1.datum ?? 'WGS84';
  const res =
    model === 'sphere'
      ? sphericalInverse(p1.latitude, p1.longitude, p2.latitude, p2.longitude)
      : vincentyInverse(p1.latitude, p1.longitude, p2.latitude, p2.longitude);
  return res.bearing;
}

/**
 * Construct or compute a geodesic displacement `{ distance, bearing }`, matching
 * Mathematica `GeoDisplacement[{d, alpha}]` and `GeoDisplacement[pos1, pos2]`.
 *
 * - `geoDisplacement(distance, bearing)` or `geoDisplacement([distance, bearing])`:
 *   constructs a frozen {@link GeoDisplacementObject} (distance in metres, or km with `{ units: 'km' }`).
 * - `geoDisplacement(pos1, pos2, opts?)`: computes the geodesic distance and initial
 *   bearing from `pos1` to `pos2`.
 *
 * @param arg1 - Distance (number), `[distance, bearing]` tuple, or start {@link GeoPositionObject}
 * @param arg2 - Bearing in degrees, end {@link GeoPositionInput}, or {@link GeoOptions}
 * @param opts - Optional {@link GeoOptions}
 * @returns Frozen {@link GeoDisplacementObject}
 */
export function geoDisplacement(
  arg1: number | readonly [number, number] | GeoPositionObject,
  arg2?: number | GeoPositionInput | GeoOptions,
  opts?: GeoOptions
): GeoDisplacementObject {
  if (isGeoPositionObject(arg1)) {
    const p2 = parseGeoPos('geoDisplacement', arg2);
    const model: GeoModel = opts?.model ?? arg1.datum ?? 'WGS84';
    const inv =
      model === 'sphere'
        ? sphericalInverse(arg1.latitude, arg1.longitude, p2.latitude, p2.longitude)
        : vincentyInverse(arg1.latitude, arg1.longitude, p2.latitude, p2.longitude);
    const distance = opts?.units === 'km' ? inv.distance / 1000 : inv.distance;
    return Object.freeze({ _type: 'GeoDisplacement', distance, bearing: inv.bearing });
  }

  let dist: number;
  let brng: number;
  let resolvedOpts: GeoOptions | undefined = opts;
  if (Array.isArray(arg1)) {
    if (arg1.length !== 2) {
      throw new RangeError('geoDisplacement: [distance, bearing] tuple must have length 2');
    }
    dist = assertRegionFiniteScalar('geoDisplacement', 'distance', arg1[0]);
    brng = assertRegionFiniteScalar('geoDisplacement', 'bearing', arg1[1]);
    if (
      typeof arg2 === 'object' &&
      arg2 !== null &&
      !Array.isArray(arg2) &&
      !isGeoPositionObject(arg2) &&
      ('model' in arg2 || 'units' in arg2 || Object.keys(arg2).length === 0)
    ) {
      resolvedOpts = arg2 as GeoOptions;
    }
  } else {
    dist = assertRegionFiniteScalar('geoDisplacement', 'distance', arg1);
    brng = assertRegionFiniteScalar('geoDisplacement', 'bearing', arg2);
  }
  if (dist < 0) throw new RangeError(`geoDisplacement: distance must be >= 0, got ${dist}`);
  const distM = resolvedOpts?.units === 'km' ? dist * 1000 : dist;
  return Object.freeze({
    _type: 'GeoDisplacement',
    distance: distM,
    bearing: normalizeDeg360(brng),
  });
}

/**
 * Compute the destination position reached from `start` along a geodesic of given
 * distance and initial bearing, matching Mathematica
 * `GeoDestination[pos, GeoDisplacement[{d, alpha}]]`.
 *
 * @param start - Starting {@link GeoPositionInput}
 * @param dispOrDist - {@link GeoDisplacementObject}, `[distance, bearing]` tuple, or distance scalar
 * @param bearingOrOpts - Bearing in degrees (when `dispOrDist` is scalar) or {@link GeoOptions}
 * @param opts - Optional {@link GeoOptions}
 * @returns Destination {@link GeoPositionObject}
 */
export function geoDestination(
  start: GeoPositionInput,
  dispOrDist: GeoDisplacementObject | readonly [number, number] | number,
  bearingOrOpts?: number | GeoOptions,
  opts?: GeoOptions
): GeoPositionObject {
  const p = parseGeoPos('geoDestination', start);
  let distM: number;
  let brng: number;
  let resolvedOpts: GeoOptions | undefined = opts;

  if (isGeoDisplacementObject(dispOrDist)) {
    distM = dispOrDist.distance;
    brng = dispOrDist.bearing;
    if (typeof bearingOrOpts === 'object' && bearingOrOpts !== null) {
      resolvedOpts = bearingOrOpts;
    }
  } else if (Array.isArray(dispOrDist)) {
    if (dispOrDist.length !== 2) {
      throw new RangeError('geoDestination: [distance, bearing] tuple must have length 2');
    }
    if (typeof bearingOrOpts === 'object' && bearingOrOpts !== null) {
      resolvedOpts = bearingOrOpts;
    }
    const rawDist = assertRegionFiniteScalar('geoDestination', 'distance', dispOrDist[0]);
    if (rawDist < 0) throw new RangeError(`geoDestination: distance must be >= 0, got ${rawDist}`);
    distM = resolvedOpts?.units === 'km' ? rawDist * 1000 : rawDist;
    brng = assertRegionFiniteScalar('geoDestination', 'bearing', dispOrDist[1]);
  } else {
    const rawDist = assertRegionFiniteScalar('geoDestination', 'distance', dispOrDist);
    if (rawDist < 0) throw new RangeError(`geoDestination: distance must be >= 0, got ${rawDist}`);
    brng = assertRegionFiniteScalar('geoDestination', 'bearing', bearingOrOpts);
    distM = resolvedOpts?.units === 'km' ? rawDist * 1000 : rawDist;
  }

  const model: GeoModel = resolvedOpts?.model ?? p.datum ?? 'WGS84';
  if (model === 'sphere') {
    return sphericalDirect(p.latitude, p.longitude, distM, brng);
  }
  return vincentyDirect(p.latitude, p.longitude, distM, brng);
}

// =============================================================================
// Spherical Astronomy (Mathematica AstroPosition & AstroAngularSeparation)
// =============================================================================

/** Exact IAU J2000 equatorial (ICRS) <-> Galactic rotation matrix (rows are galactic basis in ICRS). */
const ICRS_TO_GALACTIC: readonly (readonly [number, number, number])[] = [
  [-0.0548755604162154, -0.873437090234885, -0.4838350155487132],
  [0.4941094278755837, -0.4448296299600112, 0.7469822444972188],
  [-0.8676661490190047, -0.1980763734312015, 0.4559837761750669],
];

/** IAU 2006 J2000 mean obliquity of the ecliptic (23°26'21.406"). */
const OBLIQUITY_J2000_RAD = (23 + 26 / 60 + 21.406 / 3600) * DEG2RAD;

function astroToIcrsUnitVec(pos: AstroPositionObject): [number, number, number] {
  const l = pos.lon * DEG2RAD;
  const b = pos.lat * DEG2RAD;
  const x = Math.cos(b) * Math.cos(l);
  const y = Math.cos(b) * Math.sin(l);
  const z = Math.sin(b);
  if (pos.frame === 'ICRS' || pos.frame === 'equatorial' || pos.frame === 'horizon') {
    return [x, y, z];
  }
  if (pos.frame === 'galactic') {
    return [
      ICRS_TO_GALACTIC[0][0] * x + ICRS_TO_GALACTIC[1][0] * y + ICRS_TO_GALACTIC[2][0] * z,
      ICRS_TO_GALACTIC[0][1] * x + ICRS_TO_GALACTIC[1][1] * y + ICRS_TO_GALACTIC[2][1] * z,
      ICRS_TO_GALACTIC[0][2] * x + ICRS_TO_GALACTIC[1][2] * y + ICRS_TO_GALACTIC[2][2] * z,
    ];
  }
  const c = Math.cos(OBLIQUITY_J2000_RAD);
  const s = Math.sin(OBLIQUITY_J2000_RAD);
  return [x, c * y - s * z, s * y + c * z];
}

function icrsUnitVecToFrame(
  v: readonly [number, number, number],
  frame: AstroFrame
): [number, number] {
  let fx = v[0];
  let fy = v[1];
  let fz = v[2];
  if (frame === 'galactic') {
    fx =
      ICRS_TO_GALACTIC[0][0] * v[0] + ICRS_TO_GALACTIC[0][1] * v[1] + ICRS_TO_GALACTIC[0][2] * v[2];
    fy =
      ICRS_TO_GALACTIC[1][0] * v[0] + ICRS_TO_GALACTIC[1][1] * v[1] + ICRS_TO_GALACTIC[1][2] * v[2];
    fz =
      ICRS_TO_GALACTIC[2][0] * v[0] + ICRS_TO_GALACTIC[2][1] * v[1] + ICRS_TO_GALACTIC[2][2] * v[2];
  } else if (frame === 'ecliptic') {
    const c = Math.cos(OBLIQUITY_J2000_RAD);
    const s = Math.sin(OBLIQUITY_J2000_RAD);
    fx = v[0];
    fy = c * v[1] + s * v[2];
    fz = -s * v[1] + c * v[2];
  }
  const lon = normalizeDeg360(Math.atan2(fy, fx) * RAD2DEG);
  const lat = Math.asin(Math.max(-1, Math.min(1, fz))) * RAD2DEG;
  return [lon, lat];
}

/**
 * Construct or frame-convert an astronomical sky position matching Mathematica
 * `AstroPosition[{ra, dec}, frame]` and `AstroPosition[apos, frame]`.
 *
 * Defaults to ICRS equatorial coordinates `[RA, Dec]` in degrees (or radians with
 * `{ units: 'rad' }`). Supports `'ICRS'`, `'equatorial'`, `'galactic'`, `'ecliptic'`,
 * and `'horizon'` frames.
 *
 * @param lonOrTuple - Longitudinal coordinate, `[lon, lat]` tuple, or existing {@link AstroPositionObject}
 * @param latOrOpts - Latitudinal coordinate (when first arg is number) or {@link AstroPositionOptions}
 * @param opts - Optional {@link AstroPositionOptions}
 * @returns Frozen {@link AstroPositionObject}
 */
export function astroPosition(
  lonOrTuple: number | readonly [number, number] | AstroPositionObject,
  latOrOpts?: number | AstroPositionOptions,
  opts?: AstroPositionOptions
): AstroPositionObject {
  const validFrames: readonly AstroFrame[] = [
    'ICRS',
    'equatorial',
    'galactic',
    'ecliptic',
    'horizon',
  ];

  if (isAstroPositionObject(lonOrTuple)) {
    const targetOpts = typeof latOrOpts === 'object' && latOrOpts !== null ? latOrOpts : opts;
    const frame: AstroFrame = targetOpts?.frame ?? lonOrTuple.frame;
    if (!validFrames.includes(frame)) {
      throw new RangeError(`astroPosition: unsupported celestial frame '${String(frame)}'`);
    }
    const icrs = astroToIcrsUnitVec(lonOrTuple);
    const [lon, lat] = icrsUnitVecToFrame(icrs, frame);
    const dist = targetOpts?.distance ?? lonOrTuple.distance;
    const obj: AstroPositionObject =
      dist === undefined
        ? { _type: 'AstroPosition', lon, lat, frame }
        : { _type: 'AstroPosition', lon, lat, frame, distance: dist };
    return Object.freeze(obj);
  }

  let rawLon: number;
  let rawLat: number;
  let resolvedOpts: AstroPositionOptions | undefined = opts;
  if (Array.isArray(lonOrTuple)) {
    if (lonOrTuple.length !== 2) {
      throw new RangeError('astroPosition: coordinate tuple must have length 2');
    }
    rawLon = assertRegionFiniteScalar('astroPosition', 'lon', lonOrTuple[0]);
    rawLat = assertRegionFiniteScalar('astroPosition', 'lat', lonOrTuple[1]);
    if (typeof latOrOpts === 'object' && latOrOpts !== null) {
      resolvedOpts = latOrOpts;
    }
  } else {
    rawLon = assertRegionFiniteScalar('astroPosition', 'lon', lonOrTuple);
    rawLat = assertRegionFiniteScalar('astroPosition', 'lat', latOrOpts);
  }

  const scale = resolvedOpts?.units === 'rad' ? RAD2DEG : 1;
  const lon = normalizeDeg360(rawLon * scale);
  const lat = rawLat * scale;
  if (lat < -90 || lat > 90) {
    throw new RangeError(`astroPosition: latitudinal angle must be in [-90, 90] deg, got ${lat}`);
  }
  const frame: AstroFrame = resolvedOpts?.frame ?? 'ICRS';
  if (!validFrames.includes(frame)) {
    throw new RangeError(`astroPosition: unsupported celestial frame '${String(frame)}'`);
  }
  const dist =
    resolvedOpts?.distance !== undefined
      ? assertRegionFiniteScalar('astroPosition', 'distance', resolvedOpts.distance)
      : undefined;
  const obj: AstroPositionObject =
    dist === undefined
      ? { _type: 'AstroPosition', lon, lat, frame }
      : { _type: 'AstroPosition', lon, lat, frame, distance: dist };
  return Object.freeze(obj);
}

function parseAstroPos(fn: string, input: unknown): AstroPositionObject {
  if (isAstroPositionObject(input)) return input;
  if (Array.isArray(input) && input.length === 2) {
    return astroPosition(input[0] as number, input[1] as number);
  }
  throw new TypeError(`${fn}: expected an AstroPosition or [lon, lat] tuple`);
}

/**
 * Exact spherical angular separation between two celestial positions, matching
 * Mathematica `AstroAngularSeparation[pos1, pos2]`.
 *
 * Automatically transforms between `'ICRS'`/`'equatorial'`, `'galactic'`, and
 * `'ecliptic'` frames when inputs are in different celestial frames. Uses the
 * numerically stable `atan2(|u × v|, u · v)` formula accurate down to micro-arcseconds.
 *
 * @param pos1 - First celestial position ({@link AstroPositionObject} or `[ra, dec]` in degrees)
 * @param pos2 - Second celestial position
 * @param opts - Optional `{ units?: 'deg' | 'rad' }` (default `'deg'`)
 * @returns Angular separation in `[0, 180]` degrees (or `[0, pi]` radians)
 */
export function astroAngularSeparation(
  pos1: AstroPositionObject | readonly [number, number],
  pos2: AstroPositionObject | readonly [number, number],
  opts?: AstroSeparationOptions
): number {
  const a = parseAstroPos('astroAngularSeparation', pos1);
  const b = parseAstroPos('astroAngularSeparation', pos2);

  let sepRad: number;
  if (a.frame === b.frame) {
    // Vincenty spherical formula directly in shared spherical coordinates
    const d1 = a.lat * DEG2RAD;
    const d2 = b.lat * DEG2RAD;
    const dAlpha = (b.lon - a.lon) * DEG2RAD;
    const sd1 = Math.sin(d1);
    const cd1 = Math.cos(d1);
    const sd2 = Math.sin(d2);
    const cd2 = Math.cos(d2);
    const sda = Math.sin(dAlpha);
    const cda = Math.cos(dAlpha);
    const t1 = cd2 * sda;
    const t2 = cd1 * sd2 - sd1 * cd2 * cda;
    sepRad = Math.atan2(Math.sqrt(t1 * t1 + t2 * t2), sd1 * sd2 + cd1 * cd2 * cda);
  } else {
    if (a.frame === 'horizon' || b.frame === 'horizon') {
      throw new RangeError(
        'astroAngularSeparation: cannot mix horizon frame with inertial celestial frames without observer/time'
      );
    }
    const u = astroToIcrsUnitVec(a);
    const v = astroToIcrsUnitVec(b);
    const cx = u[1] * v[2] - u[2] * v[1];
    const cy = u[2] * v[0] - u[0] * v[2];
    const cz = u[0] * v[1] - u[1] * v[0];
    const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    sepRad = Math.atan2(Math.sqrt(cx * cx + cy * cy + cz * cz), dot);
  }
  return opts?.units === 'rad' ? sepRad : sepRad * RAD2DEG;
}

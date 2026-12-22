/**
 * Cryptographic elliptic curve registry and Web Crypto (`crypto.subtle`) key management,
 * authenticated encryption/decryption, and digital signatures.
 *
 * Covers Issue #1662 rows: `$CryptographicEllipticCurveNames`, `PublicKey`, `PrivateKey`,
 * `GenerateAsymmetricKeyPair`, `Encrypt`, `Decrypt`, and `DigitalSignature` (plus
 * `verifyDigitalSignature`).
 *
 * Security & portability guarantees:
 * - Never hand-rolls cryptographic primitives: every operation delegates to standard
 *   Web Crypto (`globalThis.crypto.subtle` and `globalThis.crypto.getRandomValues`).
 * - Zero `node:crypto` static imports (100% browser-safe).
 * - Zero DOM or Node types in exported declarations (pure ES2022 structural types).
 *
 * @packageDocumentation
 */

import { utf8Decode, utf8Encode } from './digits.js';

// =============================================================================
// Internal Pure-ES2022 Web Crypto Structural Interfaces (no DOM lib required)
// =============================================================================

interface SubtleCryptoLike {
  generateKey(
    algorithm: Record<string, unknown>,
    extractable: boolean,
    keyUsages: readonly string[]
  ): Promise<{ publicKey: unknown; privateKey: unknown } | unknown>;
  exportKey(format: 'jwk', key: unknown): Promise<JsonWebKeyData>;
  exportKey(format: 'raw', key: unknown): Promise<ArrayBuffer>;
  importKey(
    format: 'jwk',
    keyData: JsonWebKeyData,
    algorithm: Record<string, unknown>,
    extractable: boolean,
    keyUsages: readonly string[]
  ): Promise<unknown>;
  importKey(
    format: 'raw',
    keyData: Uint8Array,
    algorithm: Record<string, unknown> | string,
    extractable: boolean,
    keyUsages: readonly string[]
  ): Promise<unknown>;
  deriveKey(
    algorithm: Record<string, unknown>,
    baseKey: unknown,
    derivedKeyType: Record<string, unknown>,
    extractable: boolean,
    keyUsages: readonly string[]
  ): Promise<unknown>;
  encrypt(algorithm: Record<string, unknown>, key: unknown, data: Uint8Array): Promise<ArrayBuffer>;
  decrypt(algorithm: Record<string, unknown>, key: unknown, data: Uint8Array): Promise<ArrayBuffer>;
  sign(algorithm: Record<string, unknown>, key: unknown, data: Uint8Array): Promise<ArrayBuffer>;
  verify(
    algorithm: Record<string, unknown>,
    key: unknown,
    signature: Uint8Array,
    data: Uint8Array
  ): Promise<boolean>;
}

interface WebCryptoLike {
  readonly subtle?: SubtleCryptoLike;
  getRandomValues<T extends Uint8Array>(array: T): T;
}

function isWebCrypto(
  value: unknown
): value is WebCryptoLike & { readonly subtle: SubtleCryptoLike } {
  if (typeof value !== 'object' || value === null) return false;
  const subtle: unknown = Reflect.get(value, 'subtle');
  const getRandomValues: unknown = Reflect.get(value, 'getRandomValues');
  return typeof subtle === 'object' && subtle !== null && typeof getRandomValues === 'function';
}

function getWebCrypto(fnName: string): {
  subtle: SubtleCryptoLike;
  getRandomValues: WebCryptoLike['getRandomValues'];
} {
  const raw: unknown = Reflect.get(globalThis, 'crypto');
  if (!isWebCrypto(raw)) {
    throw new Error(
      `${fnName}: Web Crypto API (globalThis.crypto.subtle) is unavailable in this runtime`
    );
  }
  return {
    subtle: raw.subtle,
    getRandomValues: raw.getRandomValues.bind(raw),
  };
}

// =============================================================================
// Public Types & Elliptic Curve Registry (Row 30)
// =============================================================================

/**
 * Standard cryptographic elliptic curve names (NIST, SECG, Edwards, Montgomery, Brainpool).
 *
 * Matches Wolfram Language `$CryptographicEllipticCurveNames`.
 */
export const cryptographicEllipticCurveNames: readonly string[] = Object.freeze([
  'P-256',
  'P-384',
  'P-521',
  'secp256r1',
  'secp384r1',
  'secp521r1',
  'secp256k1',
  'prime256v1',
  'Ed25519',
  'Ed448',
  'X25519',
  'X448',
  'Curve25519',
  'Curve448',
  'brainpoolP256r1',
  'brainpoolP384r1',
  'brainpoolP512r1',
]);

/** Supported asymmetric Web Crypto algorithms. */
export type AsymmetricAlgorithm = 'ECDSA' | 'RSA-OAEP' | 'RSA-PSS' | 'RSASSA-PKCS1-v1_5';

/** Supported hash algorithms for Web Crypto signing and key derivation. */
export type CryptoHashAlgorithm = 'SHA-256' | 'SHA-384' | 'SHA-512';

/** Portable JSON Web Key (RFC 7517) payload using pure ES2022 types. */
export interface JsonWebKeyData {
  /** Key type (e.g. `'EC'`, `'RSA'`). */
  readonly kty: string;
  /** Curve name for EC keys (e.g. `'P-256'`). */
  readonly crv?: string;
  /** EC public x-coordinate (Base64URL). */
  readonly x?: string;
  /** EC public y-coordinate (Base64URL). */
  readonly y?: string;
  /** Private key parameter (Base64URL). */
  readonly d?: string;
  /** RSA modulus (Base64URL). */
  readonly n?: string;
  /** RSA public exponent (Base64URL). */
  readonly e?: string;
  /** RSA first prime factor (Base64URL). */
  readonly p?: string;
  /** RSA second prime factor (Base64URL). */
  readonly q?: string;
  /** RSA first factor CRT exponent (Base64URL). */
  readonly dp?: string;
  /** RSA second factor CRT exponent (Base64URL). */
  readonly dq?: string;
  /** RSA first CRT coefficient (Base64URL). */
  readonly qi?: string;
  /** Optional JWK algorithm identifier. */
  readonly alg?: string;
  /** Optional JWK extractable flag. */
  readonly ext?: boolean;
  /** Optional JWK key operations. */
  readonly key_ops?: readonly string[];
}

/** Portable public key wrapper (Wolfram `PublicKey`). */
export interface PublicKeyObject {
  /** Structural type tag. */
  readonly type: 'PublicKey';
  /** Web Crypto algorithm name. */
  readonly algorithm: AsymmetricAlgorithm;
  /** Portable JSON Web Key material (public fields only). */
  readonly jwk: JsonWebKeyData;
  /** Named elliptic curve for ECDSA keys. */
  readonly curve?: string;
  /** Hash algorithm for RSA keys. */
  readonly hash?: CryptoHashAlgorithm;
}

/** Portable private key wrapper (Wolfram `PrivateKey`). */
export interface PrivateKeyObject {
  /** Structural type tag. */
  readonly type: 'PrivateKey';
  /** Web Crypto algorithm name. */
  readonly algorithm: AsymmetricAlgorithm;
  /** Portable JSON Web Key material (includes private parameter `d`). */
  readonly jwk: JsonWebKeyData;
  /** Named elliptic curve for ECDSA keys. */
  readonly curve?: string;
  /** Hash algorithm for RSA keys. */
  readonly hash?: CryptoHashAlgorithm;
}

/** Asymmetric key pair returned by {@link generateAsymmetricKeyPair}. */
export interface AsymmetricKeyPair {
  /** Public key for encryption or signature verification. */
  readonly publicKey: PublicKeyObject;
  /** Private key for decryption or signing. */
  readonly privateKey: PrivateKeyObject;
}

/** Options for {@link generateAsymmetricKeyPair}. */
export interface GenerateAsymmetricKeyPairOptions {
  /** Algorithm to generate (default `'ECDSA'`). */
  readonly algorithm?: AsymmetricAlgorithm;
  /** Elliptic curve name for ECDSA (default `'P-256'`; aliases `'secp256r1'`/`'prime256v1'`/`'secp384r1'`/`'secp521r1'` accepted). */
  readonly curve?: string;
  /** RSA modulus length in bits (default `2048`; must be `>= 2048`). */
  readonly modulusLength?: number;
  /** Hash algorithm for RSA schemes (default `'SHA-256'`). */
  readonly hash?: CryptoHashAlgorithm;
}

/** Authenticated encrypted payload returned by {@link encrypt} (Wolfram `EncryptedObject`). */
export interface EncryptedObject {
  /** Structural type tag. */
  readonly type: 'EncryptedObject';
  /** Encryption scheme (`'AES-GCM'`, `'PBKDF2-AES-GCM'`, or `'RSA-OAEP-AES-GCM'`). */
  readonly algorithm: 'AES-GCM' | 'PBKDF2-AES-GCM' | 'RSA-OAEP-AES-GCM';
  /** AES-GCM ciphertext including the 128-bit authentication tag. */
  readonly ciphertext: Uint8Array;
  /** 96-bit initialization vector. */
  readonly iv: Uint8Array;
  /** PBKDF2 salt (present for password-based encryption). */
  readonly salt?: Uint8Array;
  /** PBKDF2 iteration count (present for password-based encryption). */
  readonly iterations?: number;
  /** RSA-OAEP-wrapped ephemeral AES-256 key (present for asymmetric encryption). */
  readonly wrappedKey?: Uint8Array;
  /** Original input encoding so {@link decrypt} restores `string` vs `Uint8Array`. */
  readonly dataEncoding: 'utf8' | 'bytes';
}

/** Options for {@link encrypt}. */
export interface EncryptOptions {
  /** PBKDF2 iteration count for password keys (default `100000`). */
  readonly iterations?: number;
}

/** Cryptographic signature envelope returned by {@link digitalSignature}. */
export interface DigitalSignatureObject {
  /** Structural type tag. */
  readonly type: 'DigitalSignature';
  /** Signing algorithm (`'ECDSA'`, `'RSA-PSS'`, or `'RSASSA-PKCS1-v1_5'`). */
  readonly algorithm: 'ECDSA' | 'RSA-PSS' | 'RSASSA-PKCS1-v1_5';
  /** Hash digest used to sign the payload. */
  readonly hash: CryptoHashAlgorithm;
  /** Raw signature bytes. */
  readonly signature: Uint8Array;
}

/** Options for {@link digitalSignature} and {@link verifyDigitalSignature}. */
export interface DigitalSignatureOptions {
  /** Digest hash algorithm (default `'SHA-256'`). */
  readonly hash?: CryptoHashAlgorithm;
  /** Salt length in bytes for `'RSA-PSS'` (default `32`). */
  readonly saltLength?: number;
}

// =============================================================================
// Key Helpers & Constructors: publicKey, privateKey, generateAsymmetricKeyPair
// =============================================================================

const CURVE_NORMALIZATION: Readonly<Record<string, string>> = {
  'P-256': 'P-256',
  secp256r1: 'P-256',
  prime256v1: 'P-256',
  'P-384': 'P-384',
  secp384r1: 'P-384',
  'P-521': 'P-521',
  secp521r1: 'P-521',
};

const VALID_ALGORITHMS: ReadonlySet<string> = new Set([
  'ECDSA',
  'RSA-OAEP',
  'RSA-PSS',
  'RSASSA-PKCS1-v1_5',
]);

function normalizeWebCryptoCurve(curve: string, fnName: string): string {
  const mapped = CURVE_NORMALIZATION[curve];
  if (!mapped) {
    throw new RangeError(
      `${fnName}: curve "${curve}" is not supported by Web Crypto ECDSA (use P-256, P-384, or P-521)`
    );
  }
  return mapped;
}

function isPublicKeyObject(v: unknown): v is PublicKeyObject {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Partial<PublicKeyObject>;
  return (
    r.type === 'PublicKey' &&
    typeof r.algorithm === 'string' &&
    typeof r.jwk === 'object' &&
    r.jwk !== null
  );
}

function isPrivateKeyObject(v: unknown): v is PrivateKeyObject {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Partial<PrivateKeyObject>;
  return (
    r.type === 'PrivateKey' &&
    typeof r.algorithm === 'string' &&
    typeof r.jwk === 'object' &&
    r.jwk !== null
  );
}

function isEncryptedObject(v: unknown): v is EncryptedObject {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Partial<EncryptedObject>;
  return (
    r.type === 'EncryptedObject' && r.ciphertext instanceof Uint8Array && r.iv instanceof Uint8Array
  );
}

function stripPrivateJwkFields(jwk: JsonWebKeyData): JsonWebKeyData {
  return Object.freeze({
    kty: jwk.kty,
    ...(jwk.crv !== undefined ? { crv: jwk.crv } : {}),
    ...(jwk.x !== undefined ? { x: jwk.x } : {}),
    ...(jwk.y !== undefined ? { y: jwk.y } : {}),
    ...(jwk.n !== undefined ? { n: jwk.n } : {}),
    ...(jwk.e !== undefined ? { e: jwk.e } : {}),
    ...(jwk.alg !== undefined ? { alg: jwk.alg } : {}),
    ...(jwk.ext !== undefined ? { ext: jwk.ext } : {}),
    ...(jwk.key_ops !== undefined ? { key_ops: jwk.key_ops } : {}),
  });
}

/**
 * Construct and validate a portable {@link PublicKeyObject} from a specification or
 * extract the public component from a {@link PrivateKeyObject}.
 *
 * Matches Wolfram Language `PublicKey[assoc]`.
 *
 * @param spec - Key specification `{ algorithm, jwk, curve?, hash? }` or a {@link PrivateKeyObject}
 * @returns Frozen {@link PublicKeyObject} with private JWK fields stripped
 * @throws TypeError if `spec` is not a valid key specification object
 * @throws RangeError if the algorithm or JWK material is invalid
 *
 * @example
 * ```ts
 * const pair = await generateAsymmetricKeyPair({ algorithm: 'ECDSA' });
 * const pub = publicKey(pair.privateKey); // derives matching public key
 * ```
 */
export function publicKey(
  spec:
    | PublicKeyObject
    | PrivateKeyObject
    | {
        readonly algorithm: AsymmetricAlgorithm;
        readonly jwk: JsonWebKeyData;
        readonly curve?: string;
        readonly hash?: CryptoHashAlgorithm;
      }
): PublicKeyObject {
  if (typeof spec !== 'object' || spec === null) {
    throw new TypeError('publicKey: spec must be an object');
  }
  if (typeof spec.algorithm !== 'string' || !VALID_ALGORITHMS.has(spec.algorithm)) {
    throw new RangeError(
      'publicKey: algorithm must be "ECDSA", "RSA-OAEP", "RSA-PSS", or "RSASSA-PKCS1-v1_5"'
    );
  }
  if (typeof spec.jwk !== 'object' || spec.jwk === null || typeof spec.jwk.kty !== 'string') {
    throw new TypeError('publicKey: spec.jwk must be a valid JWK object with a kty string');
  }
  const cleanJwk = stripPrivateJwkFields(spec.jwk);
  return Object.freeze({
    type: 'PublicKey' as const,
    algorithm: spec.algorithm,
    jwk: cleanJwk,
    ...(spec.curve !== undefined ? { curve: spec.curve } : {}),
    ...(spec.hash !== undefined ? { hash: spec.hash } : {}),
  });
}

/**
 * Construct and validate a portable {@link PrivateKeyObject} from a key specification.
 *
 * Matches Wolfram Language `PrivateKey[assoc]`. Requires private key material (`jwk.d`).
 *
 * @param spec - Key specification `{ algorithm, jwk, curve?, hash? }` containing `jwk.d`
 * @returns Frozen {@link PrivateKeyObject}
 * @throws TypeError if `spec` is not an object or lacks JWK fields
 * @throws RangeError if the algorithm is invalid or `jwk.d` is missing
 */
export function privateKey(
  spec:
    | PrivateKeyObject
    | {
        readonly algorithm: AsymmetricAlgorithm;
        readonly jwk: JsonWebKeyData;
        readonly curve?: string;
        readonly hash?: CryptoHashAlgorithm;
      }
): PrivateKeyObject {
  if (typeof spec !== 'object' || spec === null) {
    throw new TypeError('privateKey: spec must be an object');
  }
  if (typeof spec.algorithm !== 'string' || !VALID_ALGORITHMS.has(spec.algorithm)) {
    throw new RangeError(
      'privateKey: algorithm must be "ECDSA", "RSA-OAEP", "RSA-PSS", or "RSASSA-PKCS1-v1_5"'
    );
  }
  if (typeof spec.jwk !== 'object' || spec.jwk === null || typeof spec.jwk.kty !== 'string') {
    throw new TypeError('privateKey: spec.jwk must be a valid JWK object with a kty string');
  }
  if (typeof spec.jwk.d !== 'string' || spec.jwk.d.length === 0) {
    throw new RangeError('privateKey: spec.jwk must contain private key parameter "d"');
  }
  return Object.freeze({
    type: 'PrivateKey' as const,
    algorithm: spec.algorithm,
    jwk: Object.freeze({ ...spec.jwk }),
    ...(spec.curve !== undefined ? { curve: spec.curve } : {}),
    ...(spec.hash !== undefined ? { hash: spec.hash } : {}),
  });
}

/**
 * Generate a cryptographic asymmetric key pair using standard Web Crypto (`crypto.subtle`).
 *
 * Matches Wolfram Language `GenerateAsymmetricKeyPair[method]`.
 *
 * @param options - Algorithm configuration (`ECDSA` default on `P-256`; or `RSA-OAEP` / `RSA-PSS` / `RSASSA-PKCS1-v1_5`)
 * @returns Promise resolving to `{ publicKey, privateKey }`
 * @throws TypeError if `options` is provided and is not an object
 * @throws RangeError if algorithm, curve, or modulusLength is invalid
 *
 * @example
 * ```ts
 * const ecdsa = await generateAsymmetricKeyPair({ algorithm: 'ECDSA', curve: 'P-256' });
 * const rsa = await generateAsymmetricKeyPair({ algorithm: 'RSA-OAEP', modulusLength: 2048 });
 * ```
 */
export async function generateAsymmetricKeyPair(
  options?: GenerateAsymmetricKeyPairOptions
): Promise<AsymmetricKeyPair> {
  if (options !== undefined && (typeof options !== 'object' || options === null)) {
    throw new TypeError('generateAsymmetricKeyPair: options must be an object');
  }
  const algorithm: AsymmetricAlgorithm = options?.algorithm ?? 'ECDSA';
  if (!VALID_ALGORITHMS.has(algorithm)) {
    throw new RangeError(`generateAsymmetricKeyPair: unsupported algorithm "${algorithm}"`);
  }

  const { subtle } = getWebCrypto('generateAsymmetricKeyPair');

  if (algorithm === 'ECDSA') {
    const namedCurve = normalizeWebCryptoCurve(
      options?.curve ?? 'P-256',
      'generateAsymmetricKeyPair'
    );
    const pair = (await subtle.generateKey({ name: 'ECDSA', namedCurve }, true, [
      'sign',
      'verify',
    ])) as { publicKey: unknown; privateKey: unknown };
    const pubJwk = await subtle.exportKey('jwk', pair.publicKey);
    const privJwk = await subtle.exportKey('jwk', pair.privateKey);
    return {
      publicKey: publicKey({ algorithm: 'ECDSA', jwk: pubJwk, curve: namedCurve }),
      privateKey: privateKey({ algorithm: 'ECDSA', jwk: privJwk, curve: namedCurve }),
    };
  }

  const modulusLength = options?.modulusLength ?? 2048;
  if (
    typeof modulusLength !== 'number' ||
    !Number.isInteger(modulusLength) ||
    modulusLength < 2048
  ) {
    throw new RangeError('generateAsymmetricKeyPair: RSA modulusLength must be an integer >= 2048');
  }
  const hash: CryptoHashAlgorithm = options?.hash ?? 'SHA-256';
  const usages = algorithm === 'RSA-OAEP' ? ['encrypt', 'decrypt'] : ['sign', 'verify'];
  const pair = (await subtle.generateKey(
    {
      name: algorithm,
      modulusLength,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash,
    },
    true,
    usages
  )) as { publicKey: unknown; privateKey: unknown };
  const pubJwk = await subtle.exportKey('jwk', pair.publicKey);
  const privJwk = await subtle.exportKey('jwk', pair.privateKey);
  return {
    publicKey: publicKey({ algorithm, jwk: pubJwk, hash }),
    privateKey: privateKey({ algorithm, jwk: privJwk, hash }),
  };
}

// =============================================================================
// Encrypt & Decrypt via Web Crypto AES-GCM / PBKDF2 / RSA-OAEP (Rows 50, 46)
// =============================================================================

async function deriveAesKeyFromPassword(
  subtle: SubtleCryptoLike,
  password: string,
  salt: Uint8Array,
  iterations: number,
  usage: 'encrypt' | 'decrypt'
): Promise<unknown> {
  const baseKey = await subtle.importKey('raw', utf8Encode(password), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage]
  );
}

/**
 * Encrypt a string or byte sequence using Web Crypto (`AES-GCM`, `PBKDF2-AES-GCM`,
 * or hybrid `RSA-OAEP` + `AES-GCM`).
 *
 * Matches Wolfram Language `Encrypt[key, expr]`:
 * - `key: string` — password-based encryption via PBKDF2-HMAC-SHA256 + AES-256-GCM.
 * - `key: Uint8Array` — direct AES-GCM with a 16-, 24-, or 32-byte symmetric key.
 * - `key: PublicKeyObject` (`RSA-OAEP`) — hybrid RSA-OAEP + ephemeral AES-256-GCM.
 *
 * @param key - Password string, raw 16/24/32-byte `Uint8Array`, or RSA-OAEP {@link PublicKeyObject}
 * @param data - Plaintext `string` or `Uint8Array`
 * @param options - Optional PBKDF2 iteration count (default `100000`)
 * @returns Promise resolving to an authenticated {@link EncryptedObject}
 * @throws TypeError if `key` or `data` has an invalid type
 * @throws RangeError if raw key length is not 16/24/32 bytes or key algorithm does not support encryption
 *
 * @example
 * ```ts
 * const enc = await encrypt('secret-passphrase', 'hello MathTS');
 * const plain = await decrypt('secret-passphrase', enc); // 'hello MathTS'
 * ```
 */
export async function encrypt(
  key: string | Uint8Array | PublicKeyObject,
  data: string | Uint8Array,
  options?: EncryptOptions
): Promise<EncryptedObject> {
  let plainBytes: Uint8Array;
  let dataEncoding: 'utf8' | 'bytes';
  if (typeof data === 'string') {
    plainBytes = utf8Encode(data);
    dataEncoding = 'utf8';
  } else if (data instanceof Uint8Array) {
    plainBytes = data;
    dataEncoding = 'bytes';
  } else {
    throw new TypeError('encrypt: data must be a string or Uint8Array');
  }

  const { subtle, getRandomValues } = getWebCrypto('encrypt');
  const iv = getRandomValues(new Uint8Array(12));

  if (typeof key === 'string') {
    const iterations = options?.iterations ?? 100_000;
    if (typeof iterations !== 'number' || !Number.isInteger(iterations) || iterations < 1) {
      throw new RangeError('encrypt: iterations must be a positive integer');
    }
    const salt = getRandomValues(new Uint8Array(16));
    const aesKey = await deriveAesKeyFromPassword(subtle, key, salt, iterations, 'encrypt');
    const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plainBytes));
    return {
      type: 'EncryptedObject',
      algorithm: 'PBKDF2-AES-GCM',
      ciphertext: ct,
      iv,
      salt,
      iterations,
      dataEncoding,
    };
  }

  if (key instanceof Uint8Array) {
    if (key.byteLength !== 16 && key.byteLength !== 24 && key.byteLength !== 32) {
      throw new RangeError('encrypt: raw AES-GCM key must be 16, 24, or 32 bytes');
    }
    const aesKey = await subtle.importKey('raw', key, { name: 'AES-GCM' }, false, ['encrypt']);
    const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plainBytes));
    return {
      type: 'EncryptedObject',
      algorithm: 'AES-GCM',
      ciphertext: ct,
      iv,
      dataEncoding,
    };
  }

  if (isPublicKeyObject(key)) {
    if (key.algorithm !== 'RSA-OAEP') {
      throw new RangeError(
        `encrypt: asymmetric encryption requires an "RSA-OAEP" PublicKey (got "${key.algorithm}")`
      );
    }
    const hash = key.hash ?? 'SHA-256';
    const rsaPub = await subtle.importKey(
      'jwk',
      { ...key.jwk, key_ops: ['encrypt'] },
      { name: 'RSA-OAEP', hash },
      false,
      ['encrypt']
    );
    const ephKeyRaw = getRandomValues(new Uint8Array(32));
    const wrappedKey = new Uint8Array(
      await subtle.encrypt({ name: 'RSA-OAEP' }, rsaPub, ephKeyRaw)
    );
    const aesKey = await subtle.importKey('raw', ephKeyRaw, { name: 'AES-GCM' }, false, [
      'encrypt',
    ]);
    const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plainBytes));
    return {
      type: 'EncryptedObject',
      algorithm: 'RSA-OAEP-AES-GCM',
      ciphertext: ct,
      iv,
      wrappedKey,
      dataEncoding,
    };
  }

  throw new TypeError(
    'encrypt: key must be a password string, Uint8Array, or RSA-OAEP PublicKeyObject'
  );
}

/**
 * Decrypt an {@link EncryptedObject} produced by {@link encrypt} using Web Crypto (`crypto.subtle`).
 *
 * Matches Wolfram Language `Decrypt[key, encryptedObj]`. Verifies the AES-GCM authentication
 * tag and restores the original `string` or `Uint8Array`.
 *
 * @param key - Password string, raw AES-GCM `Uint8Array`, or matching RSA-OAEP {@link PrivateKeyObject}
 * @param encrypted - {@link EncryptedObject} returned by {@link encrypt}
 * @returns Promise resolving to the decrypted `string` (if UTF-8 encoded) or `Uint8Array`
 * @throws TypeError if `key` or `encrypted` has an invalid type
 * @throws RangeError if key kind does not match `encrypted.algorithm`
 */
export async function decrypt(
  key: string | Uint8Array | PrivateKeyObject,
  encrypted: EncryptedObject
): Promise<string | Uint8Array> {
  if (!isEncryptedObject(encrypted)) {
    throw new TypeError('decrypt: encrypted must be an EncryptedObject');
  }
  const { subtle } = getWebCrypto('decrypt');
  let plainBuf: ArrayBuffer;

  if (encrypted.algorithm === 'PBKDF2-AES-GCM') {
    if (typeof key !== 'string') {
      throw new TypeError('decrypt: PBKDF2-AES-GCM encrypted object requires a string password');
    }
    if (!encrypted.salt || !encrypted.iterations) {
      throw new RangeError('decrypt: missing PBKDF2 salt or iterations');
    }
    const aesKey = await deriveAesKeyFromPassword(
      subtle,
      key,
      encrypted.salt,
      encrypted.iterations,
      'decrypt'
    );
    plainBuf = await subtle.decrypt(
      { name: 'AES-GCM', iv: encrypted.iv },
      aesKey,
      encrypted.ciphertext
    );
  } else if (encrypted.algorithm === 'AES-GCM') {
    if (!(key instanceof Uint8Array)) {
      throw new TypeError('decrypt: AES-GCM encrypted object requires a Uint8Array key');
    }
    if (key.byteLength !== 16 && key.byteLength !== 24 && key.byteLength !== 32) {
      throw new RangeError('decrypt: raw AES-GCM key must be 16, 24, or 32 bytes');
    }
    const aesKey = await subtle.importKey('raw', key, { name: 'AES-GCM' }, false, ['decrypt']);
    plainBuf = await subtle.decrypt(
      { name: 'AES-GCM', iv: encrypted.iv },
      aesKey,
      encrypted.ciphertext
    );
  } else if (encrypted.algorithm === 'RSA-OAEP-AES-GCM') {
    if (!isPrivateKeyObject(key)) {
      throw new TypeError('decrypt: RSA-OAEP-AES-GCM encrypted object requires a PrivateKeyObject');
    }
    if (key.algorithm !== 'RSA-OAEP') {
      throw new RangeError(`decrypt: requires an "RSA-OAEP" PrivateKey (got "${key.algorithm}")`);
    }
    if (!encrypted.wrappedKey) {
      throw new RangeError('decrypt: missing wrappedKey in RSA-OAEP-AES-GCM object');
    }
    const hash = key.hash ?? 'SHA-256';
    const rsaPriv = await subtle.importKey(
      'jwk',
      { ...key.jwk, key_ops: ['decrypt'] },
      { name: 'RSA-OAEP', hash },
      false,
      ['decrypt']
    );
    const ephKeyRaw = new Uint8Array(
      await subtle.decrypt({ name: 'RSA-OAEP' }, rsaPriv, encrypted.wrappedKey)
    );
    const aesKey = await subtle.importKey('raw', ephKeyRaw, { name: 'AES-GCM' }, false, [
      'decrypt',
    ]);
    plainBuf = await subtle.decrypt(
      { name: 'AES-GCM', iv: encrypted.iv },
      aesKey,
      encrypted.ciphertext
    );
  } else {
    throw new RangeError(`decrypt: unsupported algorithm "${String(encrypted.algorithm)}"`);
  }

  const plainBytes = new Uint8Array(plainBuf);
  return encrypted.dataEncoding === 'utf8' ? utf8Decode(plainBytes) : plainBytes;
}

// =============================================================================
// DigitalSignature & verifyDigitalSignature (Row 47)
// =============================================================================

/**
 * Create a cryptographic digital signature over `data` using a signing {@link PrivateKeyObject}
 * via Web Crypto (`crypto.subtle.sign`).
 *
 * Matches Wolfram Language `DigitalSignature[privateKey, expr]`. Supports `'ECDSA'`,
 * `'RSA-PSS'`, and `'RSASSA-PKCS1-v1_5'`.
 *
 * @param privKey - Signing {@link PrivateKeyObject}
 * @param data - Message `string` or `Uint8Array` to sign
 * @param options - Optional hash algorithm (default `'SHA-256'`) and RSA-PSS salt length
 * @returns Promise resolving to a {@link DigitalSignatureObject}
 * @throws TypeError if `privKey` or `data` has an invalid type
 * @throws RangeError if `privKey.algorithm` does not support signing (e.g. `'RSA-OAEP'`)
 *
 * @example
 * ```ts
 * const { publicKey: pub, privateKey: priv } = await generateAsymmetricKeyPair();
 * const sig = await digitalSignature(priv, 'important message');
 * const ok = await verifyDigitalSignature(pub, 'important message', sig); // true
 * ```
 */
export async function digitalSignature(
  privKey: PrivateKeyObject,
  data: string | Uint8Array,
  options?: DigitalSignatureOptions
): Promise<DigitalSignatureObject> {
  if (!isPrivateKeyObject(privKey)) {
    throw new TypeError('digitalSignature: privKey must be a PrivateKeyObject');
  }
  let payload: Uint8Array;
  if (typeof data === 'string') {
    payload = utf8Encode(data);
  } else if (data instanceof Uint8Array) {
    payload = data;
  } else {
    throw new TypeError('digitalSignature: data must be a string or Uint8Array');
  }

  const alg = privKey.algorithm;
  if (alg === 'RSA-OAEP') {
    throw new RangeError(
      'digitalSignature: RSA-OAEP keys cannot sign; use ECDSA, RSA-PSS, or RSASSA-PKCS1-v1_5'
    );
  }
  const hash: CryptoHashAlgorithm = options?.hash ?? privKey.hash ?? 'SHA-256';
  const { subtle } = getWebCrypto('digitalSignature');

  if (alg === 'ECDSA') {
    const namedCurve = normalizeWebCryptoCurve(
      privKey.curve ?? privKey.jwk.crv ?? 'P-256',
      'digitalSignature'
    );
    const key = await subtle.importKey(
      'jwk',
      { ...privKey.jwk, key_ops: ['sign'] },
      { name: 'ECDSA', namedCurve },
      false,
      ['sign']
    );
    const sig = new Uint8Array(await subtle.sign({ name: 'ECDSA', hash }, key, payload));
    return { type: 'DigitalSignature', algorithm: 'ECDSA', hash, signature: sig };
  }

  const key = await subtle.importKey(
    'jwk',
    { ...privKey.jwk, key_ops: ['sign'] },
    { name: alg, hash },
    false,
    ['sign']
  );
  const signParams: Record<string, unknown> =
    alg === 'RSA-PSS' ? { name: 'RSA-PSS', saltLength: options?.saltLength ?? 32 } : { name: alg };
  const sig = new Uint8Array(await subtle.sign(signParams, key, payload));
  return { type: 'DigitalSignature', algorithm: alg, hash, signature: sig };
}

/**
 * Verify a {@link DigitalSignatureObject} against `data` using the corresponding
 * {@link PublicKeyObject} via Web Crypto (`crypto.subtle.verify`).
 *
 * @param pubKey - Verification {@link PublicKeyObject}
 * @param data - Original message `string` or `Uint8Array`
 * @param sig - {@link DigitalSignatureObject} returned by {@link digitalSignature}
 * @param options - Optional RSA-PSS salt length (default `32`)
 * @returns Promise resolving to `true` if the signature is valid, `false` otherwise
 * @throws TypeError if arguments have invalid types
 * @throws RangeError if key algorithm does not match `sig.algorithm`
 */
export async function verifyDigitalSignature(
  pubKey: PublicKeyObject,
  data: string | Uint8Array,
  sig: DigitalSignatureObject,
  options?: DigitalSignatureOptions
): Promise<boolean> {
  if (!isPublicKeyObject(pubKey)) {
    throw new TypeError('verifyDigitalSignature: pubKey must be a PublicKeyObject');
  }
  let payload: Uint8Array;
  if (typeof data === 'string') {
    payload = utf8Encode(data);
  } else if (data instanceof Uint8Array) {
    payload = data;
  } else {
    throw new TypeError('verifyDigitalSignature: data must be a string or Uint8Array');
  }
  if (
    typeof sig !== 'object' ||
    sig === null ||
    sig.type !== 'DigitalSignature' ||
    !(sig.signature instanceof Uint8Array)
  ) {
    throw new TypeError('verifyDigitalSignature: sig must be a DigitalSignatureObject');
  }
  if (pubKey.algorithm !== sig.algorithm) {
    throw new RangeError(
      `verifyDigitalSignature: key algorithm "${pubKey.algorithm}" does not match signature algorithm "${sig.algorithm}"`
    );
  }

  const { subtle } = getWebCrypto('verifyDigitalSignature');
  const hash = sig.hash;

  if (sig.algorithm === 'ECDSA') {
    const namedCurve = normalizeWebCryptoCurve(
      pubKey.curve ?? pubKey.jwk.crv ?? 'P-256',
      'verifyDigitalSignature'
    );
    const key = await subtle.importKey(
      'jwk',
      { ...pubKey.jwk, key_ops: ['verify'] },
      { name: 'ECDSA', namedCurve },
      false,
      ['verify']
    );
    return subtle.verify({ name: 'ECDSA', hash }, key, sig.signature, payload);
  }

  const key = await subtle.importKey(
    'jwk',
    { ...pubKey.jwk, key_ops: ['verify'] },
    { name: sig.algorithm, hash },
    false,
    ['verify']
  );
  const verifyParams: Record<string, unknown> =
    sig.algorithm === 'RSA-PSS'
      ? { name: 'RSA-PSS', saltLength: options?.saltLength ?? 32 }
      : { name: sig.algorithm };
  return subtle.verify(verifyParams, key, sig.signature, payload);
}

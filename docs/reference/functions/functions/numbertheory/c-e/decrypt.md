# decrypt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/crypto.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/crypto.ts)

**Surfaces:** functions export

**Usage**

```ts
function decrypt(
  key: string | Uint8Array | PrivateKeyObject,
  encrypted: EncryptedObject
): Promise<string | Uint8Array>;
```

**See Also:** [`digitalSignature`](digitalSignature.md) · [`encrypt`](encrypt.md) · [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) · [`privateKey`](../p-q/privateKey.md) · [`publicKey`](../p-q/publicKey.md) · [`verifyDigitalSignature`](../v-z/verifyDigitalSignature.md)
<!-- END GENERATED -->

Decrypt an EncryptedObject and verify its authentication tag.

## Details

- `decrypt(key, encrypted)` returns a Promise for the original string or `Uint8Array` and verifies the AES-GCM authentication tag.
- The key must match the encryption mode: a password string for `PBKDF2-AES-GCM`, a `Uint8Array` for `AES-GCM`, or the RSA private key for `RSA-OAEP-AES-GCM`.
- A wrong password, a wrong key type, or modified ciphertext rejects the Promise; a key/algorithm mismatch throws `RangeError`.

## Examples

### Basic Examples

```ts
const enc = await encrypt('correct-horse-battery-staple', 'secret');
await decrypt('correct-horse-battery-staple', enc); // => 'secret'
await decrypt('wrong-password', enc).catch(() => 'rejected'); // => 'rejected'
```

## See Also

[`encrypt`](encrypt.md) for producing the encrypted object and [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) for the RSA key pair.

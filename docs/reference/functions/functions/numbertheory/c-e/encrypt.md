# encrypt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/crypto.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/crypto.ts)

**Surfaces:** functions export

**Usage**

```ts
function encrypt(
  key: string | Uint8Array | PublicKeyObject,
  data: string | Uint8Array,
  options?: EncryptOptions
): Promise<EncryptedObject>;
```

**See Also:** [`decrypt`](decrypt.md) · [`digitalSignature`](digitalSignature.md) · [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) · [`privateKey`](../p-q/privateKey.md) · [`publicKey`](../p-q/publicKey.md) · [`verifyDigitalSignature`](../v-z/verifyDigitalSignature.md)
<!-- END GENERATED -->

Encrypt a string or byte sequence with authenticated Web Crypto encryption.

## Details

- `encrypt(key, data)` returns a Promise for an `EncryptedObject` with an authentication tag; a string key selects PBKDF2-HMAC-SHA256 plus AES-256-GCM.
- A 16-, 24-, or 32-byte `Uint8Array` key selects direct AES-GCM; an RSA-OAEP `PublicKeyObject` selects hybrid RSA-OAEP plus ephemeral AES-256-GCM.
- The `iterations` option sets the PBKDF2 count and defaults to 100,000; a random IV is generated for every call.
- String plaintext is stored as UTF-8 and `Uint8Array` plaintext as bytes; invalid key lengths throw `RangeError`.

## Examples

### Basic Examples

```text
const enc = await encrypt('secret-passphrase', 'hello MathTS');
const plain = await decrypt('secret-passphrase', enc); // 'hello MathTS'
```

## See Also

[`decrypt`](decrypt.md) for the inverse, [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) for an RSA public key, and [`digitalSignature`](digitalSignature.md) for authenticity without encryption.

# verifyDigitalSignature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/crypto.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/crypto.ts)

**Surfaces:** functions export

**Usage**

```ts
function verifyDigitalSignature(
  pubKey: PublicKeyObject,
  data: string | Uint8Array,
  sig: DigitalSignatureObject,
  options?: DigitalSignatureOptions
): Promise<boolean>;
```

**See Also:** [`decrypt`](../c-e/decrypt.md) · [`digitalSignature`](../c-e/digitalSignature.md) · [`encrypt`](../c-e/encrypt.md) · [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) · [`privateKey`](../p-q/privateKey.md) · [`publicKey`](../p-q/publicKey.md)
<!-- END GENERATED -->

Verify a digital signature against the original data and a public key.

## Details

- `verifyDigitalSignature(pubKey, data, sig)` returns a Promise for true when the signature is valid and false for modified data.
- The public key algorithm must match the signature algorithm, otherwise a `RangeError` is thrown.
- The signature must be a `DigitalSignatureObject` from `digitalSignature`; the optional RSA-PSS salt length defaults to 32.

## Examples

### Basic Examples

```ts
const { publicKey, privateKey } = await generateAsymmetricKeyPair();
const sig = await digitalSignature(privateKey, 'payload');
await verifyDigitalSignature(publicKey, 'payload', sig); // => true
await verifyDigitalSignature(publicKey, 'tampered', sig); // => false
```

## See Also

[`digitalSignature`](../c-e/digitalSignature.md) for creating the signature and [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) for keys.

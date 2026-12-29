# capabilitiesInfo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/introspect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/introspect.ts)

**Surfaces:** package root

**Usage**

```ts
capabilitiesInfo(): { name: string; version: string; schemaVersion: typeof SCHEMA_VERSION; formats: { supported: string[]; default: "mdz" | "mtsw"; requiresTrust: string[]; }; cellTypes: { supported: string[]; deferred: string[]; }; cellSchemas: Record<string, string>; commands: string[]; features: Record<string, boolean>; }
```

<!-- END GENERATED -->

Find out which workbook formats the installed engine supports, which one it
uses for new documents and when a calculation needs explicit consent.

## Details

- `capabilitiesInfo()` takes no arguments. It returns the same information as
  `mtsw capabilities --json` in the CLI response's `data` field and the
  `capabilities` method of a running session.
- `formats.default` applies to a new version 1 workbook with no format or
  extension specified. It is `'mdz'` unless `MATHTS_WORKBOOK_DEFAULT_FORMAT`
  selects `'mtsw'` for YAML. The function reads this setting on every call.
  Any value other than `mdz` or `mtsw` raises an error.
- An explicit `.mdz` or `.mtsw` suffix determines the format. Existing files
  keep their format on save. Version 2 workbooks require YAML.
- `version` identifies the engine release. `schemaVersion` identifies the
  JSON response schema. Use `cellTypes` and `cellSchemas` for the version 1
  cell vocabulary, and `commands` and `features` to check for specific operations.

## Examples

### Basic Examples

Check that the default is available and that the engine can write an MDZ archive.

```ts
const { capabilitiesInfo } = await import('@danielsimonjr/mathts-workbook');
const info = capabilitiesInfo();
info.formats.supported; // => ['mtsw', 'mdz']
info.formats.supported.includes(info.formats.default); // => true
info.features.mdzWrite; // => true
```

### Applications

Choose a suggested filename for a new version 2 workbook, even when the
default for version 1 is MDZ.

```ts
const { isV2Version } = await import('@danielsimonjr/mathts-workbook');
const version = '2.0';
const format = isV2Version(version) ? 'mtsw' : capabilitiesInfo().formats.default;
'study.' + format; // => 'study.mtsw'
```

### Possible Issues

An editor can open an MDZ archive for inspection without running its cells.
Ask the user to review the source before each run that requires consent.

```ts
const { requiresTrust } = capabilitiesInfo().formats;
requiresTrust.includes('mdz'); // => true
requiresTrust.includes('mtsw'); // => false
```

## See Also

[`isV2Version`](isV2Version.md) checks the document version.
[`createDocument`](../../execution/c-s/createDocument.md) creates a workbook and
returns its actual path. [`saveDocument`](../../execution/c-s/saveDocument.md)
saves edits or writes a separate copy.

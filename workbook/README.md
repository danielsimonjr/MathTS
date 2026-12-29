# @danielsimonjr/mathts-workbook

Headless runtime for MathTS scientific notebooks in YAML (`.mtsw`) or the MDZ workbook profile (`.mdz`). Load a workbook, run its cells in dependency order, and verify results — all from the terminal or programmatically.

> **Scope:** This is the headless v1 — a CLI and runtime. Code cells evaluate **MathTS expressions** (via the sandboxed expression engine), not arbitrary TypeScript. A desktop GUI is a separate, later project that builds on this runtime.

## Installation

```bash
npm install @danielsimonjr/mathts-workbook
```

## CLI

```bash
# Run a workbook: executes cells in dependency order and prints per-cell results.
# Exits non-zero if any cell errors or any test assertion fails.
mtsw run example.mtsw
mtsw run example.mtsw -v        # also print the execution event stream
mtsw run example.mtsw --json    # machine-readable envelope on stdout
mtsw run example.mtsw -c gauss  # run one cell + its transitive deps (stateless)
mtsw run example.mtsw --timeout 5000   # run in a worker; killed (exit 1) if it exceeds 5s
mtsw run example.mtsw --expect-hash <sha256>  # refuse unless file SHA-256 matches

# Describe the structured document model (cells, outputs, dependency graph).
mtsw describe example.mtsw --json

# Validate structure: ids, dependency references, and cycles.
mtsw validate example.mtsw [--json]

# Print the dependency graph (human only; use `describe --json` for structured data).
mtsw graph example.mtsw                 # text adjacency
mtsw graph example.mtsw -f mermaid      # Mermaid `graph TD`
mtsw graph example.mtsw -f dot          # Graphviz `digraph deps { ... }`

# Engine introspection (for tooling / GUIs).
mtsw capabilities --json                # version, supported cell types, feature flags
mtsw templates --json                   # available `new` templates

# Scaffold a new workbook (<name>.mdz) from a template.
mtsw new my-notebook                    # basic template; refuses to overwrite
mtsw new my-notebook -t basic --force   # overwrite an existing file

# Strip cell outputs (for git): prints to stdout, or -w to rewrite in place.
# Like graph, strip rejects --json with an error envelope and leaves the file unchanged.
mtsw strip example.mtsw
mtsw strip example.mtsw -w

# Run and persist outputs back into the file (opt-in; never writes without --write).
mtsw run example.mtsw --write

# Edit cells (atomic, in-place; --json returns the updated doc, --dry-run previews).
mtsw cell add example.mtsw --type code --id gauss --content "n*(n+1)/2" --depends-on n
mtsw cell add example.mtsw --type code --id big --content-file body.txt   # or - for stdin
mtsw cell edit example.mtsw gauss --content "n*(n-1)/2"
mtsw cell move example.mtsw gauss --before n          # --before/--after <id> | --at <index>
mtsw cell rename example.mtsw n count                 # rewrites dependents' depends_on
mtsw cell rm example.mtsw n                           # refuses if cells depend on it
mtsw cell rm example.mtsw n --force                   # removes + detaches dependents

# Introspection + metadata.
mtsw functions --json                  # functions/constants cells can call (autocomplete)
mtsw meta get example.mtsw             # show workbook metadata
mtsw meta set example.mtsw --title "My Notebook" --author Ada --tags physics,demo

# Scaffold a workbook (templates: basic | empty | chart; -o writes to any path).
mtsw new notebook                        # notebook.mdz in the CWD (basic template)
mtsw new draft --empty -o docs/draft.mtsw    # blank workbook at an explicit path
mtsw new demo -t chart                       # a line-chart example workbook

# Build a whole .mtsw from a JSON/YAML document (the inverse of `describe --json`).
echo '{"cells":[{"id":"a","type":"code","content":"6 * 7"}]}' | mtsw import -o out.mtsw
mtsw import doc.json --json               # validates (ids/deps/cycles); stdout if no -o

# Render to a self-contained HTML document (runs first, then renders).
mtsw export example.mtsw -o example.html     # one offline file; stdout if no -o
mtsw export example.mtsw --no-run            # render cached outputs without executing
mtsw export example.mtsw --format tex --fragment -o body.tex  # TeX body only (no preamble)
mtsw export example.mtsw --json              # envelope: { data: { path, bytes } }

# Other export formats: --format tex|pdf|json|ipynb (html is the default).
mtsw export example.mtsw --format ipynb -o example.ipynb   # Jupyter notebook (nbformat v4)

# Persistent session for a GUI/tooling: JSON-RPC 2.0 over stdio (NDJSON).
mtsw serve
# then JSON-RPC method "open" with params.path — the CLI ignores a file operand
#   -> {"jsonrpc":"2.0","id":1,"method":"open","params":{"path":"example.mtsw"}}
#   <- {"jsonrpc":"2.0","id":1,"result":{...describe doc...}}
#   -> {"jsonrpc":"2.0","id":2,"method":"run"}              # streams cell/event notifications
#   methods: open/describe/validate/graph/run/cell.*/meta.*/save/capabilities/functions/shutdown
```

**`export --format tex` (programmatic).** The same `RenderDoc` the CLI builds for TeX
export is available as `toTeX` from the package entry (with `RenderDoc`, `RenderCell`,
and `ToTexOptions`). A fragment omits the LaTeX preamble — the same shape as
`mtsw export … --format tex --fragment`:

```typescript node
import { toTeX } from '@danielsimonjr/mathts-workbook';

const body = toTeX(
  { title: 'Notes', cells: [{ type: 'markdown', content: 'Energy $E=mc^2$' }] },
  { fragment: true }
);
// → markdown cell text only; no \\documentclass
```

Use `buildDependencyGraph` + `toDOT` when you need Graphviz DOT instead of Mermaid
(`mtsw graph -f dot`).

**`export` (self-contained HTML).** `mtsw export <file> --format html` renders a
notebook to a single offline `.html` with **no external requests**: markdown prose,
**equations typeset as MathML** (rendered natively by modern browsers — Chromium ≥109,
Firefox, Safari), code cells with their embedded outputs, ✓/✗ test badges, and (as of
the chart slice) inline SVG plots. Per-node `.toMathML()` / `.toTex()` / `.toHTML()`
and `mathMLDocument` come from `@danielsimonjr/mathts-expression`; the workbook
runtime assembles full HTML with `toHTML` / `toCSS` / `markdownToHtml` / `renderChart`
(workbook modules used by the CLI — not on the workbook package entry except
`mathMLToSVG`). Equation cells contain MathTS expression syntax (e.g.
`c = 1 / sqrt(eps0 * mu0)`), not raw LaTeX; they are display-only and rendered via
`toMathML`. For rendered YAML workbooks, `export` runs the workbook first (use `--no-run` for cached
outputs); a whole-run failure such as a dependency cycle fails loudly rather than
emitting a misleading document.

**`export --format ipynb` (Jupyter notebook).** Renders the same run report to a
**nbformat 4.5** JSON document. Each cell has a unique ID. Valid source IDs are
retained and missing or duplicate IDs receive deterministic replacements.
Markdown cells remain Markdown. Every other cell type (`code`, `equation`, `test`, `data`,
`visualization`) maps to a notebook code cell, with a computed result becoming an
`execute_result` output (`data['text/plain']`), an error becoming an `error` output,
and a chart becoming a `display_data` output (inline SVG). Shares the same
run-then-render pipeline as `--format html`/`tex` (including `--no-run`, `--json`,
`-o`).

**`run --timeout <ms>` (kill-able worker-thread run).** By default, cell execution runs
in-process with no time budget — a runaway cell (e.g. an unbounded computation) hangs
the process. `--timeout` runs the whole workbook in a `worker_threads` Worker and
forcibly terminates it if it exceeds the budget, exiting 1 with a clear
`workbook execution exceeded <ms>ms and was terminated` message; termination kills the
worker outright, so it interrupts even a synchronous, CPU-bound runaway. It always runs
the entire workbook to completion-or-termination, so it's incompatible with `-c`/`-v`.
The same primitive is available programmatically as `runWorkbookWithTimeout(source, {
timeoutMs })` (throws `WorkbookTimeoutError` on timeout); cell outputs come back
pre-formatted to strings (via `formatResult`). The CLI also retains plain values for write-back, including numbers, arrays and booleans. Math engine instances such as units are saved as display text.

**`serve` (persistent session).** One long-lived process holds the workbook in memory with a per-cell result cache and a **stale set**: a `cell.*` edit marks that cell and its transitive dependents stale, and a `run` re-executes **only** the stale cells (reusing cached outputs for the rest) — the incremental latency win a GUI needs. Requests are processed strictly in order; `run` streams `cell/event` notifications (flushed before that run's response in v1, not mid-run). Edits stay in memory until `save`. Each process holds one document. Saving checks the original file hash and rejects a stale write.

**Editing notes.** Cell edits are validity-preserving: an op that would create a duplicate/invalid id, a missing dependency, or a **dependency cycle** is rejected and the file is left byte-for-byte unchanged. Editing a cell clears its stale persisted output and those of downstream cells; `--at N` is the cell's final 0-based index; `--force` detaches dependents (clearing their outputs) but does not rewrite cell _content_, so a dependent that still references the removed id by name will error at run. The session applies edits in request order. Use `save` to persist them.

Diagnostics and errors are written to stderr; results (including `--json`) go to stdout, so the exit code can be used in scripts independently of the output.

**Machine contract (`--json`).** Every `--json` command emits one envelope on stdout:
`{ schemaVersion: {major,minor}, command, ok, data, problems }`. The envelope is
emitted even on failure (and is cycle/BigInt-safe, so it never crashes on
pathological data); the exit code mirrors `ok` for shells, but tooling/GUIs
should read `ok` and treat a missing/unparseable envelope as the only transport
error. Compatibility rule: ignore unknown fields when `major` matches; refuse on
a `major` mismatch. `run --cell <id>` is stateless (it recomputes the target's
transitive deps each call; `run --cell --write` persists only the executed
cells). Stateful editing and incremental re-execution live in `mtsw serve` (see
above); one-shot commands use this envelope only.

**Saving and recovery.** File writes stage complete bytes next to the destination.
Creating a file or using Save As needs a fresh path on a filesystem that supports hard links.
In-place saves compare the original file hash before replacing the file. If another writer
changed it, reopen it or save a copy under a different name. A concurrent save holds
a sibling `.mtsw.lock` file. If a crash leaves one behind, save to another path and verify
that no writer is active before removing the abandoned lock.

Unchanged files keep their original bytes. The YAML serializer can normalize key order
and discard comments on an edited `.mtsw`. MDZ edits update the stored YAML tree, preserve
the document ID and creation time, and regenerate the preview and both digests. An
ambiguous or lossy edit fails before replacement. Extract the source for a manual edit
if this happens. Changes to cells invalidate stale dependent outputs.

## Native MDZ workbooks

`mtsw new study` creates `study.mdz`. For a text file, use `mtsw new study.mtsw`
or `mtsw new study --format mtsw`. A conflicting suffix and flag fail before writing.
Editing an existing file keeps its format. The [desktop workbench](https://github.com/danielsimonjr/MathTS/tree/main/workbench)
also has **Save as MDZ** and **Save as YAML** commands.

```sh
mtsw new study
mtsw validate study.mdz
mtsw describe study.mdz --preview
mtsw describe study.mdz --json
mtsw graph study.mdz -f dot
mtsw cell edit study.mdz example --content "3 + 4"
mtsw meta set study.mdz --title "Counting"
mtsw export study.mdz -o study.html
```

These steps run no cells. An archive must pass ZIP, profile, source, graph, chart
and preview checks before reading or writing. Treat cached results as unverified.
Review the entire source using `mtsw extract` before approving code. Only run
workbooks you trust. A SHA-256 digest checks the file you reviewed, without
establishing the author's identity. The profile keeps viewer kernels disabled.

```sh
# After reviewing this local example, run it in a time-limited worker.
mtsw cell edit study.mdz checkExample --content "example == 7"
mtsw run study.mdz --trust --timeout 30000 --write
mtsw export study.mdz --run --trust -o fresh.html
mtsw strip study.mdz --write
```

Each MDZ run requires explicit consent. This includes `prove --trust` and
`export --run --trust` for fresh results. For a reviewed file, pass the
`sha256` from `describe --json` to `run --expect-hash`. This covers the complete
file, including its envelope. `sourceSha256` covers only the YAML. The additive
CLI envelope version is 1.1. Check `formats`, `features.mdzRead` and
`features.mdzWrite` in `mtsw capabilities --json`.

In a Node client, `readDocument(path)` returns the original bytes, UTF-8
`content`, source bytes, format, file and source hashes, and the verified
`documentId` and Markdown `preview` for MDZ. Use `parseWorkbook(file.content)`
to obtain the model. Pass the snapshot to `saveDocument(path, edited, file)`.
The `Session` API supports `session.open(path)`, `session.run(undefined, { trust: true })`
and `session.save(undefined, { includeOutputs: true })`. The equivalent RPC calls
use `params.trust` on `run` and `params.includeOutputs` on `save`. The session
does not infer consent from stored results or a previous run. Saving to a different
path preserves the original. Set `params.path` to a fresh destination.

```ts node
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createDocument,
  editCell,
  parseWorkbook,
  readDocument,
  saveDocument,
} from '@danielsimonjr/mathts-workbook';

const dir = mkdtempSync(join(tmpdir(), 'mathts-'));
try {
  const path = join(dir, 'study.mdz');
  const file = createDocument(path, 'cells: [{ id: n, code: "10" }]');
  const model = parseWorkbook(file.content).workbook;
  assert.ok(model);
  saveDocument(path, editCell(model, 'n', { content: '11' }), file);
  const reopened = readDocument(path);
  assert.equal(reopened.documentId, file.documentId);
  assert.match(reopened.preview ?? '', /11/);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
```

## MDZ workbook transfer

Share a workbook as one `.mdz` file that includes an offline Markdown preview
and the exact original YAML. [The MDZ adoption plan](https://github.com/danielsimonjr/MathTS/issues/3168)
records the rollout, compatibility checks and recovery tests.

```sh
mtsw pack example.mtsw -o example.mdz
mtsw extract example.mdz -o recovered.mtsw
cmp example.mtsw recovered.mtsw

# Alternative static export with the same format and checks
mtsw export example.mtsw --format mdz -o second-copy.mdz --json
```

Use a **new** destination with the indicated suffix. `--output` and `-o` are
equivalent. Successful `--json` reports include `data.path`, `data.bytes`
and `data.sourceSha256` (lowercase hex over the original YAML). Check
`features.mdzTransfer` in `mtsw capabilities --json` for support. The CLI
stages a private sibling file and creates a hard link to publish the result
without replacing a file or symlink. Choose a filesystem supporting hard links.

This Node.js example verifies that packing preserves the original comment and
line endings. For an existing workbook, pass the bytes from `readFileSync`.

```ts node
import assert from 'node:assert/strict';
import { packWorkbook, extractWorkbook } from '@danielsimonjr/mathts-workbook';

const original = Buffer.from('# Keep this comment\r\ncells: [{ id: total, code: "6 * 7" }]\r\n');
const archive = packWorkbook(original);
const recovered = extractWorkbook(archive);
assert.deepEqual(recovered, original);
```

Both APIs accept a `Uint8Array`, return a new `Buffer` and throw on invalid
input. See the [MDZ Format landing page](https://danielsimonjr.com/mdz-format/) and the [MathTS workbook v1 profile](https://github.com/danielsimonjr/mdz/blob/master/spec/profiles/mathts-workbook-v1.md)
for MDZ 2.0.0. The authoritative member is `assets/data/workbook.mtsw`.
The other two members are `manifest.json` and the derived `document.md`.
A generic MDZ reader can display the source preview. For a text-based Git workflow,
extract revisions into separate files and use `git diff --no-index before.mtsw after.mtsw`.
For rollback to YAML, extract into a new `.mtsw`, verify it with `mtsw validate`, and continue
editing the text file. Leave the archive untouched until you verify recovery. No directory
migration or kernel is required.

**Review the original YAML before sharing.** The source includes comments,
metadata, errors and cached outputs even though the preview omits results.
These unsigned packages detect mismatches but do not authenticate authors.
Transfer never runs cells, resolves remote resources or starts a kernel.
Inspect recovered source before running it separately.

To share a deliberately reduced copy, use `mtsw pack example.mtsw --redact -o public.mdz`.
This removes YAML comments, workbook and cell metadata, unknown fields, errors and
cached values. The resulting digest describes the reduced source. **All cell content
and dependencies remain visible**, including code comments, Markdown, embedded data
and secrets in expressions. Inspect the extracted copy before sharing. Metadata-based
features such as proof annotations may be lost in a reduced copy.

The v1 profile accepts an explicit `version: "1.0"` or the v1 default and
requires a `cells` list. It rejects legacy design-draft headers, unsupported
cell types, invalid graphs, bad chart references, ambiguous YAML and aliases.
Inputs must fit the archive limits of 8 MiB source, 16 MiB preview, 64 KiB
manifest and 32 MiB ZIP. Use this profile with its three ordered members.
A generic ZIP with a YAML attachment cannot be extracted as a workbook.
Extraction checks the envelope, manifest binding, permissions, both SHA-256
digests and the regenerated preview before writing any source.

### Compatibility, recovery and rollback

The default applies to **new version 1 workbooks**. It changes the output filename
and the execution policy. Inspect an archive before running it with `--trust`.
Opening, inspecting, extracting or saving it never grants execution permission.

| Workflow                                                 | New file                 | Keep YAML                                               |
| -------------------------------------------------------- | ------------------------ | ------------------------------------------------------- |
| `mtsw new study` or v1 `mtsw import -o study`            | `study.mdz`              | Use `study.mtsw` or `--format mtsw`                     |
| Library creation or session Save As with a new bare name | `study.mdz`              | Supply a `.mtsw` filename                               |
| Workbench first Save                                     | Suggests `.mdz`          | Choose **Save as YAML**                                 |
| Existing file or in-place edit                           | Original format and path | No conversion required                                  |
| Version 2.0                                              | YAML only                | Save a separate YAML copy before upgrading a v1 archive |

Set `MATHTS_WORKBOOK_DEFAULT_FORMAT=mtsw` before starting the CLI, server or
desktop app to restore YAML creation. Remove it or set it to `mdz` to switch back.
Explicit filenames take precedence. The library preserves literal extensionless
YAML paths on rollback and for v2. Use the returned path for subsequent reads.
Check `mtsw capabilities --json` or `capabilitiesInfo().formats.default` for the
effective v1 setting. Rollback leaves archives readable and editable.

Workbook 0.9 and Workbench 0.2 use the previous YAML default and support explicit
v1 MDZ files. Both formats remain supported in this release with no scheduled
YAML removal. Scripts pinned to older versions can request `.mtsw` explicitly.
For Git reviews, use YAML as the working file or extract old and new archives
into separate paths and run `git diff --no-index old.mtsw new.mtsw`.
Merge the source and pack a new archive. Keep the originals until validation
and extraction succeed.

Legacy clients that
only understand YAML can continue to edit an extracted copy. Keep the last
verified document and the original archive as separate backups. If recovery
fails validation, restore a known good revision. A `.mtsw.lock` next to a
document may indicate another writer. Confirm that no writer is active before
removing a lock left behind by an interrupted save.

### Performance and verification

On a shared four-CPU Linux x64 host, two runs of the optimized workbook build
on Node 22.24 and 24.22 met the warm median budgets. Each process discarded
one warm-up pair and timed five reads with parsing and five title saves.
Reopen, stable document identity and byte-exact recovery checks ran after every
save. Peak process memory includes those checks and package imports.

| Input                                          | Median read | Median save | Peak memory |
| ---------------------------------------------- | ----------: | ----------: | ----------: |
| Basic and lightspeed examples                  |      ≤15 ms |      ≤15 ms |      86 MiB |
| 1,024 annotated cells (526,692 bytes), Node 22 |  323–406 ms |  300–304 ms |     277 MiB |
| Same document, Node 24                         |  250–309 ms |  260–307 ms |     349 MiB |

Targets are under 100 ms per example operation and under one second per large
operation with peak memory below 1 GiB on the large file. A cold operation
took 1.24 seconds. These figures describe the measured host. Latency can vary
with load. See [the adoption review](https://github.com/danielsimonjr/MathTS/issues/3168)
for the test matrix and limitations.

## Programmatic API

```typescript node
import { parseWorkbook, createExecutor, formatResult } from '@danielsimonjr/mathts-workbook';

const content = `
version: "1.0"
metadata:
  title: "My Workbook"
runtime:
  engine: mathts
  execution: reactive
cells:
  - code: "n * (n + 1) / 2"
    id: gaussSum
    depends_on: [n]
  - code: "10"
    id: n
  - test: "gaussSum == 55"
    id: checkGauss
    depends_on: [gaussSum]
`;

const result = parseWorkbook(content);
if (result.success && result.workbook) {
  const report = await createExecutor(result.workbook).runReport();
  for (const cell of report.cells) {
    console.log(cell.id, cell.status, formatResult(cell.output));
  }
  console.log('ok:', report.ok);
}
```

`runReport()` is continue-on-error and returns a structured `RunResult` (it never throws on a cell failure, and refuses a workbook with a dependency cycle). The older `runAll()` remains available as an event-stream API that throws on the first cell error.

## Workbook format (.mtsw)

```yaml
version: '1.0'
metadata:
  title: 'Example'
  author: 'Your Name'

runtime:
  engine: mathts
  execution: reactive # reactive | sequential | manual

cells:
  - markdown: |
      # Introduction
    id: intro

  - code: '{ pi: 3.14159, e: 2.71828 }'
    id: constants

  - test: 'constants.pi > 3.14'
    id: checkPi
    depends_on: [constants]
```

Each cell is a YAML mapping with **exactly one** type key (`code`, `markdown`, `data`, `test`, …) whose value is the cell content, plus:

- **`id`** (required) — must be a valid identifier (`[A-Za-z_][A-Za-z0-9_]*`); ids are how cells are referenced.
- **`depends_on`** (optional) — a list of cell ids this cell depends on.

### Dependencies & scope

A dependency's result is injected into a cell's evaluation scope as a variable named by the dependency's id. To expose several values, return an object literal and read it with property access:

```yaml
cells:
  - code: '{ n: 2, m: 3 }'
    id: pair
  - code: 'pair.n + pair.m' # -> 5
    id: total
    depends_on: [pair]
```

Scope is **direct-only (non-transitive)**: a cell sees only the cells in its own `depends_on`, not their dependencies. To use a transitive value, list it explicitly.

### Test cells

A `test` cell's expression must evaluate to a **boolean**: `true` passes, `false` fails, and a non-boolean result is reported as an error (use an explicit comparison). A failing test makes `mtsw run` exit non-zero — workbooks can verify themselves.

## Cell types (v1)

| Type            | Status | Description                                                                                                                                |
| --------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `markdown`      | ✅     | Documentation (passed through verbatim)                                                                                                    |
| `code`          | ✅     | MathTS expression script; last value is the result                                                                                         |
| `data`          | ✅     | Structured YAML, parsed (hardened) into a value                                                                                            |
| `test`          | ✅     | Boolean assertion (`true` = pass)                                                                                                          |
| `equation`      | ✅     | MathTS expression syntax; display-only (content echoed, not evaluated)                                                                     |
| `visualization` | ✅     | Chart/visual spec; display-only (content echoed, not evaluated)                                                                            |
| `tensor`        | ⏳     | Deferred — parse fails: `type 'tensor' is reserved but not yet supported (supported: code, markdown, data, test, equation, visualization)` |
| `export`        | ⏳     | Same as `tensor` (`export` is reserved; not in the supported list)                                                                         |

## Execution modes

All modes execute cells in dependency order (`graph.executionOrder`). The only
runtime difference is **reactive**, which emits `cell:stale` for dependents when a
cell is edited or re-run. **Sequential** and **manual** use the same execution order
without stale events (both still run the full graph on `run` / `runReport`).

## Security

Code and test cells execute only through the MathTS sandboxed expression engine — no `eval`, `Function`, or `vm`. YAML (both the document and `data`-cell payloads) is parsed with a hardened core-schema configuration and a prototype-pollution guard.

## Lean preview

The optional `@danielsimonjr/mathts-lean` 0.1.x workspace must be built locally and resolvable alongside the workbook. These commands and the corresponding APIs are experimental.

Save this as `identities.mtsw`.

```yaml
cells:
  - equation: '(x+1)^2 = x^2 + 2*x + 1'
    id: binomial
  - test: 'x/x == 1'
    id: cancel
    leanWitness:
      x: '1'
```

```bash
mtsw export --format lean identities.mtsw -o identities.lean
mtsw export --format lean identities.mtsw --no-run --json
```

Both commands generate unchecked Lean source without a Lean installation. They never execute cells, even when `--no-run` is absent. They ignore cached outputs, code, markdown and other non-identity cells. The JSON report includes skipped IDs, unsupported assertions, the generated theorem names, variable mappings and nonzero conditions. Export fails if it finds no supported identity.

An equation uses `=` or `==`, while a test uses `==`. Each side is parsed as MathTS arithmetic. Use integer literals, simple ASCII identifiers, parentheses, addition, subtraction, explicit multiplication, division and literal integer powers. Each identifier denotes a universally quantified rational variable. The claim concerns equality over the rationals wherever both sides are defined. It makes no assertion about JavaScript floating-point evaluation or stored workbook outputs. Cells with dependencies are unsupported. Each identity allows 2,048 characters and each batch allows 64 identities.

A divisor or negative power may require a domain witness. Supply `leanWitness` as a mapping from variable names to quoted integers or rational numbers. In the example, x = 1 satisfies the domain condition. The proposed theorem still requires x ≠ 0 and the witness alone establishes no equality.

### Check the identities

On Linux with Bubblewrap and working user namespaces, install the release in the Lean package's `lake/lean-toolchain` yourself. Set `LEAN_SYSROOT` to the unpacked toolchain, then run the explicit proof command.

```bash
LEAN_SYSROOT=/path/to/lean-4.37.1-linux mtsw prove identities.mtsw --json
```

The command regenerates the claims from the workbook and rejects unsupported assertions before proof checking. It never reads the exported file. Only a successful isolated comparator report covering every generated statement, permitted axioms and kernel replay produces the `proved` status with the hypotheses. A missing installation or unavailable sandbox fails without an unsandboxed retry. A failed proof attempt does not establish that the claim is false.

## License

MIT

#!/usr/bin/env node
/**
 * MathTS Workbook CLI
 *
 * Command handlers are pure functions returning `{ stdout, stderr, exitCode }`
 * (no direct console / process.exit) so they can be unit-tested. The thin
 * `main()` at the bottom wires them to the real streams, and only runs when
 * this file is the process entry point.
 */

// Preserve dependency evaluation order before loading the split modules.
import 'node:crypto';
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import 'node:path';
import 'node:readline';
import './execution/fs-atomic.js';
import './execution/session.js';
import './execution/rpc.js';
import './document/parser.js';
import './execution/executor.js';
import './document/graph.js';
import './render/formatter.js';
import './document/contract.js';
import './document/doc.js';
import './document/introspect.js';
import './document/edit.js';
import '@danielsimonjr/mathts-functions';
import './render/html.js';
import './render/tex.js';
import './render/pdf.js';
import './render/ipynb.js';
import './timeout-runner.js';
import './document/yaml-safe.js';
export { type CommandResult } from './cli/types.js';
import { dispatch } from './cli/dispatch.js';

export { dispatch };
export { runCommand } from './cli/run.js';
export { validateCommand } from './cli/validate.js';
export { describeCommand } from './cli/describe.js';
export { capabilitiesCommand, templatesCommand, functionsCommand } from './cli/info.js';
export { metaCommand } from './cli/meta.js';
export { exportCommand } from './cli/export.js';
export { runServer, serveCommand } from './cli/server.js';
export { graphCommand } from './cli/graph.js';
export { stripCommand } from './cli/strip.js';
export { newCommand } from './cli/new.js';
export { importCommand } from './cli/import.js';
export { cellCommand } from './cli/cell.js';

async function main(): Promise<void> {
  const result = await dispatch(process.argv.slice(2));
  if (result.stdout) process.stdout.write(`${result.stdout}\n`);
  if (result.stderr) process.stderr.write(`${result.stderr}\n`);
  process.exit(result.exitCode);
}

/**
 * True when this module is the process entry point. Resolves argv[1] through
 * `realpathSync` first, so a symlinked bin (npm's POSIX `.bin/mtsw` shim) still
 * matches `import.meta.url` (which is always the real path).
 */
function isEntryPoint(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    return import.meta.url === pathToFileURL(entry).href;
  }
}

// Only run when invoked as the entry point (not when imported by tests).
if (isEntryPoint()) {
  void main();
}

import { writeFileSync, lstatSync } from 'node:fs';
import { basename } from 'node:path';
import { writeFileAtomic } from '../execution/fs-atomic.js';
import { type CommandResult } from './types.js';
import { firstPositional, flagValue, errMessage } from './helpers.js';
import { TEMPLATES } from './templates.js';

/** Windows reserved device names (case-insensitive), which cannot be filenames. */
const RESERVED_DEVICE_NAMES = new Set([
  'CON',
  'PRN',
  'AUX',
  'NUL',
  ...Array.from({ length: 9 }, (_unused, i) => `COM${i + 1}`),
  ...Array.from({ length: 9 }, (_unused, i) => `LPT${i + 1}`),
]);

/**
 * Create a new workbook file from a template (`mtsw new`).
 *
 * A bare name must match `[A-Za-z0-9._-]+` and must not be `.`, `..` or a reserved
 * Windows device name. This check stops a bare name from selecting a different
 * directory. `-o <path>` gives an explicit path, and the name check does not apply to
 * it. Without `--force`, the command does not overwrite an existing file. With
 * `--force`, the command still refuses to overwrite a symbolic link.
 *
 * @param args - Command arguments after `new`.
 * @returns Exit code 0 when the file is created. Exit code 1 for an unknown template,
 * a missing or invalid name, an existing file or symbolic link, or a write error.
 */
export function newCommand(args: string[]): CommandResult {
  const outPath = flagValue(args, '-o') ?? flagValue(args, '--output');
  const name = firstPositional(args);
  const templateName = args.includes('--empty')
    ? 'empty'
    : (flagValue(args, '-t') ?? flagValue(args, '--template') ?? 'basic');
  const template = TEMPLATES[templateName];
  if (!template) {
    return {
      stdout: '',
      stderr: `Unknown template '${templateName}'. Available: ${Object.keys(TEMPLATES).join(', ')}`,
      exitCode: 1,
    };
  }

  let target: string;
  let bare: string;
  if (outPath) {
    // Explicit path (like `export -o`): the caller opts into any location.
    target = outPath.endsWith('.mtsw') ? outPath : `${outPath}.mtsw`;
    bare = basename(target).slice(0, -'.mtsw'.length);
  } else {
    if (!name) {
      return {
        stdout: '',
        stderr: 'Usage: mtsw new <name> [-t basic|empty|chart] [--empty] [-o <path>] [--force]',
        exitCode: 1,
      };
    }
    // Bare-name path-traversal guard (no separators/colons/control chars,
    // not absolute). Colons matter on Windows where `C:foo` is drive-relative.
    if (!/^[A-Za-z0-9._-]+$/.test(name)) {
      return {
        stdout: '',
        stderr: `Invalid name '${name}': must be a bare filename — or use -o <path> for an explicit location`,
        exitCode: 1,
      };
    }
    bare = name.endsWith('.mtsw') ? name.slice(0, -'.mtsw'.length) : name;
    if (
      bare === '' ||
      bare === '.' ||
      bare === '..' ||
      RESERVED_DEVICE_NAMES.has(bare.toUpperCase())
    ) {
      return { stdout: '', stderr: `Invalid name '${name}'`, exitCode: 1 };
    }
    target = `${bare}.mtsw`;
  }

  const content = template.content.replace(/<NAME>/g, bare);
  const force = args.includes('--force');

  try {
    if (force) {
      // Refuse to clobber a symlink even with --force.
      try {
        if (lstatSync(target).isSymbolicLink()) {
          return { stdout: '', stderr: `Refusing to overwrite symlink '${target}'`, exitCode: 1 };
        }
      } catch {
        // target doesn't exist — fine
      }
      writeFileAtomic(target, content);
    } else {
      // Exclusive create: fails (incl. on an existing symlink) if the path exists.
      writeFileSync(target, content, { encoding: 'utf-8', flag: 'wx' });
    }
  } catch (error) {
    const e = error as NodeJS.ErrnoException;
    if (e.code === 'EEXIST') {
      return {
        stdout: '',
        stderr: `File '${target}' already exists (use --force to overwrite)`,
        exitCode: 1,
      };
    }
    return {
      stdout: '',
      stderr: `Failed to create '${target}': ${errMessage(error)}`,
      exitCode: 1,
    };
  }

  return { stdout: `Created ${target}`, stderr: '', exitCode: 0 };
}

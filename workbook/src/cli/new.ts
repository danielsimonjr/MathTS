import { basename } from 'node:path';
import { parseArgs } from 'node:util';
import { createDocument } from '../execution/document-file.js';
import { type CommandResult } from './types.js';
import { errMessage, jsonEnvelope, workbookTarget } from './helpers.js';
import { TEMPLATES } from './templates.js';

/** Windows device names are reserved even when followed by a file extension. */
const DEVICE_NAME = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

/** The scaffold shows a command to copy from Markdown. Keep the filename one literal argument. */
function runArgument(filename: string): string {
  const arg = filename.startsWith('-') ? './' + filename : filename;
  if (/^[A-Za-z0-9._/-]+$/.test(arg)) return arg;
  // PowerShell treats typographic apostrophes as quote delimiters too.
  const escaped =
    process.platform === 'win32'
      ? arg.replace(/['\u2018-\u201b]/g, "'$&")
      : arg.replaceAll("'", "'\\''");
  return "'" + escaped + "'";
}

/**
 * Create a v1 workbook from a template. Bare names default to MDZ. Use a
 * .mtsw filename or --format mtsw for a text workbook.
 *
 * @param args - Command arguments after `new`.
 * @returns Exit code 0 if the file is created or 1 for a usage or write error.
 */
export function newCommand(args: string[]): CommandResult {
  const json = args.includes('--json');
  const fail = (problem: string): CommandResult =>
    json
      ? { stdout: jsonEnvelope('new', false, null, [problem]), stderr: '', exitCode: 1 }
      : { stdout: '', stderr: problem, exitCode: 1 };
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        template: { type: 'string', short: 't' },
        empty: { type: 'boolean' },
        output: { type: 'string', short: 'o', multiple: true },
        format: { type: 'string', short: 'f', multiple: true },
        force: { type: 'boolean' },
        json: { type: 'boolean' },
      },
    });
    const name = positionals[0];
    const outPath = values.output?.[0];
    const path = outPath ?? name;
    if (!path || positionals.length > 1 || (values.output?.length ?? 0) > 1)
      return fail(
        'Usage: mtsw new <name> [--format mtsw|mdz] [-t basic|empty|chart] [--empty] [-o <path>] [--force]'
      );
    const templateName = values.empty ? 'empty' : (values.template ?? 'basic');
    if (!Object.hasOwn(TEMPLATES, templateName))
      return fail(
        `Unknown template '${templateName}'. Available: ${Object.keys(TEMPLATES).join(', ')}`
      );

    const { format, target, suffix } = workbookTarget(
      path,
      values.format,
      outPath ? name : undefined
    );
    const bare = basename(target).slice(0, -suffix.length);
    // A bare name cannot select another directory or a Windows device.
    if (
      !outPath &&
      (!/^[A-Za-z0-9._-]+$/.test(path) || /^\.+$/.test(bare) || DEVICE_NAME.test(bare))
    )
      return fail(
        `Invalid name '${name}': must be a bare filename — or use -o <path> for an explicit location`
      );
    if (!bare.trim() || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(bare))
      return fail('Invalid workbook filename');

    const content = TEMPLATES[templateName].content.replace(
      /"<NAME>"|<NAME>\.mtsw|<NAME>|<SHELL>/g,
      (token) => {
        if (token === '"<NAME>"') return JSON.stringify(bare);
        if (token === '<SHELL>')
          return process.platform === 'win32' ? 'PowerShell' : 'a POSIX shell';
        if (token === '<NAME>.mtsw')
          return runArgument(basename(target)) + (format === 'mdz' ? ' --trust' : '');
        return bare;
      }
    );
    createDocument(target, content, values.force);
    const stdout = json ? jsonEnvelope('new', true, { path: target, format }) : `Created ${target}`;
    return { stdout, stderr: '', exitCode: 0 };
  } catch (error) {
    return fail(errMessage(error));
  }
}

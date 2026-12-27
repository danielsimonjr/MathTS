import { expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extractLean, extractLeanProofs } from '../src/node.js';

it('requests isolated elaboration and checks the response before returning any events', async () => {
  if (process.platform === 'win32') return;
  const dir = mkdtempSync(join(tmpdir(), 'lean-outline-'));
  const path = process.env.PATH;
  const sysroot = process.env.LEAN_SYSROOT;
  try {
    const source = join(dir, 'Fixture.lean');
    const reply = join(dir, 'reply');
    const args = join(dir, 'args');
    writeFileSync(source, '-- unused by the test double');
    // Record what would be exposed to Lean. Supply only saved data, without
    // starting a toolchain or processing the contents of the source file.
    writeFileSync(
      join(dir, 'bwrap'),
      [
        '#!/bin/sh',
        'printf "%s\\n" "$@" > "$LEAN_SYSROOT/args"',
        'if [ -f "$LEAN_SYSROOT/error" ]; then /bin/cat "$LEAN_SYSROOT/error" >&2; exit 1; fi',
        '/bin/cat "$LEAN_SYSROOT/reply"',
      ].join('\n'),
      { mode: 0o755 }
    );
    process.env.PATH = dir;
    process.env.LEAN_SYSROOT = dir;
    const json = JSON.stringify({
      leanVersion: '4.37.1',
      rows: [{ name: 'Demo', statement: '1 = 1', steps: [], term: 'rfl' }],
    });
    writeFileSync(reply, json);
    const options = {
      allowExternalCode: true,
      source: dir,
      module: 'Fixture',
      decl: 'Demo',
    } as const;
    expect(await extractLeanProofs(options)).toBe(json);
    const command = readFileSync(args, 'utf8');
    expect(command).toContain('--unshare-all\n');
    expect(command).toContain('--clearenv\n');
    expect(command).toContain('--ro-bind\n' + source + '\n/source/Fixture.lean');
    expect(command).toContain('/Outline/Main.lean\n/Extract.lean');
    expect(command.endsWith('\noutline\n')).toBe(true);
    await expect(extractLeanProofs({ ...options, decl: 'Other' })).rejects.toThrow(/outline/);
    await expect(extractLeanProofs({ ...options, decl: 'A'.repeat(8193) })).rejects.toThrow(
      /bounded/
    );
    writeFileSync(reply, json.replace('4.37.1', '4.37.2'));
    await expect(extractLeanProofs(options)).rejects.toThrow(/outline/);
    writeFileSync(reply, readFileSync(new URL('./fixtures/lean-core.json', import.meta.url)));
    const extracted = await extractLean({ ...options, decl: 'LeanFixture.natSub' });
    expect(extracted.declarations[0].name).toBe('LeanFixture.natSub');
    expect(readFileSync(args, 'utf8')).toContain('/Extract/Main.lean\n/Extract.lean');
    await expect(extractLean(options)).rejects.toThrow(/missing declaration/);
    writeFileSync(join(dir, 'error'), 'unapproved axioms');
    await expect(extractLeanProofs(options)).rejects.toThrow(/unapproved axioms/);
    writeFileSync(join(dir, 'error'), 'untrusted compiler diagnostic');
    await expect(extractLeanProofs(options)).rejects.toThrow(/Lean extraction failed/);
  } finally {
    if (path === undefined) delete process.env.PATH;
    else process.env.PATH = path;
    if (sysroot === undefined) delete process.env.LEAN_SYSROOT;
    else process.env.LEAN_SYSROOT = sysroot;
    rmSync(dir, { recursive: true, force: true });
  }
});

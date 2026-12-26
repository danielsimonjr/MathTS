import { describe, it, expect } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runLake } from '../src/node.js';

describe('offline toolchain lookup', () => {
  it('rejects missing installations without running the download proxy', () => {
    const project = mkdtempSync(join(tmpdir(), 'lean-'));
    try {
      const pin = join(project, 'lean-toolchain');
      const env = { PATH: project, ELAN_HOME: project };
      writeFileSync(pin, 'leanprover/lean4:v4.37.1\n');
      const run = () => runLake(project, ['build'], env);
      expect(run).toThrow('elan toolchain install leanprover/lean4:v4.37.1');
      for (const name of ['elan', 'lake'])
        writeFileSync(join(project, name), '#!/bin/sh\n: > proxy-invoked\n', { mode: 0o755 });
      expect(run).toThrow('elan toolchain install');
      expect(existsSync(join(project, 'proxy-invoked'))).toBe(false);
      writeFileSync(pin, 'nightly');
      expect(run).toThrow('Invalid');
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });
  it('checks the release and propagates build failures', () => {
    if (process.platform === 'win32') return;
    const project = mkdtempSync(join(tmpdir(), 'lean-'));
    try {
      const env = { LEAN_SYSROOT: project };
      writeFileSync(join(project, 'lean-toolchain'), 'leanprover/lean4:v4.37.1');
      mkdirSync(join(project, 'bin'));
      const exe = join(project, 'bin', 'lake');
      writeFileSync(exe, '#!/bin/sh\necho "(Lean version 4.37.10)"\n', { mode: 0o755 });
      expect(() => runLake(project, ['build'], env)).toThrow('Install');
      writeFileSync(
        exe,
        '#!/bin/sh\nif [ "$1" = "--version" ]; then echo "(Lean version 4.37.1)"; else [ "$1" = "build" ]; fi\n'
      );
      runLake(project, ['build'], env);
      expect(() => runLake(project, ['check'], env)).toThrow('Lake failed');
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });
});

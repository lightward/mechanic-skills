import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('detect drift even when a guide, schema or example still parses', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'skills-drift-'));
  try {
    for (const file of [
      'authoring-lock.json',
      'scripts',
      'mechanic-cli',
      'mechanic-task-writer',
      'mechanic-form-writer',
      'mechanic-function-writer',
    ]) {
      cpSync(new URL('../' + file, import.meta.url), join(scratch, file), {
        recursive: true,
      });
    }
    const check = () =>
      spawnSync(
        process.execPath,
        ['scripts/verify-authoring.mjs', 'skills', '.'],
        { cwd: scratch, encoding: 'utf8' },
      );
    assert.equal(check().status, 0);
    for (const file of [
      'mechanic-cli/SKILL.md',
      'mechanic-form-writer/references/schema.json',
      'mechanic-form-writer/references/gift-batch.json',
      'mechanic-task-writer/references/verified-task-patterns.md',
      'mechanic-function-writer/references/payment-threshold.example.json',
    ]) {
      appendFileSync(join(scratch, file), '\n');
      const stale = check();
      assert.notEqual(stale.status, 0);
      assert.match(stale.stderr, /skills source changed/);
      cpSync(new URL('../' + file, import.meta.url), join(scratch, file));
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

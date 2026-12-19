import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const sync = fileURLToPath(new URL('./sync-task-writer.mjs', import.meta.url));
const writer = fileURLToPath(
  new URL('../mechanic-task-writer/SKILL.md', import.meta.url),
);
const read = (path) => readFileSync(path, 'utf8');

test('all three packages carry the same release and verification never repairs drift', (t) => {
  const scratch = mkdtempSync(join(tmpdir(), 'task-writer-'));
  t.after(() => rmSync(scratch, { recursive: true }));
  const checkouts = ['api', 'mcp', 'cli'].map((suffix) =>
    join(scratch, 'mechanic-' + suffix),
  );
  for (const dir of checkouts)
    mkdirSync(join(dir, '.git'), { recursive: true });
  const run = (...flags) =>
    spawnSync(process.execPath, [sync, ...flags, ...checkouts], {
      encoding: 'utf8',
    });
  assert.equal(run('--check').status, 1);
  assert.equal(run().status, 0);
  assert.equal(run('--check').status, 0);
  const files = checkouts.map((root) =>
    join(root, 'vendor/mechanic-task-writer.json'),
  );
  const { sha256, ...payload } = JSON.parse(read(files[0]));
  assert.equal(
    createHash('sha256').update(JSON.stringify(payload)).digest('hex'),
    sha256,
  );
  assert.equal(payload.guide, read(writer));
  assert.ok(payload.guide.includes(payload.core));
  assert.ok(payload.references['verified-task-patterns.md']);
  for (const text of [payload.guide, ...Object.values(payload.references)]) {
    assert.doesNotMatch(
      text,
      /{%[- ]*if [^%]*or event[.]preview\s*[- ]*%}|{%[- ]*endassign/,
    );
  }
  for (const file of files) assert.equal(read(file), read(files[0]));
  writeFileSync(files[1], 'stale');
  const drift = run('--check');
  assert.equal(drift.status, 1);
  assert.ok(drift.stderr.includes(files[1]));
  assert.equal(read(files[1]), 'stale');
  assert.equal(run().status, 0);
  assert.equal(run('--check').status, 0);
});

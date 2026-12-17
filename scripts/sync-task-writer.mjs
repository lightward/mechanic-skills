// Build deterministic, offline client inputs from the installable skill.
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const check = args[0] === '--check';
if (check) args.shift();
if (!args.length || args.some((arg) => arg.startsWith('-'))) {
  throw Error(
    'Usage: node scripts/sync-task-writer.mjs [--check] <mechanic-api|mechanic-cli|mechanic-mcp checkout> ...',
  );
}
const skill = fileURLToPath(
  new URL('../mechanic-task-writer/', import.meta.url),
);
const read = (path) => readFileSync(path, 'utf8');
const guide = read(resolve(skill, 'SKILL.md'));
const [, name, version] =
  guide.match(
    /^---\nname: (mechanic-task-writer)\nmetadata:\n  version: "([\w.-]+)"\n/,
  ) || [];
const core = guide
  .match(/^## Writing and testing a Task\n[\s\S]+?(?=^## )/m)?.[0]
  .trim();
if (!core || !version)
  throw Error('Missing skill version or shared instructions');
const dir = resolve(skill, 'references');
const references = Object.fromEntries(
  readdirSync(dir)
    .sort()
    .filter((file) => /^[a-z0-9-]+\.md$/.test(file))
    .map((file) => [file, read(resolve(dir, file))]),
);
for (const [, file] of guide.matchAll(/references\/([\w.-]+\.md)/g)) {
  if (!Object.hasOwn(references, file))
    throw Error('Missing reference ' + file);
}
const content = { name, version, core, guide, references };
const sha256 = createHash('sha256')
  .update(JSON.stringify(content))
  .digest('hex');
const bundle = JSON.stringify({ ...content, sha256 }, null, 2) + '\n';
// The gated Ask assistant reads its copy from Rails. The browser's legacy
// GitBook guide is deliberately independent of this release.
console.log(name, version, sha256);
for (const path of args) {
  const root = resolve(path);
  const repo = basename(root);
  if (
    !/^mechanic-(cli|mcp|api)$/.test(repo) ||
    !existsSync(resolve(root, '.git'))
  )
    throw Error('Unknown checkout ' + path);
  const dest = resolve(root, 'vendor/mechanic-task-writer.json');
  const expected = bundle;
  if (existsSync(dest) && read(dest) === expected) continue;
  if (check) {
    console.error('Out of sync:', dest);
    process.exitCode = 1;
  } else {
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, expected);
    console.log('Updated', dest);
  }
}

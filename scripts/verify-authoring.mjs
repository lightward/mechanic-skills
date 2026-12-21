// CI checks a single checkout against the reviewed public contract. Only
// maintainers recording a new contract need access to all five source trees.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const skills = fileURLToPath(new URL('../', import.meta.url));
const lock = join(skills, 'authoring-lock.json');
const [mode, ...args] = process.argv.slice(2);
const node = (...args) =>
  execFileSync(process.execPath, args, { stdio: 'inherit' });
const script = (name) => join(skills, 'scripts', name + '.mjs');
const sources = {
  skills: [
    'mechanic-task-writer',
    'mechanic-form-writer',
    'mechanic-function-writer',
    'mechanic-cli',
    'scripts/sync-task-writer.mjs',
  ],
  ui: [
    // The editor creates shop sources outside the portable builders.
    'components/TaskForm/Subscriptions/Picker.tsx',
    'components/TaskForm/Subscriptions/WebhookFields.tsx',
    'components/TaskForm/Subscriptions/index.tsx',
    'components/ShopifyQL/Fields.tsx',
    'lib/taskSubscriptions.ts',
    'lib/askShopifyWatches.ts',
    'lib/shopifyqlEvents.ts',
    'lib/userEventTopics.ts',
    'lib/portableAuthoring.ts',
    'lib/formBuilder',
    'lib/functionBuilder',
    'public/function-definitions/v1/schema.json',
    'utils/syncPortableWriters.mjs',
    'utils/functionEngine.mjs',
    'utils/portableAuthoring.d.cts',
  ],
  api: [
    'storefront_forms/definition',
    'storefront_forms/field_pattern',
    'storefront_forms/dynamic_text',
    'shop_functions/compiler',
    'shopifyql_events',
    'shopifyql_events/setup',
    'shopifyql_events/poll',
    'shopifyql_events/reader',
    'task_webhook_setup',
    'docs_chat/independent_tests',
    'task_preview_expectations',
    'task_authoring',
    'portable_authoring',
    'activation',
    'docs_chat/automation_summary',
    'docs_chat/task_writer',
    'docs_chat/task_review',
    'docs_chat/portable_writer',
  ]
    .map((name) => 'app/services/' + name + '.rb')
    .concat([
      'app/lib/mechanic/shopify_events.rb',
      'app/lib/mechanic/shopify_events/trigger_catalog.rb',
      'config/shopify_events',
      'app/models/shopifyql_watch.rb',
      'app/models/custom_shopify_webhook_subscription.rb',
      'app/models/webhook_token.rb',
    ]),
  cli: [
    'src/automation-access.ts',
    'src/portable-authoring.ts',
    'src/task-authoring.ts',
    'src/commands/ai',
    'src/commands/tasks/guide.ts',
    'src/shopify-watches.ts',
    'src/shopify-event-fields.generated.ts',
    'scripts/sync-shopify-event-fields.rb',
    'schemas',
  ],
  mcp: [
    'src/core/writers.ts',
    'src/mcp/task-writing-guide.ts',
    'src/mcp/automation-access.ts',
    'src/mcp/portable-authoring.ts',
    'src/mcp/task-authoring.ts',
  ],
};
const task = 'vendor/mechanic-task-writer.json';
const portable = [
  'vendor/authoring/engine.cjs',
  'vendor/authoring/engine.d.cts',
];
const outputs = {
  api: [task, 'vendor/portable-writers.json'],
  cli: [task, ...portable, 'vendor/functions/engine.cjs'],
  mcp: [task, ...portable],
};

function fingerprint(root, paths) {
  const digest = createHash('sha256');
  function add(path) {
    const full = join(root, path);
    if (statSync(full).isDirectory()) {
      for (const entry of readdirSync(full).sort()) {
        if (!entry.startsWith('.') && !entry.includes('.test.'))
          add(path + '/' + entry);
      }
    } else {
      digest
        .update(path + '\0')
        .update(createHash('sha256').update(readFileSync(full)).digest());
    }
  }
  paths.forEach(add);
  return digest.digest('hex');
}

function generate(ui) {
  const temp = mkdtempSync(join(tmpdir(), 'authoring-'));
  try {
    const api = join(temp, 'mechanic-api');
    const cli = join(temp, 'mechanic-cli');
    for (const root of [cli, api])
      mkdirSync(join(root, '.git'), { recursive: true });
    const generator = join(ui, 'utils/syncPortableWriters.mjs');
    // Verify checked-in guides and schemas before building scratch outputs.
    node(generator, '--check', skills);
    node(generator, skills, api, cli);
    node(script('sync-task-writer'), api, cli);
    node(script('check-runtime'), cli);
    return Object.fromEntries(
      Object.entries(outputs).map(([kind, paths]) => [
        kind,
        fingerprint(kind === 'api' ? api : cli, paths),
      ]),
    );
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function verify(kind, root, expected) {
  if (sources[kind]) {
    assert.equal(
      fingerprint(root, sources[kind]),
      expected.sources[kind],
      kind +
        ' source changed. Review the affected skills and regenerate the contract.',
    );
  }
  const role = kind.replace(/^packed-/, '');
  if (outputs[role]) {
    assert.equal(
      fingerprint(root, outputs[role]),
      expected.generated[role],
      role + ' guides or engines are stale',
    );
    if (role !== 'api') node(script('check-runtime'), root);
  }
  if (kind === 'ui')
    assert.deepEqual(
      generate(root),
      expected.generated,
      'Builder output differs from the client release',
    );
  console.log(kind + ' authoring contract passed');
}

if (mode === '--record') {
  assert.equal(
    args.length,
    4,
    'Supply UI, API, CLI and MCP checkouts in that order',
  );
  const dirs = [skills, ...args.map((p) => resolve(p))];
  const generated = generate(dirs[1]);
  const hashes = Object.fromEntries(
    Object.keys(sources).map((kind, i) => [
      kind,
      fingerprint(dirs[i], sources[kind]),
    ]),
  );
  const next = { sources: hashes, generated };
  Object.keys(outputs).forEach((role, i) => verify(role, dirs[i + 2], next));
  writeFileSync(lock, JSON.stringify(next, null, 2) + '\n');
} else {
  assert(
    [...Object.keys(sources), 'packed-cli', 'packed-mcp'].includes(mode) &&
      args.length === 1,
    'Supply the repository kind and checkout',
  );
  const expected = JSON.parse(readFileSync(lock));
  verify('skills', skills, expected);
  if (mode !== 'skills') verify(mode, resolve(args[0]), expected);
}

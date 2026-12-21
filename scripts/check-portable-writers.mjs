// Offline cross-client integration check. Supply the four built checkouts.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
if (args.length !== 4)
  throw Error(
    'Supply mechanic-ui, mechanic-api, mechanic-cli and mechanic-mcp paths',
  );
const [ui, api, cli, mcp] = args.map((p) => resolve(p));
const skills = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const fromUi = createRequire(join(ui, 'package.json'));
const fromMcp = createRequire(join(mcp, 'package.json'));
const { Client } = fromMcp('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = fromMcp(
  '@modelcontextprotocol/sdk/client/stdio.js',
);

const pinned = read(join(api, 'vendor/portable-writers.json'));
const work = mkdtempSync(join(tmpdir(), 'mechanic-portable-'));
const client = new Client({ name: 'writer-parity', version: '1' });
const permissions = {
  aiAuthoring: true,
  functions: { enabled: true },
  forms: { enabled: true, posEnabled: true, accountEnabled: true },
};

async function call(name, input) {
  const reply = await client.callTool({ name, arguments: input });
  assert(!reply.isError);
  return reply.structuredContent;
}

function run(args, status = 0) {
  const result = spawnSync(
    process.execPath,
    [join(cli, 'bin/mechanic.js'), ...args, '--json'],
    {
      cwd: work,
      encoding: 'utf8',
      env: { PATH: process.env.PATH, HOME: work },
    },
  );
  assert.equal(result.status, status, result.stderr);
  return JSON.parse(result.stdout);
}

try {
  const compiled = join(work, 'ask.cjs');
  await fromUi('esbuild').build({
    entryPoints: [join(ui, 'lib/askBuilder.ts')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: compiled,
  });
  const { builderTool } = fromUi(compiled);
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [join(mcp, 'dist/index.js')],
      cwd: mcp,
      env: { MECHANIC_OFFLINE: '1', XDG_CACHE_HOME: work },
    }),
  );
  const task = read(join(api, 'vendor/mechanic-task-writer.json'));
  const watchSection = 'shopify-watch-fields.md';
  for (const section of ['shop-events.md', watchSection]) {
    const source = readFileSync(
      join(skills, 'mechanic-task-writer', 'references', section),
      'utf8',
    );
    const cliSection = run(['tasks', 'guide', '--section', section]);
    const tool = await call('get_task_writing_guide', { section });
    assert.equal(task.references[section], source);
    assert.equal(cliSection.content, source);
    assert.equal(tool.instructions, source);
    assert.equal(cliSection.sha256, task.sha256);
    assert.equal(tool.sha256, task.sha256);
  }
  const { catalogVersion, watchFields } = await import(
    pathToFileURL(join(cli, 'dist/shopify-event-fields.generated.js')).href
  );
  const [, catalog] = task.references[watchSection].match(
    /^```json\n([\s\S]*?)^```$/m,
  );
  assert.deepEqual(JSON.parse(catalog), {
    version: catalogVersion,
    topics: watchFields,
  });
  console.log('task', task.version, task.sha256);
  for (const family of ['manufacturing-stage', 'gift-batch', 'payment']) {
    const kind = family === 'payment' ? 'function' : 'form';
    const dir = join(skills, 'mechanic-' + kind + '-writer', 'references');
    const form = kind === 'form';
    const gift = family === 'gift-batch';
    const name = 'get_' + kind + '_writing_guide';
    assert.equal(
      await builderTool(
        name,
        { family },
        { ...permissions, aiAuthoring: false },
      ),
      null,
    );
    const guide = (await builderTool(name, { family }, permissions)).output;
    assert.deepEqual(await call(name, { family }), guide);
    assert.deepEqual(run([kind + 's', 'guide', '--family', family]), guide);
    const { examples, ...release } = pinned[kind];
    assert.deepEqual(
      {
        ...release,
        example: examples[family],
        families: Object.keys(examples).filter(
          (key) =>
            !form || !Object.hasOwn(examples[key].definition, 'information'),
        ),
      },
      guide,
    );
    console.log(kind, guide.version, guide.sha256);
    const sample = read(
      join(dir, form ? family + '.json' : 'payment-threshold.example.json'),
    );
    const cases = join(dir, family + '.cases.json');
    const tool = 'validate_' + kind + '_definition';
    const rows = form ? 'cases' : 'carts';
    for (const broken of [false, true]) {
      const source = structuredClone(sample);
      if (broken && gift) delete source.definition.fields[2].validation.date;
      else if (broken && form)
        source.definition.fields.find((f) => f.id === 'note').required = false;
      if (broken && !form) source.definition.conditions[0].compare = 'gte';
      const json = JSON.stringify(source);
      const input = form ? { json, cases: read(cases) } : { json };
      const path = join(work, kind + '.json');
      writeFileSync(path, json);
      const cmd = [
        kind + 's',
        'preview',
        path,
        ...(form ? ['--cases', cases] : []),
      ];
      const ask = await builderTool(tool, input, permissions);
      const remote = await call(tool, input);
      const local = run(cmd, broken ? 1 : 0);
      assert.equal(ask.output.valid, !broken);
      assert.equal(remote.valid, !broken);
      assert.equal(ask.draft?.json, broken ? undefined : json);
      const status = (list) => list.map((row) => [row.name, row.status]);
      const checks = status(ask.output[rows]);
      assert.deepEqual(status(remote[rows]), checks);
      assert.deepEqual(status(form ? local.cases : local), checks);
      assert.equal(checks.length, gift ? 4 : form ? 7 : 5);
      const changes = checks
        .filter((row) => row[1] === 'Changed')
        .map((row) => row[0]);
      assert.deepEqual(
        changes,
        broken
          ? gift
            ? ['Non-leap year', 'Impossible month']
            : form
              ? ['Exception requires a note', 'Blank exception note']
              : ['$150.00']
          : [],
      );
      if (!broken)
        assert(
          checks.every(
            (row) =>
              row[1] === 'Passed' ||
              row[1].startsWith('Matches the imported example'),
          ),
        );
      if (form) {
        for (const result of [ask.output, remote])
          assert(!JSON.stringify(result).includes('Broken lathe'));
      }
      console.log(
        kind,
        broken ? 'mutated' : 'original',
        checks.length,
        'cases, changed',
        changes,
      );
    }
  }
} finally {
  await client.close();
  rmSync(work, { recursive: true });
}

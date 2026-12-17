import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) =>
  readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const refs = (kind) => 'mechanic-' + kind + '-writer/references/';
const example = (kind, file) => JSON.parse(read(refs(kind) + file));

test('the four skills include their referenced guides and fixtures', () => {
  for (const name of [
    'mechanic-cli',
    'mechanic-task-writer',
    'mechanic-form-writer',
    'mechanic-function-writer',
  ]) {
    const source = read(name + '/SKILL.md');
    assert.equal(source.split('\n')[1], 'name: ' + name);
    for (const [, reference] of source.matchAll(
      /\]\((references\/[\w.-]+)\)/g,
    )) {
      assert.ok(read(name + '/' + reference).trim(), reference);
    }
  }
});

for (const kind of ['form', 'function']) {
  test(
    kind + ' templates have the required portable fields and no saved identity',
    () => {
      const schema = example(kind, 'schema.json');
      const files = readdirSync(
        new URL('../' + refs(kind), import.meta.url),
      ).filter(
        (file) =>
          file.endsWith('.json') &&
          file !== 'schema.json' &&
          !file.endsWith('.cases.json'),
      );
      const families = new Set();
      for (const file of files) {
        const portable = example(kind, file);
        const { definition } = portable;
        assert.equal(portable.format, 'mechanic/' + kind, file);
        assert.equal(portable.version, 1, file);
        for (const key of schema.properties.definition.required) {
          assert.ok(Object.hasOwn(definition, key), file + ' lacks ' + key);
        }
        for (const key of ['id', 'shopId', 'taskId', 'webhookId']) {
          assert.ok(!Object.hasOwn(definition, key), file + ' includes ' + key);
        }
        if (kind === 'form') {
          assert.equal(portable.webhook, null, file);
          assert.ok(definition.fields.length, file);
          assert.equal(
            new Set(definition.fields.map((field) => field.id)).size,
            definition.fields.length,
            file,
          );
        } else {
          families.add(definition.action.family);
          assert.equal(definition.sampleCatalog, 'example', file);
          assert.ok(definition.testCarts.length >= 2, file);
          for (const { name, cart, expected } of definition.testCarts) {
            assert.ok(name && cart && Object.keys(expected).length, file);
          }
        }
      }
      if (kind === 'form') assert.ok(files.length >= 21);
      else
        assert.deepEqual([...families].sort(), [
          'delivery',
          'discount',
          'payment',
          'transform',
          'validation',
        ]);
    },
  );
}

test('synthetic cases refer to real fields and cover both outcomes', () => {
  for (const [template, suite] of [
    ['manufacturing-stage', 'manufacturing-stage'],
    ['customer-feedback', 'feedback'],
  ]) {
    const fields = example('form', template + '.json').definition.fields;
    const ids = new Set(fields.map((field) => field.id));
    const cases = example('form', suite + '.cases.json');
    assert.ok(cases.length <= 20);
    assert.ok(cases.some((c) => c.expected.errors.length));
    assert.ok(
      cases.some((c) => !c.expected.errors.length && c.expected.fields),
    );
    for (const { name, answers, expected } of cases) {
      for (const id of [
        ...Object.keys(answers),
        ...(expected.visible ?? []),
        ...expected.errors,
      ]) {
        assert.ok(ids.has(id), name + ' refers to unknown field ' + id);
      }
    }
  }
});

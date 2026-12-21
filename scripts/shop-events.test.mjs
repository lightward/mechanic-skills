import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file) =>
  readFileSync(
    new URL('../mechanic-task-writer/' + file, import.meta.url),
    'utf8',
  );

test('the shared core routes all three shop sources to runnable Task examples', () => {
  const core = read('SKILL.md')
    .split('## Writing and testing a Task')[1]
    .split('\n## ')[0];
  for (const phrase of [
    'ShopifyQL events',
    'Mechanic webhooks',
    'Custom Shopify webhooks',
    'shop-events.md',
  ]) {
    assert.ok(core.includes(phrase), 'Missing from core: ' + phrase);
  }
  const ref = read('references/shop-events.md');
  const examples = [...ref.matchAll(/^```json\n([\s\S]*?)^```$/gm)].map(
    ([, json]) => JSON.parse(json),
  );
  assert.deepEqual(
    examples.map((t) => t.subscriptions_template),
    ['user/sales/daily_goal', 'user/supplier/shipment', 'user/catalog/active'],
  );
  for (const task of examples) {
    assert.deepEqual(task.subscriptions, [task.subscriptions_template]);
    assert.deepEqual(Object.keys(task).sort(), [
      'docs',
      'name',
      'options',
      'preview_event_definitions',
      'script',
      'subscriptions',
      'subscriptions_template',
    ]);
    assert.doesNotMatch(task.script, /event\.preview/);
    const cases = task.preview_event_definitions;
    assert.equal(cases.length, 2);
    for (const item of cases)
      assert.equal(item.event_attributes.topic, task.subscriptions_template);
    assert.equal(cases[0].expected_actions.email.count, 1);
    assert.deepEqual(cases[1].expected_actions, {});
  }
  const [goal, shipment, product] = examples.map(
    (t) => t.preview_event_definitions[0].event_attributes.data,
  );
  assert.equal(goal.value, goal.threshold);
  assert.equal(typeof goal.value, 'string');
  assert.equal(goal.previous_value, null);
  assert.equal(shipment.body.status, 'ready');
  assert.deepEqual(Object.keys(product).sort(), ['id', 'status']);
});

test('the Task writer routes field changes to the launch catalog on demand', () => {
  const file = 'shopify-watch-fields.md';
  const core = read('SKILL.md')
    .split('## Writing and testing a Task')[1]
    .split('\n## ')[0];
  assert.ok(core.includes('references/' + file));
  assert.ok(!core.includes('```json'));
  const reference = read('references/' + file);
  const [, json] = reference.match(/^```json\n([\s\S]*?)^```$/m);
  const { version, topics } = JSON.parse(json);
  assert.equal(version, '2027-01');
  assert.equal(Object.keys(topics).length, 7);
  assert.deepEqual(topics['shopify/variants/create'], []);
  assert.deepEqual(topics['shopify/variants/delete'], []);
  const paths = Object.values(topics).flat();
  assert.equal(paths.filter((p) => p === 'metafield.namespace.key').length, 4);
  assert.equal(paths.length, 190);
  assert.ok(topics['shopify/variants/change'].includes('compareAtPrice'));
  assert.ok(!topics['shopify/variants/change'].includes('compare_at_price'));
  assert.ok(topics['shopify/inventory_items/change'].includes('tracked'));
  assert.ok(!topics['shopify/inventory_levels/change']);
  assert.ok(!topics['shopify/collections/change']);
});

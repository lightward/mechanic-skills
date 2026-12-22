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
  assert.match(ref, /normally checks every two minutes/);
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

test('ShopifyQL guidance distinguishes strict and inclusive thresholds', () => {
  const text = read('references/shop-events.md');
  for (const [label, comparison] of [
    ['Reaches or exceeds', 'at least 5000'],
    ['Rises above', 'more than 5000'],
    ['Reaches or falls below', 'at most 5000'],
    ['Falls below', 'less than 5000'],
  ]) {
    assert.ok(text.includes('**' + label + '** for ' + comparison), label);
  }
});

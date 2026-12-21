// Public fixtures only. Exercise the same standalone bundle installed by both clients.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const read = (path) =>
  JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const gift = read('mechanic-form-writer/references/gift-batch.json');
const cases = read('mechanic-form-writer/references/gift-batch.cases.json');
const engine = createRequire(import.meta.url)(
  resolve(process.argv[2], 'vendor/authoring/engine.cjs'),
);
const validate = (input, tests) =>
  engine.validateFormDraft(JSON.stringify(input), tests);
const variants = {
  product: (d) => {
    d.fields[1].label = gift.definition.fields[1].label;
  },
  variant: (d) => {
    d.fields[1].label = gift.definition.fields[1].label.replace(
      '.product.',
      '.variant.',
    );
  },
  date: (d) => {
    d.fields[2].validation.date = gift.definition.fields[2].validation.date;
  },
  link: (d) => {
    d.confirmation = gift.definition.confirmation;
    d.confirmationLinks = gift.definition.confirmationLinks;
  },
};
const baseline = structuredClone(gift);
baseline.definition.fields[1].label = 'Gift';
delete baseline.definition.fields[2].validation.date;
baseline.definition.confirmation = 'Thanks!';
delete baseline.definition.confirmationLinks;
assert.equal(validate(baseline).report.valid, true);
const rejected = [];
for (const [name, change] of Object.entries(variants)) {
  const sample = structuredClone(baseline);
  change(sample.definition);
  if (!validate(sample).report.valid) rejected.push(name);
}
if (!validate(gift).report.valid) rejected.push('combined');
assert.deepEqual(
  rejected,
  [],
  'Unsupported Form features: ' + rejected.join(', '),
);
const result = validate(gift, cases);
assert.equal(result.report.reselectResources, true);
assert.equal(result.definition, undefined);
assert.deepEqual(
  result.report.cases.map((row) => row.status),
  Array(4).fill('Passed'),
);
// A valid calendar date can still fall outside the allowed range.
const bounded = structuredClone(gift);
const limits = bounded.definition.fields[2].validation;
limits.earliest = { kind: 'fixed', date: '2024-02-29' };
limits.latest = { kind: 'fixed', date: '2024-02-29' };
const boundary = ['240228', '240229', '240301'].map((day) => ({
  name: day,
  answers: { ...cases[0].answers, code: day + '-05' },
  expected: { errors: day === '240229' ? [] : ['code'] },
}));
const statuses = (form) =>
  validate(form, boundary).report.cases.map((row) => row.status);
assert.deepEqual(statuses(bounded), ['Passed', 'Passed', 'Passed']);
assert.deepEqual(statuses(gift), ['Changed', 'Passed', 'Changed']);
limits.earliest.date = '2024-03-01';
assert.equal(validate(bounded).report.valid, false);

const broken = structuredClone(gift);
delete broken.definition.fields[2].validation.date;
assert.deepEqual(
  validate(broken, cases).report.cases.map((row) => row.status),
  ['Passed', 'Changed', 'Changed', 'Passed'],
);
for (const corrupt of [
  (d) => {
    variants.variant(d);
    d.fields[0].catalog.mode = 'products';
  },
  (d) => {
    d.fields[2].validation.date.start = 0;
  },
  (d) => {
    d.confirmationLinks[0].slot = 2;
  },
]) {
  const sample = structuredClone(gift);
  corrupt(sample.definition);
  assert.equal(validate(sample).report.valid, false);
}
for (const kind of ['form', 'function']) {
  const dir = 'mechanic-' + kind + '-writer/references/';
  const guide = engine[kind + 'WritingGuide'];
  const check =
    kind === 'form' ? engine.validateFormDraft : engine.validateFunctionDraft;
  const families = [];
  for (const file of readdirSync(new URL('../' + dir, import.meta.url))) {
    if (
      !file.endsWith('.json') ||
      file === 'schema.json' ||
      file.endsWith('.cases.json')
    )
      continue;
    const example = read(dir + file);
    const family =
      kind === 'form' ? file.slice(0, -5) : example.definition.action.family;
    assert.equal(check(JSON.stringify(example)).report.valid, true, file);
    if (file.endsWith('.example.json')) continue; // Additional boundary test, not a starter.
    families.push(family);
    const entry = guide(family);
    assert.deepEqual(entry.example, example, file);
    assert.deepEqual(entry.schema, read(dir + 'schema.json'));
  }
  assert.deepEqual(guide().families.sort(), families.sort());
  console.log(kind, families.length, 'examples and schema passed');
}

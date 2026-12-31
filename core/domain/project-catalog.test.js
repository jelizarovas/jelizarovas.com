import assert from 'node:assert/strict';
import test from 'node:test';
import { projectCatalog } from './project-catalog.js';

test('private products are discoverable and counts use the selection rule', () => {
  const projects = [
    { name: 'Calculator', status: 'Private product', language: 'JavaScript' },
    { name: 'Second', status: 'Active private product', techStack: ['React'] },
    { name: 'Notes', status: 'Inactive', repo: 'https://example.org/notes', inventoryOnly: true }
  ];
  const catalog = projectCatalog(projects);
  assert.equal(catalog.initial, 'featured');
  assert.equal(catalog.results('products', '').length, 2);
  assert.deepEqual(catalog.results('products', ' react '), [projects[1]]);
  assert.deepEqual(catalog.results('products', 'no such project'), []);
  for (const { id, count } of catalog.options) assert.equal(catalog.results(id, '').length, count);
});

test('the first published item is visible even if it is an archive project', () => {
  const project = { name: 'One', inventoryOnly: true };
  const catalog = projectCatalog([project]);
  assert.deepEqual(catalog.options.map(option => option.id), ['all']);
  assert.deepEqual(catalog.results(catalog.initial, ''), [project]);
  assert.deepEqual(projectCatalog([]).options, []);
});

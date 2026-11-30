import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { architecture, present } from './fixtures.mjs';
import { validate } from '../src/validate.mjs';
import { resolveDrilldown } from '../src/drilldown.mjs';
const fixture = () => architecture(fs.readFileSync(new URL('../examples/drilldown.architecture.json', import.meta.url), 'utf8'));
test('hierarchy validates recursively, stays immutable and preserves only parent edges as context', () => {
  const root = fixture(), before = JSON.stringify(root);
  assert.equal(validate(root, [], { requireBilingual: true, requireRoles: true }).ok, true);
  const view = resolveDrilldown(root, 'storefront-detail');
  assert.deepEqual(view.breadcrumbs.map(item => item.mapId), [root.mapId, 'storefront-detail']);
  assert.ok(view.contextIds.size > 0);
  for (const edge of view.map.relationships.filter(item => item.id.startsWith('context-edge'))) {
    assert.ok(view.contextIds.has(edge.from) && view.contextIds.has(edge.to));
  }
  assert.equal(view.map.relationships.length, view.authored.relationships.length + root.relationships.filter(edge => edge.from === 'web' || edge.to === 'web').length);
  assert.equal(resolveDrilldown(root, 'checkout-detail').breadcrumbs.length, 3);
  assert.equal(resolveDrilldown(root, 'missing').authored.mapId, root.mapId);
  assert.equal(JSON.stringify(root), before);
  delete root.drilldown;
  assert.strictEqual(resolveDrilldown(root).map, root);
});
test('invalid parent bindings, cycles, ownership escapes and child contents are rejected', () => {
  const cases: Array<[string, (map: ReturnType<typeof fixture>) => void]> = [
    ['drilldown/stale-parent', map => { present(map.drilldown?.[0]).parent.revision++; }],
    ['drilldown/parent', map => { present(map.drilldown?.[0]).parent.moduleId = 'missing'; }],
    ['drilldown/leaf', map => { present(map.modules.find(item => item.id === 'web')).detailStatus = 'leaf'; }],
    ['drilldown/ownership', map => { present(present(map.drilldown?.[0]).map.modules[0]).ownership = [{ kind: 'directory', path: 'src/web-other' }]; }],
    ['drilldown/duplicate-map', map => { present(map.drilldown?.[1]).map.mapId = map.mapId; }],
    ['drilldown/duplicate-child', map => { present(map.drilldown?.[1]).parent = { ...present(map.drilldown?.[0]).parent }; }],
    ['drilldown/project', map => { present(map.drilldown?.[0]).map.project.id = 'different'; }],
    ['map/unknown-endpoint', map => { present(map.drilldown?.[0]).map.relationships.push({ ...present(map.relationships[0]), from: 'missing' }); }],
    ['drilldown/disconnected', map => { present(map.drilldown?.[0]).parent.mapId = 'checkout-detail'; present(map.drilldown?.[0]).parent.moduleId = 'checkout-form'; present(map.drilldown?.[0]).parent.revision = 1; }]
  ];
  for (const [code, mutate] of cases) {
    const map = fixture(); mutate(map);
    const result = validate(map);
    assert.equal(result.ok, false, code);
    assert.ok(result.errors.some(item => item.code === code), JSON.stringify(result.errors));
  }
});

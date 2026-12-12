import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, projectHash } from '../js/core/router.js';

test('project routes parse, section anchors do not', () => {
    assert.deepEqual(parseRoute('#/projects/fuse-gambit'), { name: 'project', id: 'fuse-gambit' });
    assert.equal(parseRoute('#projects'), null);
    assert.equal(parseRoute(''), null);
    assert.equal(parseRoute('#/projects/'), null);
    assert.equal(parseRoute('#/projects/a/b'), null);
});

test('projectHash and parseRoute round-trip', () => {
    for (const id of ['a-cube', 'with space', 'ünï']) {
        assert.equal(parseRoute(projectHash(id)).id, id);
    }
});

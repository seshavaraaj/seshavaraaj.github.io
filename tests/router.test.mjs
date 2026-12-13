import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, projectHash, isSectionHash, CV_HASH } from '../js/core/router.js';

test('project routes parse, section anchors do not', () => {
    assert.deepEqual(parseRoute('#/projects/fuse-gambit'), { name: 'project', id: 'fuse-gambit' });
    assert.equal(parseRoute('#projects'), null);
    assert.equal(parseRoute(''), null);
    assert.equal(parseRoute('#/projects/'), null);
    assert.equal(parseRoute('#/projects/a/b'), null);
});

test('the CV route parses, near misses do not', () => {
    assert.deepEqual(parseRoute(CV_HASH), { name: 'cv' });
    assert.deepEqual(parseRoute('#/cv'), { name: 'cv' });
    assert.equal(parseRoute('#cv'), null);
    assert.equal(parseRoute('#/cv/'), null);
    assert.equal(parseRoute('#/cv/x'), null);
    assert.equal(isSectionHash(CV_HASH), false);
});

test('projectHash and parseRoute round-trip', () => {
    for (const id of ['a-cube', 'with space', 'ünï']) {
        assert.equal(parseRoute(projectHash(id)).id, id);
    }
});

test('isSectionHash accepts plain section anchors only', () => {
    assert.equal(isSectionHash('#projects'), true);
    assert.equal(isSectionHash('#contact'), true);
    assert.equal(isSectionHash('#/projects/x'), false);
    assert.equal(isSectionHash(''), false);
    assert.equal(isSectionHash('#'), false);
    assert.equal(isSectionHash('#a b'), false);
    assert.equal(isSectionHash(undefined), false);
});

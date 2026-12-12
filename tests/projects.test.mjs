import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupByCategory, findProject, projectImages, coverImage } from '../js/core/projects.js';
import { assetUrl } from '../js/core/paths.js';

const data = {
    categories: [{ id: 'games', label: 'Games' }, { id: 'tools', label: 'Tools' }],
    projects: [
        { id: 'a', category: 'games', title: 'A', thumbnail: 't.png', images: ['1.png', 't.png'] },
        { id: 'b', category: 'games', title: 'B', images: ['2.png'] },
        { id: 'c', category: 'other', title: 'C' }
    ]
};

test('groupByCategory keeps category and project order, empty categories included', () => {
    const groups = groupByCategory(data);
    assert.deepEqual(groups.map(g => g.id), ['games', 'tools']);
    assert.deepEqual(groups[0].projects.map(p => p.id), ['a', 'b']);
    assert.deepEqual(groups[1].projects, []);
});

test('findProject returns the project or null', () => {
    assert.equal(findProject(data, 'b').title, 'B');
    assert.equal(findProject(data, 'zzz'), null);
});

test('projectImages puts the thumbnail first without duplicates', () => {
    assert.deepEqual(projectImages(data.projects[0]), ['t.png', '1.png']);
    assert.deepEqual(projectImages(data.projects[2]), []);
});

test('coverImage falls back to the first screenshot', () => {
    assert.equal(coverImage(data.projects[0]), 't.png');
    assert.equal(coverImage(data.projects[1]), '2.png');
    assert.equal(coverImage(data.projects[2]), '');
});

test('assetUrl makes repo paths root-relative and leaves URLs alone', () => {
    assert.equal(assetUrl('data/a b.pdf'), '/data/a%20b.pdf');
    assert.equal(assetUrl('/x.png'), '/x.png');
    assert.equal(assetUrl('https://example.com/x'), 'https://example.com/x');
    assert.equal(assetUrl(''), '');
});

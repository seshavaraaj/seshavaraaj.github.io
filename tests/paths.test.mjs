import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assetUrl, imagePath, imageUrl } from '../js/core/paths.js';

test('imagePath names the WebP copies of raster images', () => {
    assert.equal(imagePath('data/Images/a/shot.png'), 'data/Images/a/shot.webp');
    assert.equal(imagePath('data/Images/a/shot.JPG', 'thumb'), 'data/Images/a/shot.thumb.webp');
    assert.equal(imagePath('data/Images/a/photo.jpeg', 'full'), 'data/Images/a/photo.webp');
});

test('imagePath leaves other paths alone', () => {
    assert.equal(imagePath('assets/favicon.svg'), 'assets/favicon.svg');
    assert.equal(imagePath('https://example.com/a.png'), 'https://example.com/a.png');
    assert.equal(imagePath(''), '');
});

test('imageUrl is the root-relative URL of the copy', () => {
    assert.equal(imageUrl('data/Images/my game/shot.png'), '/data/Images/my%20game/shot.webp');
    assert.equal(assetUrl('data/x.png'), '/data/x.png');
});

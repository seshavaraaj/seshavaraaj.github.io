import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitScale, pixelRatio } from '../js/core/pdf.js';

test('fitScale fills the box width', () => {
    assert.equal(fitScale(600, 300, 2), 0.5);
    assert.equal(fitScale(600, 900, 2), 1.5);
});

test('fitScale never goes past maxScale', () => {
    assert.equal(fitScale(600, 3000, 2), 2);
});

test('fitScale falls back to 1 for sizes it cannot use', () => {
    assert.equal(fitScale(0, 300, 2), 1);
    assert.equal(fitScale(600, 0, 2), 1);
    assert.equal(fitScale(NaN, 300, 2), 1);
});

test('pixelRatio stays between 1 and the cap', () => {
    assert.equal(pixelRatio(2, 3), 2);
    assert.equal(pixelRatio(4, 3), 3);
    assert.equal(pixelRatio(0.5, 3), 1);
    assert.equal(pixelRatio(undefined, 3), 1);
});

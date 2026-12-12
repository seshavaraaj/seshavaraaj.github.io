import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, noise1D, noise2D } from '../js/lib/random.js';

test('mulberry32 repeats for the same seed and stays in [0, 1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
        const value = a();
        assert.equal(value, b());
        assert.ok(value >= 0 && value < 1);
    }
});

test('different seeds give different sequences', () => {
    assert.notEqual(mulberry32(1)(), mulberry32(2)());
});

test('noise is smooth, deterministic and in [0, 1]', () => {
    const n = noise1D(7);
    const m = noise2D(7);
    for (let x = 0; x < 10; x += 0.1) {
        assert.ok(n(x) >= 0 && n(x) <= 1);
        assert.ok(Math.abs(n(x) - n(x + 0.001)) < 0.01);
        assert.equal(m(x, x / 2), noise2D(7)(x, x / 2));
    }
});

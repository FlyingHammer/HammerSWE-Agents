'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const increment = require('./product.js');
for (const [name, input, expected] of [
  ['positive integer', 1, 2],
  ['zero', 0, 1],
  ['negative integer', -1, 0],
  ['lowest supported input', Number.MIN_SAFE_INTEGER, -9007199254740990],
  ['highest supported input', 9007199254740990, Number.MAX_SAFE_INTEGER]
]) {
  test(`AC1: increments ${name}`, () => assert.equal(increment(input), expected));
}
test('AC1: repeated calls are deterministic and independent', () => {
  assert.deepEqual([increment(17), increment(-17), increment(17), increment(-17)], [18, -16, 18, -16]);
});

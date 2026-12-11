import test from 'node:test';
import assert from 'node:assert/strict';
import { breakParts } from '../src/data/breakable.mjs';

test('a long node breaks after its separators, a short word and the spaces between words stay', () => {
  assert.deepEqual(breakParts('waves.boosters.admin and waves.boosters.admin.grant'), ['waves.', 'boosters.', 'admin ', 'and ', 'waves.', 'boosters.', 'admin.', 'grant']);
  assert.deepEqual(breakParts('/currency rollback player'), ['/currency ', 'rollback ', 'player']);
  assert.deepEqual(breakParts('max-age-days'), ['max-age-days']);
  assert.deepEqual(breakParts('[baltop|pay|history]'), ['[baltop|', 'pay|', 'history]']);
  assert.equal(breakParts('aquatic.currencies.admin.audit').join(''), 'aquatic.currencies.admin.audit');
});

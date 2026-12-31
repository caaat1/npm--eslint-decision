import assert from 'node:assert/strict'
import { test } from 'node:test'

import { readRulesEntry } from './function.ts'

await test('a rule that is set gives its entry', () => {
  assert.equal(readRulesEntry({ 'no-console': 'warn' }, 'no-console'), 'warn')
})

await test('a rule that is not set gives nothing', () => {
  assert.equal(readRulesEntry({}, 'no-console'), undefined)
})

await test('a name every object inherits is not a rule', () => {
  assert.equal(readRulesEntry({}, 'constructor'), undefined)
})

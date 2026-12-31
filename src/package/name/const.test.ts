import assert from 'node:assert/strict'
import { test } from 'node:test'

import packageJson from '../../../package.json' with { type: 'json' }

import { packageName } from './const.ts'

await test('the name in the code is the package’s', () => {
  assert.equal(packageJson.name, packageName)
  assert.deepEqual(Object.keys(packageJson.bin), [packageName])
})

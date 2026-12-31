import assert from 'node:assert/strict'
import { test } from 'node:test'

import { message } from '../../../message.ts'
import type { RulesDifference } from '../../../rules/difference/type.ts'

import { formatProjectCheck } from './function.ts'

const { check: text } = message
const command = 'some-check'
const configFile = 'eslint.config.mjs'

await test('a clean check says so', () => {
  assert.equal(
    formatProjectCheck(
      {
        check: { stale: [], undecided: [], unowned: [] },
        configFile,
        files: ['a.js'],
        outgrown: [],
      },
      command
    ),
    `${text.head({ command, configFile, count: 1 })}\n${text.clean}\n`
  )
})

await test('undecided changes group by rule and change, stale records follow', () => {
  const difference: RulesDifference = {
    actual: 'error',
    expected: 'off',
    rule: 'no-console',
  }
  assert.equal(
    formatProjectCheck(
      {
        check: {
          stale: [
            {
              decided: '2026-11-15',
              entry: 'off',
              files: ['bin/**'],
              kind: 'relaxation',
              lesson: 'x',
              reason: 'y',
              rule: 'no-alert',
            },
          ],
          undecided: [
            { difference, file: 'a.js' },
            { difference, file: 'b.js' },
          ],
          unowned: [],
        },
        configFile,
        files: ['a.js', 'b.js'],
        outgrown: [],
      },
      command
    ),
    `${text.head({ command, configFile, count: 2 })}\n` +
      `${text.undecided.title}\n` +
      `${text.undecided.change({
        actual: '"error"',
        expected: '"off"',
        files: ['a.js', 'b.js'],
        rule: 'no-console',
      })}\n` +
      `${text.stale.title}\n` +
      `${text.stale.record({
        kind: 'relaxation',
        rule: 'no-alert',
        scope: text.scope(['bin/**']),
      })}\n`
  )
})

await test('an unowned hand-over names its owner and the files', () => {
  const decision = {
    by: 'no-alert',
    decided: '2026-11-16',
    kind: 'handover',
    reason: 'one owner per concern',
    rule: 'no-console',
  } as const
  assert.equal(
    formatProjectCheck(
      {
        check: {
          stale: [],
          undecided: [],
          unowned: [
            { decision, file: 'a.js' },
            { decision, file: 'b.js' },
          ],
        },
        configFile,
        files: ['a.js', 'b.js'],
        outgrown: [],
      },
      command
    ),
    `${text.head({ command, configFile, count: 2 })}\n` +
      `${text.unowned.title}\n` +
      `${text.unowned.handover({
        by: 'no-alert',
        files: ['a.js', 'b.js'],
        rule: 'no-console',
      })}\n`
  )
})

await test('an outgrown relaxation is named with its files', () => {
  assert.equal(
    formatProjectCheck(
      {
        check: { stale: [], undecided: [], unowned: [] },
        configFile,
        files: ['a.js'],
        outgrown: [
          {
            decided: '2026-12-31',
            entry: 'off',
            files: ['a.js'],
            kind: 'relaxation',
            lesson: 'x',
            reason: 'y',
            rule: 'no-alert',
          },
        ],
      },
      command
    ),
    `${text.head({ command, configFile, count: 1 })}\n` +
      `${text.outgrown.title}\n` +
      `${text.outgrown.record({
        kind: 'relaxation',
        rule: 'no-alert',
        scope: text.scope(['a.js']),
      })}\n`
  )
})

import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import { message } from '../../../message.ts'
import { formatProjectDisable } from '../format/function.ts'

import { listProjectDisable } from './function.ts'

const { disable: text } = message
const joined = 'reported, then confirmed'

const source =
  '// eslint-disable-next-line no-console -- the CLI reports\n' +
  'console.log(1)\n' +
  "const text = '// eslint-disable-next-line no-alert -- in a string'\n" +
  '/* eslint-disable-next-line no-console, no-alert --\n' +
  '   reported, then\n' +
  '   confirmed */\n' +
  'console.log(text)\n'

await test('lists every next-line disable a parser finds, strings aside', async () => {
  const cwd = await mkdtemp(path.join(tmpdir(), 'eslint-decision-disable-'))
  await mkdir(path.join(cwd, 'src'))
  await Promise.all([
    writeFile(path.join(cwd, 'eslint.config.mjs'), 'export default [{}]\n'),
    writeFile(path.join(cwd, 'src/a.js'), source),
  ])
  const list = await listProjectDisable({ cwd, files: ['src/a.js'] })
  assert.deepEqual(list, [
    {
      file: 'src/a.js',
      line: 1,
      reason: 'the CLI reports',
      rule: ['no-console'],
    },
    {
      file: 'src/a.js',
      line: 4,
      reason: joined,
      rule: ['no-console', 'no-alert'],
    },
  ])
  assert.equal(
    formatProjectDisable(list),
    [
      text.head(2),
      text.rule({ count: 1, rule: 'no-alert' }),
      text.place({ file: 'src/a.js', line: 4, reason: joined }),
      text.rule({ count: 2, rule: 'no-console' }),
      text.place({ file: 'src/a.js', line: 1, reason: 'the CLI reports' }),
      text.place({ file: 'src/a.js', line: 4, reason: joined }),
      '',
    ].join('\n')
  )
})

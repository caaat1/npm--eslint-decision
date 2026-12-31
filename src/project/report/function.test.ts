import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import { message } from '../../message.ts'
import { packageName } from '../../package/name/const.ts'

import { reportProject } from './function.ts'

const { check, disable } = message
const { href: buildUrl } = new URL('../build/function.ts', import.meta.url)

async function makeProject(
  exportName: string,
  extra: string
): Promise<Readonly<{ configFile: string; cwd: string }>> {
  const cwd = await mkdtemp(path.join(tmpdir(), 'eslint-decision-report-'))
  const configFile = path.join(cwd, 'eslint.config.mjs')
  await writeFile(
    configFile,
    `import { buildProject } from '${buildUrl}'\n` +
      `export const ${exportName} = buildProject({ decision: [], layer: [] })\n` +
      `export default [...${exportName}.config, { rules: {} }${extra}]\n`
  )
  return { configFile, cwd }
}

await test('a clean project passes, under the package’s own names', async () => {
  const { configFile, cwd } = await makeProject('project', '')
  assert.deepEqual(await reportProject({ cwd }), {
    isPassed: true,
    text: [
      check.head({ command: packageName, configFile, count: 1 }),
      check.clean,
      disable.none,
      '',
    ].join('\n'),
  })
})

await test('another tool can put its own command and export name on it', async () => {
  const { configFile, cwd } = await makeProject('house', '')
  const { isPassed, text } = await reportProject({
    command: 'house-check',
    cwd,
    exportName: 'house',
  })
  const head = check.head({ command: 'house-check', configFile, count: 1 })
  assert.equal(isPassed, true)
  assert.equal(text.startsWith(head), true)
})

await test('a finding fails the report', async () => {
  const { cwd } = await makeProject(
    'project',
    ", { rules: { 'no-alert': 'error' } }"
  )
  const { isPassed, text } = await reportProject({ cwd })
  assert.equal(isPassed, false)
  assert.equal(text.includes(check.undecided.title), true)
})

await test('a config without the named export is refused by that name', async () => {
  const { cwd } = await makeProject('project', '')
  await assert.rejects(
    reportProject({ cwd, exportName: 'house' }),
    /exports no `house`/v
  )
})

import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import { checkProject } from './function.ts'

const { href: buildUrl } = new URL('../build/function.ts', import.meta.url)
const baseline =
  "{ rules: { 'max-params': ['error', { max: 1 }], 'no-console': 'error' } }"

function relax(file: string): string {
  return (
    '{\n' +
    "    decided: '2026-11-15',\n" +
    "    entry: 'off',\n" +
    `    files: ['${file}'],\n` +
    "    kind: 'relaxation',\n" +
    "    lesson: 'stdout is the interface of a CLI',\n" +
    "    reason: 'tool scripts report through the console',\n" +
    "    rule: 'no-console',\n" +
    '  }'
  )
}

const head =
  `import { buildProject } from '${buildUrl}'\n` +
  'export const project = buildProject({\n' +
  `  layer: [{ baseline: [${baseline}], decision: [] }],\n` +
  `  decision: [${relax('tool/**')}],\n` +
  '})\n'

async function makeProject(
  config: string,
  configName = 'eslint.config.mjs'
): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), 'eslint-decision-project-'))
  await mkdir(path.join(root, 'src'))
  await mkdir(path.join(root, 'tool'))
  await Promise.all([
    writeFile(path.join(root, configName), config),
    writeFile(path.join(root, 'src/a.js'), 'export const a = 1\n'),
    writeFile(path.join(root, 'tool/b.js'), 'export const b = 1\n'),
  ])
  return root
}

await test('a project exporting its built config passes', async () => {
  const root = await makeProject(`${head}export default project.config\n`)
  const { check, files } = await checkProject(root)
  assert.deepEqual(check, { stale: [], undecided: [], unowned: [] })
  assert.deepEqual(files, ['eslint.config.mjs', 'src/a.js', 'tool/b.js'])
})

await test('a rule changed past the built config is undecided', async () => {
  const root = await makeProject(
    `${head}export default [\n` +
      '  ...project.config,\n' +
      "  { rules: { 'no-alert': 'error' } },\n" +
      ']\n'
  )
  const { check } = await checkProject(root)
  assert.deepEqual(
    check.undecided.map(({ difference, file }) => [file, difference.rule]),
    [
      ['eslint.config.mjs', 'no-alert'],
      ['src/a.js', 'no-alert'],
      ['tool/b.js', 'no-alert'],
    ]
  )
})

await test('only the project’s own decisions can be stale', async () => {
  const root = await makeProject(
    `import { buildProject } from '${buildUrl}'\n` +
      'export const project = buildProject({\n' +
      `  layer: [{ baseline: [${baseline}], ` +
      `decision: [${relax('shared/**')}] }],\n` +
      `  decision: [${relax('docs/**')}],\n` +
      '})\n' +
      'export default project.config\n'
  )
  const { check } = await checkProject(root)
  assert.deepEqual(
    check.stale.map(({ files, rule }) => [rule, files]),
    [['no-console', ['docs/**']]]
  )
})

await test('a TypeScript config loads with no flag set by the caller', async () => {
  const root = await makeProject(
    `${head}const config: unknown[] = [...project.config]\nexport default config\n`,
    'eslint.config.ts'
  )
  const { check, configFile } = await checkProject(root)
  assert.deepEqual(check, { stale: [], undecided: [], unowned: [] })
  assert.equal(path.basename(configFile), 'eslint.config.ts')
})

await test('an ignored folder is left unread, its own ESLint config too', async () => {
  const root = await makeProject(
    `${head}export default [{ ignores: ['vendor/'] }, ...project.config]\n`
  )
  const vendor = path.join(root, 'vendor/tool')
  await mkdir(vendor, { recursive: true })
  await Promise.all([
    writeFile(
      path.join(vendor, 'eslint.config.mjs'),
      "import 'missing-package'\nexport default []\n"
    ),
    writeFile(path.join(vendor, 'c.js'), 'export const c = 1\n'),
  ])
  const { check, files } = await checkProject(root)
  assert.deepEqual(check, { stale: [], undecided: [], unowned: [] })
  assert.deepEqual(files, ['eslint.config.mjs', 'src/a.js', 'tool/b.js'])
})

await test('a config without the named export is refused', async () => {
  const root = await makeProject('export default []\n')
  await assert.rejects(checkProject(root), /exports no `project`/v)
})

await test('a relaxation the code has outgrown is found', async () => {
  const root = await makeProject(`${head}export default project.config\n`)
  const before = await checkProject(root)
  assert.deepEqual(
    before.outgrown.map(({ files }) => files),
    [['tool/**']]
  )
  await writeFile(path.join(root, 'tool/b.js'), 'console.log(1)\n')
  const after = await checkProject(root)
  assert.deepEqual(after.outgrown, [])
})

await test('a stale record is not called outgrown too', async () => {
  const root = await makeProject(
    `${head.replace('tool/**', 'gone/**')}export default project.config\n`
  )
  const { check, outgrown } = await checkProject(root)
  assert.equal(check.stale.length, 1)
  assert.deepEqual(outgrown, [])
})

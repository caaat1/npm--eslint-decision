import type { Linter } from 'eslint'
import {
  type Project,
  buildLayerList,
  buildProject,
  extendRuleEntry,
  pluginNNamespace,
  pluginTypescriptEslintFile,
  pluginTypescriptEslintLayer,
} from '@fibber/eslint-config-taut'

import packageJson from './package.json' with { type: 'json' }

const ruleReadonly = '@typescript-eslint/prefer-readonly-parameter-types'
const readonlyRecord = pluginTypescriptEslintLayer.decision.find(
  (decision) => decision.rule === ruleReadonly
)
if (readonlyRecord?.kind !== 'relaxation') {
  throw new Error(`${ruleReadonly}: no relaxation in the TypeScript layer`)
}

const taut: Project = buildProject({
  decision: [
    {
      decided: '2026-12-31',
      entry: extendRuleEntry(readonlyRecord.entry, {
        allow: [
          {
            from: 'package',
            name: ['Config', 'ESLint', 'Options', 'RuleEntry'],
            package: 'eslint',
          },
        ],
      }),
      files: [...pluginTypescriptEslintFile],
      kind: 'relaxation',
      lesson: 'readonly can reach only as deep as the types the code owns',
      reason:
        'ESLint’s own types are mutable, and the package hands them to ' +
        'ESLint, which expects them so; no shorter list of them passes',
      rule: ruleReadonly,
    },
    {
      decided: '2026-12-31',
      entry: 'off',
      files: ['src/project/read/function.ts'],
      kind: 'relaxation',
      lesson: 'a module whose job is to load by path cannot name it ahead',
      reason: 'the check loads the project’s config from the path it is given',
      rule: 'import-x/no-dynamic-require',
    },
  ],
  layer: buildLayerList({ engines: packageJson.engines.node }),
})

const config: Linter.Config[] = [
  {
    ignores: [
      'dist/',
      'stats/general/data/',
      'stats/general/graph/',
      'stats/general/latest.md',
    ],
  },
  ...taut.config,
  {
    name: 'eslint-decision/bin',
    settings: {
      [pluginNNamespace]: {
        convertPath: [
          {
            exclude: ['src/**/*.test.ts'],
            include: ['src/**/*.ts'],
            replace: [String.raw`^src/(.+)\.ts$`, 'dist/$1.js'],
          },
        ],
      },
    },
  },
]

export { taut }
export default config

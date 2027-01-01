# eslint-decision

Every ESLint config collects exceptions: a rule turned off here, a limit
raised there. A year later nobody knows which were chosen, which worked
around something long gone, and which are safe to delete.

eslint-decision turns each exception into a record with a date and a
reason, and fails the build when the config and its records disagree.

```js
{
  kind: 'relaxation',
  rule: 'no-console',
  entry: 'off',
  files: ['src/cli.js'],
  decided: '2026-12-31',
  reason: 'a command-line tool prints to the terminal',
  lesson: 'printing belongs in one file; the rest returns text',
}
```

It brings no rules of its own. You choose the baseline: ESLint's
recommended rules, every rule there is, or a config you already share.

The story behind it:
[Your ESLint config is full of decisions nobody remembers](https://dev.to/caaat1/your-eslint-config-is-full-of-decisions-nobody-remembers-30n9).

## Setup

```sh
npm install --save-dev eslint-decision eslint @eslint/js
```

Write `eslint.config.js`:

```js
import js from '@eslint/js'
import { buildProject } from 'eslint-decision'

const project = buildProject({
  layer: [{ baseline: [js.configs.all], decision: [] }],
  decision: [
    {
      kind: 'relaxation',
      rule: 'no-console',
      entry: 'off',
      files: ['src/cli.js'],
      decided: '2026-12-31',
      reason: 'a command-line tool prints to the terminal',
      lesson: 'printing belongs in one file; the rest returns text',
    },
    {
      kind: 'measure',
      rule: 'max-lines',
      options: [{ max: 200 }],
      decided: '2026-12-31',
      reason: 'a longer file here has always held two subjects',
    },
  ],
})

export { project }
export default [...project.config]
```

`project.config` is an ordinary flat config, so ESLint, editors and CI use
it as they would any other. The named `project` export is for the check.

## The check

```sh
npx eslint-decision
```

Suppose `src/cli.js` has been renamed, and someone has added
`{ rules: { eqeqeq: 'off' } }` to the end of the config:

```text
undecided:
  eqeqeq: expected [2,"always"], found [0,"always"] in 2 file(s): eslint.config.js, src/main.js
stale:
  relaxation of no-console (src/cli.js): changes nothing
inline disables: none
```

The check exits with an error when it finds any of these:

- **Undecided:** a file's rules differ from what the baseline and the
  records say. Somebody changed the config without recording it.
- **Stale:** removing one of the project's records would change no file's
  rules. Its files have moved, or something else already sets the rule the
  same way.
- **Outgrown:** a relaxation is no longer needed. With it removed, its rule
  reports nothing in the files it covers.
- **Unowned:** a rule was turned off because another rule covers it, but
  that other rule is off too.

It also lists every `eslint-disable-next-line` comment with its reason.
The list is for information and never fails the check.

### What it doesn't check

Only relaxations are compared with the code. Each is judged as a whole: one
that covers ten files and is still needed in a single file counts as needed.

ESLint covers two neighbouring cases itself: `reportUnusedDisableDirectives`
finds unused disable comments, and bulk suppressions track existing
violations while you adopt a rule.

## Kinds of decision

In a plain config, turning a rule off and choosing between two equal styles
look the same. Here the kind says which one it was:

| Kind         | Use it when                                   | Besides `rule`              |
| ------------ | --------------------------------------------- | --------------------------- |
| `relaxation` | the rule asks too much here                   | `entry`, `reason`, `lesson` |
| `tightening` | the baseline asks too little                  | `entry`, `reason`, `lesson` |
| `handover`   | another rule does this one's job              | `by`, `reason`              |
| `measure`    | the rule needs a size limit                   | `options`, `reason`         |
| `policy`     | the rule needs a list only your project knows | `options`, `reason`         |
| `convention` | the rule offers several equally good styles   | `options`                   |

Every kind takes an optional `files` list of globs. All need a `decided`
date except `convention`, where the date and reason are optional. The
`lesson` is what the rule taught you before you relaxed or tightened it.

The records are typed: in an `eslint.config.ts`, a relaxation without a
reason is a type error.

An `entry` replaces the rule's whole setting. To loosen one option and keep
the rest, extend the setting you start from:

```js
import { extendRuleEntry } from 'eslint-decision'

const entry = extendRuleEntry(['error', { max: 3, skip: true }], { max: 5 })
```

## Layers

A layer is a baseline and the decisions taken on it. Give each plugin its
own, and an exception sits next to the rules it concerns:

```js
const layer = [
  { baseline: [js.configs.all], decision: coreDecision },
  { baseline: [unicorn.configs.all], decision: unicornDecision },
]
```

Order matters, as it does in any flat config: a later layer can overrule an
earlier one, and the project's own decisions come last. Layers are plain
data, so a team can publish its own and let each project record only where
it differs. Stale records are reported for the project's own decisions,
not for those inside a shared layer.

## Building on it

A shared config can bring its own command, so its users never see this
package's names. `reportProject` runs the check and returns its text:

```js
import { reportProject } from 'eslint-decision'

const { isPassed, text } = await reportProject({
  command: 'house-check',
  cwd: process.cwd(),
  exportName: 'house',
})
```

`checkProject` returns the findings as data instead. To test a layer before
publishing it, `checkDecision` runs the same comparison on ESLint options you
pass in, with no config file.

## Requirements

- Node `^22.22.2 || ^24.15.0 || >=26.0.0`
- ESLint `^10.15.0`, with a flat config

## License

Apache-2.0

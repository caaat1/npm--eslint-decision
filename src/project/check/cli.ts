#!/usr/bin/env node

import { reportProject } from '../report/function.ts'

const { isPassed, text } = await reportProject({ cwd: process.cwd() })
process.stdout.write(text)
if (!isPassed) {
  process.exitCode = 1
}

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseEnv } from 'node:util'

const local = existsSync('.env.local') ? parseEnv(readFileSync('.env.local', 'utf8')) : {}
export const engineSource = process.env.GALACEAN_ENGINE || local.GALACEAN_ENGINE || 'npm'

// The engine workspace uses pnpm workspace:* dependencies. Resolve every
// entry, including the ones imported by the engine itself, from the same tree.
export function engineFiles(source = engineSource, entry = 'module') {
  if (source === 'npm') return {}
  const files = {}
  for (const part of ['core', 'math', 'rhi-webgl']) {
    const file = resolve(source, 'packages', part, 'dist', entry + '.js')
    if (!existsSync(file)) throw new Error(`缺少 ${file}，请检查 GALACEAN_ENGINE 并在引擎目录执行 pnpm run b:module`)
    files['@galacean/engine-' + part] = file
  }
  return files
}

import * as modules from 'node:module'
import { engineSource } from '../scripts/galacean.js'

// Node's test runner doesn't read Vite aliases.
if (engineSource !== 'npm') {
  if (modules.registerHooks) modules.registerHooks(await import('./engine-loader.js'))
  else modules.register('./engine-loader.js', import.meta.url) // Node 22.12–22.14
}

import { pathToFileURL } from 'node:url'
import { engineFiles } from '../scripts/galacean.js'

const files = engineFiles(undefined, 'main')
export function resolve(specifier, context, nextResolve) {
  if (Object.hasOwn(files, specifier)) return { url: pathToFileURL(files[specifier]).href, shortCircuit: true }
  return nextResolve(specifier, context)
}

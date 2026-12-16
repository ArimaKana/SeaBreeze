import { homelyModel } from './homely.js'
import { cabin, cabinModel } from './cabin.js'
import { teahouse, teahouseModel } from './teahouse.js'
import { rose, roseModel } from './rose.js'
import { starry, starryModel } from './starry.js'
import { camp, campModel } from './camp.js'
import { sweet, sweetModel } from './sweet.js'
import { greenhouse, greenhouseModel } from './greenhouse.js'
import { hearth, hearthModel } from './hearth.js'

// Every set lives in its own file; anything unclaimed belongs to the original one.
const themed = [
  [cabin, cabinModel],
  [teahouse, teahouseModel],
  [rose, roseModel],
  [starry, starryModel],
  [camp, campModel],
  [sweet, sweetModel],
  [greenhouse, greenhouseModel],
  [hearth, hearthModel],
]
export function furnitureModel(p, id) {
  for (const [ids, model] of themed) if (ids.has(id)) return model(p, id)
  homelyModel(p, id)
}

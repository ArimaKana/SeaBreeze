const midnight = '#36386e'
const fabric = [
  '#fff0cc', '#ffd455', '#f07f48', '#db5157', '#ee95ad', '#8b80c9', '#4689c1', '#42b197', '#604032',
  midnight, '#a63d53', '#cff2e6', '#f7fbff',
]
const denim = [
  '#ffedc8', '#c88d54', '#914b39', '#d94862', '#856bac', '#39899a', '#455d8e', '#578354', '#ffdf9d',
  '#f294a9', '#51ae9d', midnight, '#ffbf36',
]
const leather = [
  '#ffe6b8', '#ffbb37', '#d67a3f', '#a64e32', '#df4f47', '#ed90aa', '#397e86', '#3b485d', '#59322f', midnight,
  '#f4f8fc', '#c48a52',
]
export const wearColors = { topColor: fabric, bottomColor: denim, shoesColor: leather, bagColor: leather }
export const SEASONS = ['春', '夏', '秋', '冬']

function ensemble(top, t, bottom, b, shoes, s, bag, k) {
  return {
    top,
    topColor: fabric[t],
    bottom,
    bottomColor: denim[b],
    shoes,
    shoesColor: leather[s],
    bag,
    bagColor: leather[k],
  }
}
export const outfits = {
  sakura: ensemble('bolero', 4, 'sakura', 9, 'flats', 5, 'wicker', 11),
  sunshine: ensemble('sundress', 12, 'breeze', 5, 'sandals', 11, 'shell', 0),
  maple: ensemble('trench', 2, 'corduroy', 1, 'loafer', 8, 'school', 3),
  snowfall: ensemble('coat', 10, 'winter', 11, 'snowboots', 10, 'bear', 2),
  cafe: ensemble('polo', 8, 'apron', 8, 'strap', 3, 'none', 0),
  orchard: ensemble('tee', 1, 'bib', 5, 'lace', 3, 'school', 2),
  coast: ensemble('sailor', 0, 'skirt', 6, 'strap', 4, 'none', 0),
  berry: ensemble('hoodie', 4, 'skirt', 3, 'strap', 5, 'bunny', 5),
  forest: ensemble('jacket', 7, 'pants', 1, 'boots', 3, 'hike', 7),
  tide: ensemble('stripe', 6, 'shorts', 0, 'sneaker', 6, 'none', 0),
  drizzle: ensemble('jacket', 1, 'shorts', 7, 'boots', 1, 'frog', 6),
  grape: ensemble('hoodie', 5, 'pants', 6, 'sneaker', 7, 'hike', 2),
  park: ensemble('daisy', 2, 'bib', 2, 'lace', 0, 'school', 4),
  peach: ensemble('ribbon', 4, 'tiers', 9, 'flats', 5, 'none', 0),
  porcelain: ensemble('wrap', 11, 'blossom', 10, 'flats', 0, 'none', 0),
  nocturne: ensemble('moon', 9, 'gala', 11, 'flats', 9, 'none', 0),
  tea: ensemble('cardigan', 10, 'plaid', 2, 'loafer', 8, 'school', 8),
  buttercup: ensemble('petal', 1, 'field', 12, 'strap', 3, 'none', 0),
  cherry: ensemble('cherries', 0, 'bloomers', 6, 'sneaker', 4, 'none', 0),
}

export const outfitSeason = {
  sakura: '春',
  peach: '春',
  buttercup: '春',
  porcelain: '春',
  orchard: '春',
  sunshine: '夏',
  coast: '夏',
  tide: '夏',
  cherry: '夏',
  drizzle: '夏',
  maple: '秋',
  tea: '秋',
  park: '秋',
  cafe: '秋',
  forest: '秋',
  snowfall: '冬',
  nocturne: '冬',
  berry: '冬',
  grape: '冬',
}

export const outfitGroups = [
  {
    id: 'set',
    name: '套装',
    choices: {
      sakura: '樱风踏青',
      sunshine: '盛夏海滩',
      maple: '枫叶茶会',
      snowfall: '暖雪绒绒',
      cafe: '咖啡时光',
      peach: '蜜桃千层',
      porcelain: '青瓷花信',
      nocturne: '星夜舞会',
      tea: '红茶学院',
      buttercup: '向阳花田',
      cherry: '樱桃苏打',
      orchard: '柚子果园',
      coast: '海风水手',
      berry: '莓果兔兔',
      forest: '森林远足',
      tide: '蓝白浪花',
      drizzle: '雨后小蛙',
      grape: '葡萄汽水',
      park: '秋日野餐',
    },
  },
  {
    id: 'top',
    name: '上装',
    color: 'topColor',
    label: '上装颜色',
    choices: {
      bolero: '樱花罩衫',
      sundress: '夏日荷叶衫',
      trench: '秋风斗篷',
      coat: '毛领大衣',
      polo: '翻领衬衫',
      ribbon: '缎带衬衫',
      wrap: '交领短衫',
      moon: '月牙披肩',
      cardigan: '学院开衫',
      petal: '花瓣领衫',
      cherries: '樱桃毛衣',
      tee: '短袖衫',
      stripe: '条纹衫',
      daisy: '雏菊衫',
      sailor: '水手服',
      hoodie: '连帽衫',
      jacket: '风衣',
    },
  },
  {
    id: 'bottom',
    name: '下装',
    color: 'bottomColor',
    label: '下装颜色',
    choices: {
      sakura: '落樱纱裙',
      breeze: '海浪长裙',
      corduroy: '枫叶伞裙',
      winter: '雪花冬裙',
      apron: '咖啡围裙',
      tiers: '蛋糕裙',
      blossom: '折枝长裙',
      gala: '星轨礼裙',
      plaid: '格纹短裙',
      field: '碎花伞裙',
      bloomers: '灯笼短裤',
      bib: '背带裤',
      shorts: '卷边短裤',
      pants: '长裤',
      skirt: '百褶裙',
    },
  },
  {
    id: 'shoes',
    name: '鞋子',
    color: 'shoesColor',
    label: '鞋子颜色',
    choices: {
      sandals: '编织凉鞋',
      snowboots: '雪地靴',
      flats: '蝴蝶结鞋',
      loafer: '乐福鞋',
      lace: '系带鞋',
      boots: '雨靴',
      strap: '搭扣鞋',
      sneaker: '运动鞋',
    },
  },
  {
    id: 'bag',
    name: '背包',
    color: 'bagColor',
    label: '背包颜色',
    choices: {
      none: '不背包',
      wicker: '野餐藤篮',
      shell: '贝壳小包',
      bear: '小熊绒包',
      school: '小书包',
      hike: '旅行包',
      bunny: '兔兔包',
      frog: '青蛙包',
    },
  },
]

export const accessoryGroup = {
  id: 'extra',
  name: '装饰',
  choices: {
    none: '无装饰',
    sakuraPin: '樱花发夹',
    sunglasses: '海滩墨镜',
    beret: '秋日贝雷',
    beanie: '绒球毛帽',
    cap: '奶油软帽',
    flower: '雏菊',
    hat: '草帽',
    glasses: '圆眼镜',
    freckles: '雀斑',
    bow: '蝴蝶结',
  },
}
export const wearGroups = [...outfitGroups, accessoryGroup]

export function outfitKeysForSeason(season) {
  const keys = Object.keys(outfitGroups[0].choices)
  return season && SEASONS.includes(season) ? keys.filter((id) => outfitSeason[id] === season) : keys
}
export function currentOutfit(look) {
  return Object.keys(outfits).find((id) =>
    Object.entries(outfits[id]).every(
      ([field, value]) => (field === 'bagColor' && look.bag === 'none') || look[field] === value,
    ),
  )
}
export function randomOutfit(look, season = '') {
  const pool = outfitKeysForSeason(season)
  const choices = pool.filter((id) => id !== currentOutfit(look))
  const list = choices.length ? choices : pool
  return outfits[list[Math.floor(Math.random() * list.length)]]
}

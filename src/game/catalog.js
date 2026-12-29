export const tools = [
  ['hand', '空手', '摇树、采花、收获作物、捡贝壳或进屋'],
  ['rod', '钓竿', '在水边抛竿，看到浮标下沉时收竿'],
  ['net', '捕虫网', '靠近飞舞的蝴蝶后挥网'],
  ['axe', '斧子', '砍三次可伐倒树木'],
  ['hammer', '锤子', '敲击岩石，收集矿物'],
  ['shovel', '铲子', '翻土、填坑或挖走树桩和植物'],
  ['can', '水壶', '给小苗浇水，缩短生长时间'],
].map(([id, name, tip]) => ({ id, name, tip }))

export const floors = {
  grass: ['草地', '#98d88f'],
  dirt: ['泥土', '#e4c09a'],
  soil: ['黑土', '#8b5e47'],
  sand: ['沙子', '#ffebc7'],
  stone: ['石板', '#b8cacf'],
  brick: ['砖块', '#c57a66'],
  fan: ['拱形瓷砖', '#a9cfc2'],
  clay: ['陶土瓷砖', '#e79366'],
  wood: ['组合木', '#c68b51'],
  oak: ['橡木地板', '#e5b478'],
  water: ['河水', '#5ac9df'],
}
export const plants = {
  apple: '苹果树',
  orange: '柑橘树',
  peach: '桃树',
  pine: '雪松',
  tulip: '郁金香',
  daisy: '白雏菊',
  poppy: '虞美人',
  sunflower: '向日葵',
  hydrangea: '绣球花',
  bush: '冬青丛',
  carrot: '胡萝卜',
  pumpkin: '南瓜',
  wheat: '小麦',
  strawberry: '草莓',
  blueberry: '蓝莓',
  tomato: '番茄',
  corn: '玉米',
  watermelon: '西瓜',
  grape: '葡萄',
}
export const trees = ['apple', 'orange', 'peach', 'pine']
export const fruit = { apple: '苹果', orange: '柑橘', peach: '蜜桃' }
export const walls = {
  fence: '白木栅栏',
  rails: '原木围栏',
  hedge: '绿篱',
  stonewall: '矮石墙',
  plaster: '奶油墙',
  panel: '护木墙',
  screen: '藤编屏风',
}
export const houseStyles = { classic: '田园木屋', river: '江南水乡', rose: '蔷薇花舍' }
export const oriental = {
  pavilion: '听雨亭',
  moonGate: '月洞门',
  bamboo: '翠竹丛',
  rockery: '太湖石',
  gardenWall: '漏窗粉墙',
  lotusBowl: '睡莲缸',
  stoneLantern: '石灯笼',
  redLantern: '宫灯架',
}
export const garden = {
  recycler: '回收箱',
  bench: '花园长椅',
  lamp: '庭院灯',
  mailbox: '小信箱',
  sign: '木路牌',
  well: '石砌水井',
  rocks: '岩石',
  stump: '树墩',
  mushroom: '蘑菇',
  fire: '篝火',
  bridge: '木栈桥',
  pot: '陶盆绿植',
}
export const tramParts = { tramTrack: '电车轨道', tramStop: '电车站' }
export const isTrack = (o) => o?.id === 'tramTrack' || o?.id === 'tramStop' || (o?.id === 'bridge' && !!o.tram)
export const isCoaster = (o) => o?.id === 'coasterStation' || o?.id === 'coasterTrack'
export const facilities = {
  carousel: '旋转木马',
  ferrisWheel: '海风摩天轮',
  teacupRide: '旋转咖啡杯',
  swing: '彩虹秋千',
  slide: '彩虹滑梯',
  seesaw: '跷跷板',
  trampoline: '弹跳蹦床',
  springHorse: '摇摇木马',
  sandbox: '海星沙坑',
  balloonCart: '气球小车',
}
export const furniture = {
  客厅: {
    sofa: '蜜瓜沙发',
    seat: '单人沙发',
    lowtable: '圆茶几',
    shelf: '藏书架',
    tv: '电视柜',
    radio: '收音机',
    gramophone: '留声机',
    lampstand: '落地灯',
    pot: '陶盆绿植',
    plantstand: '琴叶榕',
    rug: '编织圆毯',
    carpet: '条纹地毯',
  },
  卧室: {
    bed: '云朵床',
    double: '双人床',
    closet: '大衣柜',
    side: '床头柜',
    dresser: '梳妆台',
    mirror: '穿衣镜',
    lampdesk: '小夜灯',
    desk: '书桌',
    stool: '圆凳',
    bear: '布偶熊',
    clock: '座钟',
    basket: '藤篮',
  },
  餐厨: {
    table: '餐桌',
    chair: '餐椅',
    fridge: '冰箱',
    sink: '洗碗池',
    oven: '灶台',
    cupboard: '橱柜',
    bar: '吧台',
    tea: '茶具桌',
    cake: '蛋糕架',
    fruitbowl: '水果桌',
  },
  浴室: { tub: '浴缸', basin: '盥洗台', laundry: '洗衣机', wc: '马桶', rack: '浴巾架', rubber: '小黄鸭' },
}
// Each set gets one tab. The original set is grouped by room; later sets are flat.
export const sets = [
  {
    name: '海盐船舱',
    short: '船舱',
    items: {
      captainSofa: '船长沙发',
      anchorRug: '船锚地毯',
      shellShelf: '贝壳架',
      chartTable: '航海图桌',
      porthole: '舷窗镜',
      treasure: '藏宝箱',
      wheelClock: '船舵钟',
      barrelStool: '木桶凳',
      lifeRing: '救生圈',
      spyglass: '铜望远镜',
    },
  },
  {
    name: '听雨茶寮',
    short: '茶寮',
    items: {
      teaTable: '矮茶桌',
      tatami: '榻榻米',
      curioShelf: '博古架',
      teaCabinet: '茶具柜',
      bambooScreen: '竹屏风',
      cushion: '蒲团',
      teaStove: '茶炉',
      scroll: '挂轴',
      paperLantern: '纸灯笼',
    },
  },
  {
    name: '蔷薇客厅',
    short: '蔷薇',
    items: {
      roseSofa: '蔷薇沙发',
      petalRug: '花瓣地毯',
      piano: '白漆钢琴',
      velvetChair: '丝绒单人椅',
      roseTable: '蔷薇茶几',
      longClock: '落地钟',
      roseStand: '蔷薇花架',
      easel: '玫瑰画架',
      birdcage: '鸟笼架',
      laceLamp: '蕾丝台灯',
    },
  },
  {
    name: '星夜阁楼',
    short: '星夜',
    items: {
      moonBed: '星月床',
      starRug: '星空地毯',
      chartDesk: '星图桌',
      orrery: '星象仪',
      moonLamp: '月亮灯',
      starJar: '星愿瓶',
      beanBag: '懒人沙发',
      rocket: '火箭模型',
      tapestry: '星座挂毯',
      globe: '地球仪',
    },
  },
  {
    name: '松果营地',
    short: '松果',
    items: {
      tent: '帐篷',
      forestRug: '松林地毯',
      pineShelf: '松木架',
      logBench: '原木长凳',
      sleepingBag: '睡袋',
      stumpTable: '树桩茶几',
      campLantern: '营灯',
      campStove: '野营炉',
      backpack: '登山包',
      pineconeBasket: '松果篮',
    },
  },
  {
    name: '蜜糖甜品屋',
    short: '蜜糖',
    items: {
      cakeCounter: '蛋糕柜',
      dessertTable: '甜点桌',
      honeyShelf: '蜂蜜架',
      macaronTower: '马卡龙塔',
      donutRack: '甜甜圈架',
      chocFountain: '巧克力喷泉',
      cupcakeStool: '纸杯蛋糕凳',
      gumball: '糖果机',
      lollipopTree: '棒棒糖树',
      gingerbread: '姜饼屋',
    },
  },
  {
    name: '玻璃花房',
    short: '花房',
    items: {
      glasshouse: '玻璃温室',
      pottingBench: '育苗桌',
      flowerCart: '鲜花车',
      orchidStand: '兰花架',
      plantTower: '花塔',
      hangingBasket: '吊篮花架',
      succulentTable: '多肉茶几',
      terrarium: '生态瓶',
      ironChair: '铁艺椅',
      birdBath: '鸟浴盆',
    },
  },
  {
    name: '暖炉冬屋',
    short: '暖炉',
    items: {
      fireplace: '壁炉',
      hearthRug: '暖炉地毯',
      blanketChest: '毯箱',
      windowSeat: '飘窗卡座',
      rockingChair: '摇椅',
      woodStove: '柴火炉',
      logStack: '柴堆',
      knitBasket: '毛线篮',
      cocoaTable: '热可可桌',
      giftPile: '礼物堆',
    },
  },
]
export const themes = [{ name: '奶油原木', short: '原木' }, ...sets]
export const handmade = {
  mill: '向日葵风车',
  bubble: '海风泡泡机',
  chime: '松果风铃',
  juice: '橘子汽水摊',
  bait: '海盐鱼饵桶',
  nectar: '花蜜小台',
  fountain: '庭院喷泉',
  tank: '珊瑚水族箱',
  gacha: '海岛扭蛋机',
  lighthouse: '海岬灯塔',
  music: '贝壳八音盒',
  lantern: '琥珀暖灯',
}
export const craftables = { ...handmade, ...facilities }
export const rooms = [
  { name: '柚香小屋', w: 8, h: 6, roof: '#e86f59' },
  { name: '薄荷洋房', w: 11, h: 8, roof: '#429f94' },
  { name: '蓝湾别墅', w: 14, h: 10, roof: '#537fb3' },
  { name: '枫糖山庄', w: 18, h: 14, roof: '#bd5835' },
  { name: '紫藤庄园', w: 22, h: 17, roof: '#8065a9' },
  { name: '晴空双层宅邸', w: 26, h: 20, roof: '#2e83ab', loft: { w: 20, h: 16 } },
]
// Interior footprints independent of the house's outside level: each tier
// scales the room (and the loft when present), never smaller than the starter.
export const spaces = [
  { id: 'small', name: '小' },
  { id: 'medium', name: '中' },
  { id: 'large', name: '大' },
]
const spaceScale = { small: 0.5, medium: 0.75, large: 1 }
export const spaceId = (space) => (Object.hasOwn(spaceScale, space) ? space : 'large')
export function fitSpace(w, h, space = 'large') {
  const scale = spaceScale[spaceId(space)]
  return [Math.max(8, Math.ceil(w * scale)), Math.max(6, Math.ceil(h * scale))]
}
export function housePlan(level, space = 'large') {
  const room = rooms[level]
  const [w, h] = fitSpace(room.w, room.h, space)
  let loft = null
  if (room.loft) {
    const [lw, lh] = fitSpace(room.loft.w, room.loft.h, space)
    loft = { w: lw, h: lh }
  }
  return { w, h, loft }
}
export const furnitureNames = Object.assign({}, ...Object.values(furniture), ...sets.map((t) => t.items))
export const names = {
  ...tramParts,
  coasterStation: '过山车站',
  coasterTrack: '过山车轨道',
  ...plants,
  ...garden,
  ...oriental,
  ...facilities,
  ...walls,
  ...furnitureNames,
  ...handmade,
  house: '我的家',
  stairs: '楼梯',
  hole: '土坑',
}
// Every catchable species: typical length in cm, price, rarity, and for
// insects where it appears and when. Fish keep their old pool order so a rare
// catch still starts with the original rarest fish of each water.
const faunaList = [
  ['鲫鱼', 'fish', 20, 28],
  ['鲤鱼', 'fish', 42, 35],
  ['金鱼', 'fish', 11, 60],
  ['黑鲈', 'fish', 46, 42],
  ['彩虹鳟', 'fish', 54, 66],
  ['泥鳅', 'fish', 9, 24],
  ['草鱼', 'fish', 58, 38],
  ['鲶鱼', 'fish', 50, 52],
  ['锦鲤', 'fish', 72, 115, true],
  ['鳜鱼', 'fish', 38, 96, true],
  ['海鲈鱼', 'sea', 61, 34],
  ['小丑鱼', 'sea', 10, 53],
  ['比目鱼', 'sea', 49, 45],
  ['竹荚鱼', 'sea', 25, 37],
  ['鲭鱼', 'sea', 30, 32],
  ['河豚', 'sea', 18, 74],
  ['红鲷鱼', 'sea', 60, 89, true],
  ['石斑鱼', 'sea', 70, 120, true],
  ['金枪鱼', 'sea', 110, 150, true],
  ['柠檬蝶', 'butterfly', 5, 22, false, 'flower', 'day'],
  ['蓝闪蝶', 'butterfly', 12, 35, false, 'flower', 'day'],
  ['桃红蝶', 'butterfly', 7, 30, false, 'flower', 'day'],
  ['凤蝶', 'butterfly', 9.5, 48, false, 'flower', 'day'],
  ['白粉蝶', 'butterfly', 6, 26, false, 'flower', 'day'],
  ['瓢虫', 'insect', 0.8, 18, false, 'bush', 'day'],
  ['蜜蜂', 'insect', 1.6, 20, false, 'flower', 'day'],
  ['萤火虫', 'insect', 1.2, 40, false, 'water', 'night'],
  ['蜻蜓', 'insect', 7.5, 34, false, 'water', 'day'],
  ['独角仙', 'insect', 5.2, 62, false, 'tree', 'any'],
]
export const fauna = Object.fromEntries(
  faunaList.map(([name, group, size, price, rare = false, spot = '', time = 'any']) => [
    name,
    { name, group, size, price, rare, spot, time },
  ]),
)
const inGroup = (...groups) => faunaList.filter((f) => groups.includes(f[1])).map((f) => f[0])
export const fish = inGroup('fish')
export const seaFish = inGroup('sea')
export const butterflies = inGroup('butterfly')
export const beetles = inGroup('insect')
export const bugs = [...butterflies, ...beetles]
export const species = [...fish, ...seaFish, ...bugs]
export const isFish = (name) => !!fauna[name] && (fauna[name].group === 'fish' || fauna[name].group === 'sea')
export const isBug = (name) => !!fauna[name] && (fauna[name].group === 'butterfly' || fauna[name].group === 'insect')

// Placeable showcases for caught fish and insects. `takes` limits what fits.
export const displays = { bowl: '生态鱼缸', frame: '标本相框', vivarium: '生态箱' }
export const showcase = {
  bowl: { size: 6, takes: 'fish' },
  frame: { size: 4, takes: 'any' },
  vivarium: { size: 4, takes: 'bug' },
}
export const isDisplay = (o) => !!o && Object.hasOwn(displays, o.id)
export const accepts = (id, name) => {
  const takes = showcase[id]?.takes
  return takes === 'any' ? !!fauna[name] : takes === 'fish' ? isFish(name) : takes === 'bug' && isBug(name)
}
Object.assign(names, displays)
// Subcategories shown inside the furniture and courtyard build tabs.
export const furnitureSubs = [...Object.keys(furniture), '陈列']
export const gardenSubs = ['庭院摆件', '园林']

// Small animals that roam the island. Shy ones run from a running player;
// friendly ones come over to play. `friend` is how many seconds they stay to
// play after a greeting before heading off on their own. `scale` sizes each
// sculpted rig in world space so larger animals (like deer, sheep and alpaca)
// read naturally beside the player and smaller critters. `reach` is how far
// the body extends from where the animal stands, in tiles: it keeps that much
// clear of anything it cannot walk through (strictly < 0.5 so every animal can
// cross a 1-tile bridge or gap). A peacock also has `show`, the reach of its
// train once it fans it out.
export const animalKinds = {
  rabbit: { label: '兔子', speed: 1.5, shy: true, food: ['胡萝卜', '苹果'], gift: '胡萝卜', friend: 5, scale: 1, reach: 0.35 },
  bird: { label: '小鸟', speed: 1.25, shy: true, food: ['小麦', '苹果'], gift: '星砂', friend: 4, scale: 1, reach: 0.35 },
  cat: { label: '猫', speed: 1.15, shy: false, food: [], fish: true, gift: '星砂', friend: 6, scale: 1.06, reach: 0.35 },
  dog: { label: '狗', speed: 1.6, shy: false, food: ['苹果', '蜜桃', '柑橘'], gift: '木材', friend: 8, scale: 1.18, reach: 0.35 },
  redpanda: { label: '小熊猫', speed: 1.0, shy: false, food: ['苹果', '蜜桃'], gift: '琥珀', friend: 6, scale: 1.08, reach: 0.35 },
  deer: { label: '小鹿', speed: 1.45, shy: true, food: ['苹果', '胡萝卜'], gift: '琥珀', friend: 6, scale: 1.5, reach: 0.45 },
  sheep: { label: '小羊', speed: 1.1, shy: false, food: ['小麦', '苹果'], gift: '星砂', friend: 6, scale: 1.42, reach: 0.42 },
  alpaca: { label: '羊驼', speed: 1.15, shy: false, food: ['小麦', '蜜桃'], gift: '琥珀', friend: 7, scale: 1.42, reach: 0.45 },
  peacock: { label: '孔雀', speed: 0.95, shy: true, food: ['小麦', '柑橘'], gift: '琥珀', friend: 6, scale: 1.22, reach: 0.46, show: 0.68 },
  squirrel: { label: '松鼠', speed: 1.55, shy: true, food: ['苹果', '胡萝卜'], gift: '木材', friend: 5, scale: 1, reach: 0.35 },
}
export const animalRoster = [
  { id: 'rabbit-white', kind: 'rabbit', name: '白兔', look: 'white', home: [8, 38] },
  { id: 'rabbit-grey', kind: 'rabbit', name: '灰兔', look: 'grey', home: [42, 9] },
  { id: 'bird-blue', kind: 'bird', name: '小蓝鸟', look: 'blue', home: [6, 7] },
  { id: 'bird-yellow', kind: 'bird', name: '小黄鸟', look: 'yellow', home: [43, 41] },
  { id: 'bird-red', kind: 'bird', name: '小红鸟', look: 'red', home: [10, 27] },
  { id: 'cat-orange', kind: 'cat', name: '橘猫', look: 'orange', home: [22, 43] },
  { id: 'cat-tuxedo', kind: 'cat', name: '奶牛猫', look: 'tuxedo', home: [13, 35] },
  { id: 'dog-shiba', kind: 'dog', name: '柴犬', look: 'shiba', home: [37, 35] },
  { id: 'dog-white', kind: 'dog', name: '小白狗', look: 'white', home: [38, 11] },
  { id: 'redpanda', kind: 'redpanda', name: '小熊猫', look: 'red', home: [45, 24] },
  { id: 'deer', kind: 'deer', name: '小鹿', look: 'fawn', home: [23, 8] },
  { id: 'sheep', kind: 'sheep', name: '小羊', look: 'white', home: [7, 21] },
  { id: 'alpaca', kind: 'alpaca', name: '羊驼', look: 'cream', home: [29, 41] },
  { id: 'peacock', kind: 'peacock', name: '孔雀', look: 'blue', home: [26, 17] },
  { id: 'squirrel', kind: 'squirrel', name: '松鼠', look: 'red', home: [41, 22] },
]
export const small = [
  'daisy',
  'tulip',
  'poppy',
  'sunflower',
  'carrot',
  'pumpkin',
  'wheat',
  'strawberry',
  'blueberry',
  'tomato',
  'corn',
  'watermelon',
  'grape',
  'hole',
  'mushroom',
  'rug',
  'carpet',
  'anchorRug',
  'tatami',
  'cushion',
  'petalRug',
  'starRug',
  'forestRug',
  'hearthRug',
  'bridge',
  'tramTrack',
  'tramStop',
  'coasterTrack',
  'rubber',
]
export const isTree = (o) => !!o && trees.includes(o.id)
export const isPlant = (o) => !!o && Object.hasOwn(plants, o.id)
export const isWall = (o) => !!o && Object.hasOwn(walls, o.id)
export const isFacility = (o) => !!o && Object.hasOwn(facilities, o.id)
export const isCraftable = (o) => !!o && Object.hasOwn(craftables, o.id)
export const largeItems = {
  carousel: [3, 3],
  ferrisWheel: [5, 2],
  teacupRide: [3, 3],
  swing: [2, 1],
  slide: [1, 2],
  seesaw: [2, 1],
  trampoline: [2, 2],
  sandbox: [2, 2],
  balloonCart: [2, 1],
  bowl: [2, 1],
  pavilion: [2, 2],
  moonGate: [2, 1],
  gardenWall: [2, 1],
  juice: [2, 1],
  tank: [2, 1],
  fountain: [2, 2],
  sofa: [2, 1],
  shelf: [2, 1],
  tv: [2, 1],
  bed: [1, 2],
  double: [2, 2],
  closet: [2, 1],
  dresser: [2, 1],
  desk: [2, 1],
  table: [2, 1],
  bar: [2, 1],
  tub: [2, 1],
  bench: [2, 1],
  carpet: [2, 2],
  rug: [2, 2],
  captainSofa: [2, 1],
  anchorRug: [2, 2],
  shellShelf: [2, 1],
  chartTable: [2, 1],
  teaTable: [2, 1],
  tatami: [2, 2],
  curioShelf: [2, 1],
  teaCabinet: [2, 1],
  bambooScreen: [2, 1],
  roseSofa: [2, 1],
  petalRug: [2, 2],
  piano: [2, 1],
  moonBed: [2, 2],
  starRug: [2, 2],
  chartDesk: [2, 1],
  tent: [2, 2],
  forestRug: [2, 2],
  pineShelf: [2, 1],
  logBench: [2, 1],
  sleepingBag: [1, 2],
  cakeCounter: [2, 1],
  dessertTable: [2, 1],
  honeyShelf: [2, 1],
  glasshouse: [2, 2],
  pottingBench: [2, 1],
  flowerCart: [2, 1],
  fireplace: [2, 1],
  hearthRug: [2, 2],
  blanketChest: [2, 1],
  windowSeat: [2, 1],
}
export const maxItemSpan = Math.max(1, ...Object.values(largeItems).flat())
export function size(id, rot = 0) {
  const [w, h] = largeItems[id] || [1, 1]
  return rot % 2 ? [h, w] : [w, h]
}
export const passable = (obj) => !obj || small.includes(obj.id) || !!obj.ready
export const key = (x, z) => x + ',' + z
export const round = Math.round
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const cell = (p) => ({ x: round(p.x), z: round(p.z) })
export const inside = (area, x, z) => x >= 0 && z >= 0 && x < area.w && z < area.h
export function rand(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
export function tiles(obj) {
  const [w, h] = size(obj.id, obj.rot)
  const list = []
  for (let dx = 0; dx < w; dx++) for (let dz = 0; dz < h; dz++) list.push([obj.x + dx, obj.z + dz])
  return list
}
export function center(obj) {
  const [w, h] = size(obj.id, obj.rot)
  return { x: obj.x + (w - 1) / 2, z: obj.z + (h - 1) / 2 }
}

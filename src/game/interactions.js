// Unified interaction specs and ride/seat kinematics for playground facilities
// and all existing buildable furniture, garden and oriental pieces.
// Pure logic (no DOM or Galacean dependency) so unit tests and 3D scene share
// the exact same geometry, labels and animation phase formulas.
import { center, facilities, furnitureNames, garden, oriental, names } from './catalog.js'
import { isDishSurfaceId } from './cooking.js'
import { TRAM_SEAT } from './tram.js'
import { railOffset, SEAT, stepCoaster } from './coaster.js'

const DEG = 180 / Math.PI
const TAU = Math.PI * 2
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// ── Shared ride geometry constants (used by both kinematics & 3D scene) ───────
export const RIDE_SPEC = {
  carousel: {
    deckY: 0.3,
    radius: 0.94,
    saddleY: 0.94,
    bob: 0.11,
    idleSpeed: 0.55,
    rideSpeed: 1.05,
    boostSpeed: 0.85,
  },
  ferrisWheel: {
    hubY: 4.02,
    radius: 2.95,
    carDrop: 0.46,
    carZ: 0.17,
    cars: 8,
    idleSpeed: 0.24,
    rideSpeed: 0.44,
    boostSpeed: 0.42,
  },
  teacupRide: {
    deckY: 0.18,
    radius: 0.88,
    seatY: 0.48,
    seatBack: 0.035,
    cups: 3,
    idleSpeed: 0.55,
    rideSpeed: 1.1,
    boostSpeed: 1.25,
    selfSpin: -2.1,
  },
  swing: {
    pivotY: 2.58,
    ropeLen: 1.96,
    seatPad: 0.048,
    idleAmp: 0.08,
    rideAmp: 0.62,
    boostAmp: 0.26,
    idleSpeed: 1.5,
    rideSpeed: 2.45,
    boostSpeed: 0.45,
  },
  slide: {
    duration: 2.15,
    topY: 1.12,
    endY: 0.22,
    startZ: -0.32,
    endZ: 0.91,
    rungs: 5,
  },
  seesaw: {
    pivotY: 0.47,
    seatX: 0.64,
    seatPad: 0.088,
    idleTilt: -0.22,
    rideAmp: 0.28,
    boostAmp: 0.11,
    rideSpeed: 2.6,
    boostSpeed: 0.8,
  },
  trampoline: {
    matY: 0.34,
    bounceH: 0.96,
    boostH: 0.46,
    rideSpeed: 4.1,
    boostSpeed: 0.7,
  },
  springHorse: {
    pivotY: 0.32,
    saddleY: 0.76,
    idleAmp: 0.06,
    rideAmp: 0.26,
    boostAmp: 0.12,
    idleSpeed: 1.8,
    rideSpeed: 3.4,
    boostSpeed: 0.9,
  },
  rockingChair: {
    seatY: 0.535,
    idleAmp: 0.04,
    rideAmp: 0.16,
    boostAmp: 0.08,
    idleSpeed: 1.3,
    rideSpeed: 2.1,
    boostSpeed: 0.6,
  },
}

// The wheel carries each car by a pin behind its backrest. Both the basket
// and the seat offset rotate about that pin, even at the bottom of the wheel.
export function gondolaPose(phase, i) {
  const s = RIDE_SPEC.ferrisWheel
  const a = phase + (i * TAU) / s.cars
  return {
    x: Math.cos(a) * s.radius,
    y: s.hubY + Math.sin(a) * s.radius,
    roll: Math.sin(phase * 2 + i) * 2.5,
  }
}

// Flat tangents at the platform and run-out. The chute mesh samples the
// same surface as the rider so the rainbow bands never form steps.
export function slidePoint(t) {
  const s = RIDE_SPEC.slide
  return { y: lerp(s.topY, s.endY, smooth(0, 1, t)), z: lerp(s.startZ, s.endZ, t) }
}

export function trampolineDip(phase) {
  return (1 - smooth(0, 0.18, Math.abs(Math.sin(phase)))) * 0.06
}

export function rideTilt(id, act) {
  const s = RIDE_SPEC[id]
  const age = act.mount ? 0 : Math.max(0, (act.age || 0) - (act.mountDuration || 0))
  const wave = Math.sin(act.phase || 0)
  const boost = (act.boost || 0) * s.boostAmp
  if (id === 'seesaw') return lerp(s.idleTilt, wave * (s.rideAmp + boost), smooth(0, 0.35, age))
  const ramp = smooth(0, id === 'swing' ? 0.45 : 0.38, age)
  return wave * (lerp(s.idleAmp, s.rideAmp, ramp) + boost)
}

// ── Floor mats (walkable on click; press E while standing on them to sit) ─────
export const FLOOR_MATS = new Set([
  'rug',
  'carpet',
  'anchorRug',
  'tatami',
  'petalRug',
  'starRug',
  'forestRug',
  'hearthRug',
])
export const isFloorMat = (id) => FLOOR_MATS.has(id)

// ── Toggleable lights (auto-lit at night or indoors unless manually flipped) ──
export const LIGHT_ITEMS = new Set([
  'lamp',
  'stoneLantern',
  'redLantern',
  'lampstand',
  'lampdesk',
  'paperLantern',
  'laceLamp',
  'moonLamp',
  'campLantern',
  'gingerbread',
  'starJar',
])
export const isLightItem = (id) => LIGHT_ITEMS.has(id)

// ── Toggleable fires & heating appliances ─────────────────────────────────────
export const FIRE_ITEMS = {
  fire: { defaultOn: true, onNote: '添了把柴，篝火噼啪作响', offNote: '盖上沙土，篝火熄灭了', labelOn: '熄火', labelOff: '生火' },
  fireplace: { defaultOn: true, onNote: '壁炉燃起暖融融的火光', offNote: '拨灭了壁炉里的余烬', labelOn: '熄火', labelOff: '生火' },
  woodStove: { defaultOn: true, onNote: '柴火炉烧得暖烘烘的，茶壶开始咕嘟响', offNote: '关上了柴火炉风门', labelOn: '熄火', labelOff: '生火' },
  campStove: { defaultOn: false, onNote: '点着了野营炉，煎蛋滋滋作响', offNote: '关掉了野营炉火苗', labelOn: '关火', labelOff: '点火' },
}
export const isFireItem = (id) => Object.hasOwn(FIRE_ITEMS, id)

// ── Cooking stations ──────────────────────────────────────────────────────────
export const COOK_STATIONS = { oven: '灶台' }
export const isCookStation = (id) => Object.hasOwn(COOK_STATIONS, id)

// ── Static seat / bed / soak specs ────────────────────────────────────────────
// `spots` are local [lx, lz] offsets (facing +Z by default unless `yaw` is set).
export const SEAT_SPECS = {
  // Garden & Oriental
  bench: { kind: 'sit', y: 0.55, spots: [[-0.44, 0.08], [0.44, 0.08]], label: '坐下', note: '在花园长椅上吹吹海风' },
  stump: { kind: 'sit', y: 0.36, spots: [[0, 0]], label: '坐下', note: '坐在树墩上歇了会儿脚' },
  pavilion: { kind: 'sit', y: 0.38, spots: [[0, 0.18]], label: '歇脚', note: '在听雨亭里听风赏景' },
  // Homely seats
  sofa: { kind: 'sit', y: 0.55, spots: [[-0.42, 0.14], [0.42, 0.14]], label: '坐下', note: '陷进了软乎乎的蜜瓜沙发' },
  seat: { kind: 'sit', y: 0.55, spots: [[0, 0.14]], label: '坐下', note: '窝在单人沙发里好惬意' },
  stool: { kind: 'sit', y: 0.525, spots: [[0, 0]], label: '坐下', note: '坐上了小圆凳' },
  chair: { kind: 'sit', y: 0.53, spots: [[0, 0.04]], label: '坐下', note: '拉过餐椅坐了下来' },
  wc: { kind: 'sit', y: 0.52, spots: [[0, 0.07]], label: '坐下', note: '稍微休息一下…', exitNote: '哗啦——冲好水啦' },
  // Themed seats
  captainSofa: { kind: 'sit', y: 0.57, spots: [[-0.42, 0.12], [0.42, 0.12]], label: '坐下', note: '坐上船长沙发，准备起航！' },
  barrelStool: { kind: 'sit', y: 0.67, spots: [[0, 0]], label: '坐下', note: '坐上了海盐木桶凳' },
  cushion: { kind: 'sit', y: 0.16, spots: [[0, 0]], label: '坐下', note: '盘腿坐上了柔软的蒲团' },
  roseSofa: { kind: 'sit', y: 0.53, spots: [[-0.38, 0.12], [0.38, 0.12]], label: '坐下', note: '蔷薇沙发散发着淡淡花香' },
  velvetChair: { kind: 'sit', y: 0.53, spots: [[0, 0.1]], label: '坐下', note: '丝绒扶手椅软绵绵的' },
  beanBag: { kind: 'sit', y: 0.5, spots: [[0, 0.12]], label: '窝一窝', note: '整个人陷进了星空懒人沙发' },
  tent: { kind: 'sit', y: 0.14, spots: [[0.14, 0.28]], label: '进帐篷', note: '钻进松果帐篷里听虫鸣' },
  logBench: { kind: 'sit', y: 0.67, spots: [[-0.42, 0.02], [0.32, 0.02]], label: '坐下', note: '坐在原木长凳上休息' },
  cupcakeStool: { kind: 'sit', y: 0.68, spots: [[0, 0]], label: '坐下', note: '坐上了香甜的纸杯蛋糕凳' },
  ironChair: { kind: 'sit', y: 0.52, spots: [[0, 0.04]], label: '坐下', note: '坐在铁艺椅上赏花' },
  windowSeat: { kind: 'sit', y: 0.52, spots: [[-0.4, 0.12], [0.4, 0.12]], label: '坐下', note: '靠在飘窗卡座上看窗外风景' },
  // Rocking chair (dynamic sit)
  rockingChair: { kind: 'rock', y: 0.535, spots: [[0, 0.04]], label: '坐摇椅', boostLabel: '轻摇', note: '坐在摇椅里慢慢晃悠 · 移动或空格起身' },
  // Beds (lie down)
  bed: { kind: 'lie', y: 0.61, spots: [[0, 0.02]], label: '躺下', note: '在云朵床上小憩一会儿…' },
  double: { kind: 'lie', y: 0.61, spots: [[-0.42, 0.02], [0.42, 0.02]], label: '躺下', note: '伸个懒腰，躺在双人床上真舒服' },
  moonBed: { kind: 'lie', y: 0.55, spots: [[-0.38, 0.02], [0.38, 0.02]], label: '躺下', note: '枕着星月进入甜美的梦乡…' },
  sleepingBag: { kind: 'lie', y: 0.16, spots: [[0, 0.06]], label: '躺下', note: '钻进暖和的睡袋里数星星' },
  // Bath soak
  tub: { kind: 'soak', y: 0.34, spots: [[0.14, 0]], label: '泡澡', note: '泡进香喷喷的泡泡浴里真解压！' },
  // Floor mats (E to sit while standing on them)
  rug: { kind: 'sit', y: 0.04, spots: [[0, 0]], label: '坐下', note: '坐在编织圆毯上歇了会儿' },
  carpet: { kind: 'sit', y: 0.05, spots: [[0, 0]], label: '坐下', note: '坐在条纹地毯上放松了一下' },
  anchorRug: { kind: 'sit', y: 0.06, spots: [[0, 0]], label: '坐下', note: '坐在船锚地毯上小憩' },
  tatami: { kind: 'sit', y: 0.06, spots: [[0, 0]], label: '盘腿坐', note: '坐在清香的榻榻米上静心' },
  petalRug: { kind: 'sit', y: 0.06, spots: [[0, 0]], label: '坐下', note: '坐在花瓣地毯上赏花' },
  starRug: { kind: 'sit', y: 0.05, spots: [[0, 0]], label: '坐下', note: '坐在星空地毯上看星座' },
  forestRug: { kind: 'sit', y: 0.05, spots: [[0, 0]], label: '坐下', note: '坐在松林地毯上听风' },
  hearthRug: { kind: 'sit', y: 0.07, spots: [[0, 0]], label: '坐下', note: '坐在暖炉地毯上烤烤火' },
}

// ── Playground ride activities ────────────────────────────────────────────────
export const RIDE_META = {
  carousel: {
    kind: 'carousel',
    label: '坐木马',
    boostLabel: '响铃',
    note: '坐上了旋转木马！按 E 敲响转马铃，移动或空格下来',
    boostNote: '叮铃铃～木马转得更欢快啦！',
  },
  ferrisWheel: {
    kind: 'ferris',
    label: '坐摩天轮',
    boostLabel: '加速',
    note: '坐上了海风摩天轮，海滨小城尽收眼底 · 移动或空格下来',
    boostNote: '摩天轮轻快地转了起来，微风好舒服！',
  },
  teacupRide: {
    kind: 'teacup',
    label: '坐咖啡杯',
    boostLabel: '转快点',
    note: '坐进了旋转咖啡杯！按 E 转得更快，移动或空格下来',
    boostNote: '哇呀——咖啡杯咕噜噜加速旋转起来啦！',
  },
  swing: {
    kind: 'swing',
    label: '荡秋千',
    boostLabel: '用力荡',
    note: '坐上彩虹秋千，迎着海风摇摆 · 按 E 用力荡，移动或空格下来',
    boostNote: '呼——荡得更高啦！',
  },
  slide: {
    kind: 'slide',
    label: '滑滑梯',
    note: '咻——从彩虹滑梯滑下来啦！',
  },
  seesaw: {
    kind: 'seesaw',
    label: '玩跷跷板',
    boostLabel: '蹬一下',
    note: '和小熊玩偶一起玩跷跷板 · 按 E 蹬高一点，移动或空格下来',
    boostNote: '一上一下，翘得更高啦！',
  },
  trampoline: {
    kind: 'trampoline',
    label: '蹦一蹦',
    boostLabel: '跳更高',
    note: '在弹跳蹦床上蹦来蹦去！按 E 跳得更高，移动或空格下来',
    boostNote: '嘣——飞得更高啦！',
  },
  springHorse: {
    kind: 'springHorse',
    label: '骑木马',
    boostLabel: '用力摇',
    note: '骑上了摇摇木马！按 E 摇得更欢，移动或空格下来',
    boostNote: '驾！摇摇木马晃得更带劲啦！',
  },
}

export const isRideFacility = (id) => Object.hasOwn(RIDE_META, id)

// ── TV channels, piano tunes, radio tunes, seasonal scrolls, globe spots ──────
export const TV_CHANNELS = [
  { name: '关机', color: '#35525f', note: '关上了电视' },
  { name: '海岛天气台', color: '#6fd0e8', note: '电视正在播报《海风小城天气预报》' },
  { name: '果园料理台', color: '#f9b866', note: '电视里正在教做蜜桃派，看着好香！' },
  { name: '小动物剧场', color: '#8ad492', note: '电视正在播放《小兔与蝴蝶》动画片' },
  { name: '午夜星空台', color: '#6e76c9', note: '电视正在播放深海与星空的纪录片' },
]

export const MELODIES = {
  carousel: [523, 659, 784, 1047, 880, 784, 659, 587, 698, 880, 784, 523],
  teacup: [587, 740, 880, 740, 659, 784, 988, 784, 587, 880, 1175],
  carnival: [523, 587, 659, 784, 1047, 784, 1047],
  piano1: [523, 659, 784, 1047, 784, 659, 587, 698, 880, 784],
  piano2: [392, 494, 587, 784, 659, 587, 494, 523, 659, 784],
  piano3: [440, 523, 659, 880, 784, 659, 587, 659, 523],
  radio: [392, 440, 523, 587, 659, 587, 523, 440, 392, 523],
  gramophone: [330, 392, 494, 587, 523, 494, 392, 440, 392, 330],
  bird: [1047, 1319, 1175, 1568, 1319, 1568],
  clock: [523, 440, 494, 330, 330, 494, 523, 440],
}

export const SCROLL_POEMS = {
  春: '画轴题诗：「春风拂岸花如雪，一盏清茶听鸟鸣。」',
  夏: '画轴题诗：「海风吹浪青荷动，竹影摇窗午梦长。」',
  秋: '画轴题诗：「满林红叶映斜阳，桂子飘香入茶堂。」',
  冬: '画轴题诗：「围炉煮雪茶烟暖，静待梅枝报早春。」',
}

export const GLOBE_PLACES = [
  '拨动地球仪，指尖停在了温暖的珊瑚群岛',
  '拨动地球仪，指针滑过了满是风车的海风半岛',
  '拨动地球仪，找到了传说中的柚子湾灯塔',
  '拨动地球仪，停在了一片飘着极光的雪原',
  '拨动地球仪，发现了一座种满向日葵的小岛',
]

export const GUMBALL_FLAVORS = ['草莓汽水味', '蜜桃奶糖味', '海盐薄荷味', '柠檬蜂蜜味', '蓝莓酸奶味', '青提苏打味']

export const SANDBOX_STAGES = [
  '在沙坑里堆起了一座圆滚滚的小沙丘！',
  '加高了双塔与城墙，沙堡像模像样啦！',
  '点缀上贝壳与海星旗，豪华海星沙堡完工！',
]

// ── Bespoke interactions for non-seat, non-light, non-fire existing items ─────
export const PROP_INTERACTIONS = {
  // Playground non-ride facilities
  sandbox: { kind: 'sandbox', label: '堆沙堡' },
  balloonCart: { kind: 'balloonCart', label: '放气球' },

  // Garden & Oriental
  well: { kind: 'well', label: '打水' },
  pot: { kind: 'plantCare', label: '照料', note: '给陶盆绿植擦了擦叶片，油亮又精神' },
  plantstand: { kind: 'plantCare', label: '照料', note: '轻抚琴叶榕的大叶子，长势好极了' },
  moonGate: { kind: 'moonGate', label: '穿月洞门' },
  bamboo: { kind: 'rustle', label: '听风', note: '翠竹沙沙作响，清风拂面而来' },
  rockery: { kind: 'admire', label: '赏石', note: '太湖石玲珑剔透，覆着一层青翠苔藓' },
  gardenWall: { kind: 'admire', label: '眺望', note: '透过粉墙漏窗，院外景致如同一幅画' },
  lotusBowl: { kind: 'splash', label: '拨水', note: '轻拨水面，睡莲随涟漪微微摇曳' },

  // Living room
  lowtable: { kind: 'cozy', label: '翻翻书', note: '随手翻开茶几上的画册，端起杯子抿了一口' },
  shelf: { kind: 'read', label: '看书', notes: [
    '翻开《海岛植物图鉴》：黑土和应季作物长得最快哦',
    '翻开《茶话会礼仪》：七分满的茶最能留住茶香',
    '翻开《小岛博物志》：下雨天海边的鱼儿格外活跃',
    '翻开《海滨建筑集》：同层相邻的围栏会自动转角相连',
  ] },
  tv: { kind: 'tv', label: '看电视' },
  radio: { kind: 'radio', label: '收音机' },
  gramophone: { kind: 'gramophone', label: '放唱片' },

  // Bedroom
  side: { kind: 'clock', label: '看闹钟', prefix: '小闹钟叮铃响了' },
  dresser: { kind: 'wardrobe', label: '梳妆' },
  mirror: { kind: 'wardrobe', label: '照镜子' },
  desk: { kind: 'cozy', label: '写日记', note: '在书桌前记下了今天在海滨小城的趣事' },
  bear: { kind: 'hug', label: '抱抱', note: '抱了抱软绵绵的布偶熊，心情瞬间变好了！' },
  clock: { kind: 'clock', label: '报时', prefix: '座钟悠扬地响起' },
  basket: { kind: 'cozy', label: '整理', note: '把藤篮里的毛线团理得整整齐齐' },

  // Dining & Kitchen
  table: { kind: 'cozy', label: '整理餐桌', note: '把餐桌擦得干干净净，摆上喜欢的菜品吧' },
  fridge: { kind: 'cozy', label: '拿冷饮', note: '打开冰箱拿出一杯冰镇果饮，清爽解暑！' },
  sink: { kind: 'splash', label: '洗手', note: '哗啦啦洗干净了小手，满手皂香' },
  cupboard: { kind: 'cozy', label: '看碗碟', note: '橱柜里的彩釉茶杯和瓷盘擦得锃亮' },
  bar: { kind: 'taste', label: '调饮', note: '在吧台摇了一杯柠檬气泡水，清爽冒泡！' },
  cake: { kind: 'taste', label: '尝蛋糕', note: '挖了一小勺草莓奶油蛋糕，幸福感满满！' },
  fruitbowl: { kind: 'taste', label: '尝水果', note: '挑了一颗水灵灵的果子，清甜多汁！' },

  // Bathroom
  basin: { kind: 'splash', label: '洗脸', note: '用清水拍了拍脸颊，整个人神清气爽' },
  laundry: { kind: 'toggle', labelOn: '停止', labelOff: '洗衣', onNote: '洗衣机咕噜噜转起来，飘出清甜皂香', offNote: '衣服洗好啦，蓬松又干净' },
  rack: { kind: 'cozy', label: '拿毛巾', note: '取下一条晒过太阳的软毛巾，暖暖的' },
  rubber: { kind: 'squeak', label: '捏一捏', note: '捏了捏小黄鸭：「嘎嘎！」' },

  // Cabin set
  shellShelf: { kind: 'cozy', label: '听海声', note: '把大海螺贴近耳边，听到了轻轻的海浪声' },
  chartTable: { kind: 'map', label: '看海图' },
  porthole: { kind: 'wardrobe', label: '照镜子' },
  treasure: { kind: 'toggle', labelOn: '合上', labelOff: '开宝箱', onNote: '咔哒打开藏宝箱，满箱金币闪闪发光！', offNote: '合上了藏宝箱，扣好黄铜锁扣' },
  wheelClock: { kind: 'clock', label: '报时', prefix: '船舵钟清脆地报时' },
  lifeRing: { kind: 'cozy', label: '拍一拍', note: '拍了拍救生圈，弹性十足，海边安全第一！' },
  spyglass: { kind: 'spyglass', label: '眺望' },

  // Teahouse set
  curioShelf: { kind: 'admire', label: '赏瓷', note: '博古架上的青瓷瓶与古卷透着淡雅书香' },
  teaCabinet: { kind: 'cozy', label: '闻茶香', note: '打开茶罐，清雅的新茶香气扑鼻而来' },
  bambooScreen: { kind: 'rustle', label: '轻叩', note: '轻叩竹屏风，发出清脆空灵的竹木声' },
  scroll: { kind: 'scroll', label: '品画' },

  // Rose set
  piano: { kind: 'piano', label: '弹钢琴' },
  roseTable: { kind: 'hug', label: '闻花香', note: '蔷薇茶几上的鲜花芬芳馥郁，令人沉醉' },
  longClock: { kind: 'clock', label: '报时', prefix: '落地钟浑厚地敲响' },
  roseStand: { kind: 'plantCare', label: '赏花', note: '蔷薇花架上的花朵竞相绽放，娇艳欲滴' },
  easel: { kind: 'cozy', label: '作画', note: '拿起画笔添了几笔蔷薇花瓣，灵感涌现！' },
  birdcage: { kind: 'birdcage', label: '逗小鸟' },

  // Starry set
  chartDesk: { kind: 'starChart', label: '观星图' },
  orrery: { kind: 'orrery', label: '转星象' },
  rocket: { kind: 'rocket', label: '点火' },
  tapestry: { kind: 'admire', label: '看星座', note: '金线绣成的星座挂毯在微光下微微闪烁' },
  globe: { kind: 'globe', label: '转动' },

  // Camp set
  pineShelf: { kind: 'cozy', label: '整装备', note: '清点了营地水壶、登山靴和松果标本' },
  stumpTable: { kind: 'taste', label: '喝热饮', note: '端起树桩茶几上的搪瓷杯，暖手又暖心' },
  backpack: { kind: 'bag', label: '看背包' },
  pineconeBasket: { kind: 'rustle', label: '拨松果', note: '松果在篮子里沙沙滚落，带着森林清香' },

  // Sweet set
  cakeCounter: { kind: 'taste', label: '挑甜品', note: '草莓蛋糕、马卡龙和纸杯蛋糕都好诱人！' },
  dessertTable: { kind: 'taste', label: '尝甜点', note: '品尝了一块甜点桌上的小饼干，酥脆香甜' },
  honeyShelf: { kind: 'taste', label: '闻蜜香', note: '一排琥珀色的蜂蜜罐散发着香甜花蜜气息' },
  macaronTower: { kind: 'taste', label: '尝马卡龙', note: '轻咬一口彩色马卡龙，外酥里糯！' },
  donutRack: { kind: 'taste', label: '尝甜甜圈', note: '挑了个糖霜甜甜圈，甜到心里啦！' },
  chocFountain: { kind: 'toggle', defaultOn: true, labelOn: '暂停', labelOff: '开启', onNote: '巧克力喷泉丝滑地流淌起来，浓香四溢！', offNote: '暂停了巧克力喷泉' },
  gumball: { kind: 'gumball', label: '转糖果' },
  lollipopTree: { kind: 'spin', label: '转糖树', note: '棒棒糖树滴溜溜转了一圈，彩色糖纸闪闪发亮！' },

  // Greenhouse set
  glasshouse: { kind: 'mist', label: '照料花房', note: '给玻璃温室喷上细密水雾，柠檬树和花盆生机勃勃' },
  pottingBench: { kind: 'plantCare', label: '松土', note: '给育苗盘里的小苗松了松土，长势喜人' },
  flowerCart: { kind: 'hug', label: '赏花车', note: '满满一车鲜切花五彩缤纷，花香随风飘散' },
  orchidStand: { kind: 'plantCare', label: '赏兰花', note: '花架上的幽兰亭亭玉立，清雅动人' },
  plantTower: { kind: 'mist', label: '喷水', note: '给花塔上的每一层小花都洒上了清凉水雾' },
  hangingBasket: { kind: 'spin', label: '轻推', note: '吊篮轻轻晃荡起来，垂藤随风摇摆' },
  succulentTable: { kind: 'plantCare', label: '摸多肉', note: '胖乎乎的多肉叶片水润饱满，好可爱！' },
  terrarium: { kind: 'admire', label: '观察', note: '生态瓶里的苔藓和小蘑菇组成了迷你森林' },
  birdBath: { kind: 'splash', label: '拨水', note: '轻点水面，石盆边的小蓝鸟欢快地拍了拍翅膀' },

  // Hearth set
  blanketChest: { kind: 'cozy', label: '理毛毯', note: '打开毯箱，抱出一叠松软暖和的羊毛毯' },
  logStack: { kind: 'cozy', label: '码木柴', note: '把木柴码得整整齐齐，过冬储备充足！' },
  knitBasket: { kind: 'cozy', label: '织毛衣', note: '拿起毛衣针织了几针红白围巾，暖意融融' },
  cocoaTable: { kind: 'taste', label: '喝热可可', note: '捧起棉花糖热可可啜了一口，浑身暖洋洋！' },
  giftPile: { kind: 'cozy', label: '摇一摇', note: '轻轻摇了摇丝带礼物盒，里面发出神秘的沙沙声！' },
}

// Whether an object has a custom interaction handled by this module (excluding
// legacy special items: closet, recycler, handmade, displays, teaTable, tea, teaStove, mailbox, sign).
export function hasGenericInteraction(o) {
  if (!o) return false
  const id = o.id
  return (
    isRideFacility(id) ||
    Object.hasOwn(SEAT_SPECS, id) ||
    isLightItem(id) ||
    isFireItem(id) ||
    isCookStation(id) ||
    Object.hasOwn(PROP_INTERACTIONS, id)
  )
}

// Floor mats are walkable on click (never stop 1.42m away to sit), whereas all
// other interactive items trigger walk-up + interact when clicked.
export function isClickInteractive(o) {
  return o?.id === 'tramStop' || o?.id === 'coasterStation' || (!!o && !isFloorMat(o.id) && hasGenericInteraction(o))
}

export function isLightOn(o, hour, inside = false) {
  if (o.lamp !== undefined) return !!o.lamp
  return inside || hour < 5.5 || hour >= 18.5
}

export function isToggleOn(o) {
  const id = o?.id
  if (!id) return false
  if (FIRE_ITEMS[id]) return o.on ?? FIRE_ITEMS[id].defaultOn
  const prop = PROP_INTERACTIONS[id]
  if (prop?.kind === 'toggle') return o.on ?? !!prop.defaultOn
  return !!o.on
}

export function interactionLabel(o, hour = 12, inside = false) {
  if (!o) return ''
  const id = o.id
  if (id === 'tramStop') return '乘车'
  if (id === 'coasterStation') return '乘坐'
  if (RIDE_META[id]) return RIDE_META[id].label
  if (SEAT_SPECS[id]) return SEAT_SPECS[id].label
  if (isLightItem(id)) return isLightOn(o, hour, inside) ? '关灯' : '开灯'
  if (FIRE_ITEMS[id]) return isToggleOn(o) ? FIRE_ITEMS[id].labelOn : FIRE_ITEMS[id].labelOff
  if (isCookStation(id)) return '烹饪'
  if (isDishSurfaceId(id)) return '摆盘'
  const prop = PROP_INTERACTIONS[id]
  if (!prop) return ''
  if (prop.kind === 'toggle') return isToggleOn(o) ? prop.labelOn : prop.labelOff
  if (prop.kind === 'tv') return o.channel ? '换台' : '看电视'
  if (prop.kind === 'radio') return o.on ? '关机' : '收音机'
  if (prop.kind === 'gramophone') return o.on ? '停止' : '放唱片'
  return prop.label
}

export function activityActionLabel(act) {
  if (!act) return ''
  if (act.kind === 'tram') return act.waiting ? '立即上车' : '下车'
  if (act.kind === 'coaster') return '回站下车'
  if (RIDE_META[act.id]?.boostLabel) return RIDE_META[act.id].boostLabel
  if (SEAT_SPECS[act.id]?.boostLabel) return SEAT_SPECS[act.id].boostLabel
  return '起身'
}

export function isBoostableActivity(act) {
  return !!act && !!(RIDE_META[act.id]?.boostLabel || SEAT_SPECS[act.id]?.boostLabel)
}

// Map local (lx, lz) into world coordinates around an object's center & rotation.
export function localToWorld(o, lx, lz) {
  const c = center(o)
  const yaw = ((o.rot || 0) * Math.PI) / 2
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw)
  return {
    x: c.x + lx * cos + lz * sin,
    z: c.z - lx * sin + lz * cos,
    yaw,
  }
}

export function transitionConfig(id) {
  if (FLOOR_MATS.has(id)) return { mountDuration: 0.3, mountArc: 0.03, dismountDuration: 0.26, dismountArc: 0.03 }
  const seat = SEAT_SPECS[id]
  if (seat) {
    if (seat.kind === 'lie') {
      const low = id === 'sleepingBag'
      return { mountDuration: 0.42, mountArc: low ? 0.08 : 0.24, dismountDuration: 0.36, dismountArc: low ? 0.08 : 0.22 }
    }
    if (seat.kind === 'soak') return { mountDuration: 0.42, mountArc: 0.34, dismountDuration: 0.36, dismountArc: 0.34 }
    const arc = clamp((seat.y || 0.45) * 0.34, 0.06, 0.22)
    return { mountDuration: 0.34, mountArc: arc, dismountDuration: 0.3, dismountArc: clamp(arc * 0.9, 0.06, 0.2) }
  }
  const rides = {
    coasterStation: { mountDuration: 0.48, mountArc: 0.44, dismountDuration: 0.38, dismountArc: 0.3 },
    carousel: { mountDuration: 0.42, mountArc: 0.28, dismountDuration: 0.36, dismountArc: 0.26 },
    ferrisWheel: { mountDuration: 0.46, mountArc: 0.26, dismountDuration: 0.42, dismountArc: 0.24 },
    teacupRide: { mountDuration: 0.4, mountArc: 0.32, dismountDuration: 0.36, dismountArc: 0.3 },
    swing: { mountDuration: 0.38, mountArc: 0.24, dismountDuration: 0.34, dismountArc: 0.24 },
    slide: { mountDuration: 0.28, mountArc: 0.14, dismountDuration: 0.24, dismountArc: 0.12 },
    seesaw: { mountDuration: 0.38, mountArc: 0.26, dismountDuration: 0.34, dismountArc: 0.24 },
    trampoline: { mountDuration: 0.36, mountArc: 0.4, dismountDuration: 0.34, dismountArc: 0.34 },
    springHorse: { mountDuration: 0.38, mountArc: 0.3, dismountDuration: 0.34, dismountArc: 0.26 },
  }
  return rides[id] || { mountDuration: 0.34, mountArc: 0.16, dismountDuration: 0.3, dismountArc: 0.15 }
}

const angleDelta = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// Pick the seat index closest to the player (or lowest gondola on Ferris wheel).
export function pickSeatIndex(o, player, startPhase = 0) {
  if (o.id === 'ferrisWheel') {
    const { cars } = RIDE_SPEC.ferrisWheel
    let best = 0,
      low = Infinity
    for (let i = 0; i < cars; i++) {
      const y = Math.sin(startPhase + (i * TAU) / cars)
      if (y < low) {
        low = y
        best = i
      }
    }
    return best
  }
  if (o.id === 'carousel') {
    const { radius } = RIDE_SPEC.carousel
    let best = 0,
      near = Infinity
    for (let i = 0; i < 4; i++) {
      const theta = startPhase + (i * TAU) / 4
      const w = localToWorld(o, Math.sin(theta) * radius, Math.cos(theta) * radius)
      const d = Math.hypot(w.x - player.x, w.z - player.z)
      if (d < near) {
        near = d
        best = i
      }
    }
    return best
  }
  if (o.id === 'teacupRide') {
    const { radius, cups } = RIDE_SPEC.teacupRide
    let best = 0,
      near = Infinity
    for (let i = 0; i < cups; i++) {
      const orb = startPhase + (i * TAU) / cups
      const w = localToWorld(o, Math.sin(orb) * radius, Math.cos(orb) * radius)
      const d = Math.hypot(w.x - player.x, w.z - player.z)
      if (d < near) {
        near = d
        best = i
      }
    }
    return best
  }
  const spec = SEAT_SPECS[o.id]
  if (!spec || spec.spots.length <= 1) return 0
  let best = 0,
    near = Infinity
  spec.spots.forEach(([lx, lz], i) => {
    const w = localToWorld(o, lx, lz)
    const d = Math.hypot(w.x - player.x, w.z - player.z)
    if (d < near) {
      near = d
      best = i
    }
  })
  return best
}

// Advance an active ride/seat phase (and any active mount transition) by dt seconds.
export function stepActivityPhase(act, dt) {
  if (act.waiting) {
    act.age += dt
    return
  }
  const mounting = !!act.mount
  if (act.mount) {
    act.mount.elapsed += dt
    if (act.mount.elapsed >= act.mount.duration) act.mount = null
  }
  act.boost = Math.max(0, act.boost - dt * 0.45)
  const id = act.id
  if (id === 'slide') {
    if (!mounting) act.age += dt
    return
  }
  act.age += dt
  if (id === 'coasterStation') {
    if (!mounting) stepCoaster(act, dt)
  } else if (id === 'carousel') {
    const s = RIDE_SPEC.carousel
    act.phase += dt * (s.rideSpeed + act.boost * s.boostSpeed)
  } else if (id === 'ferrisWheel') {
    const s = RIDE_SPEC.ferrisWheel
    act.phase += dt * (s.rideSpeed + act.boost * s.boostSpeed)
  } else if (id === 'teacupRide') {
    const s = RIDE_SPEC.teacupRide
    act.phase += dt * (s.rideSpeed + act.boost * s.boostSpeed)
  } else if (id === 'swing') {
    const s = RIDE_SPEC.swing
    act.phase += dt * (mounting ? s.idleSpeed : s.rideSpeed + act.boost * s.boostSpeed)
  } else if (id === 'seesaw') {
    const s = RIDE_SPEC.seesaw
    if (!mounting) act.phase += dt * (s.rideSpeed + act.boost * s.boostSpeed)
  } else if (id === 'trampoline') {
    const s = RIDE_SPEC.trampoline
    if (!mounting) act.phase += dt * (s.rideSpeed + act.boost * s.boostSpeed)
  } else if (id === 'springHorse') {
    const s = RIDE_SPEC.springHorse
    act.phase += dt * (mounting ? s.idleSpeed : s.rideSpeed + act.boost * s.boostSpeed)
  } else if (id === 'rockingChair') {
    const s = RIDE_SPEC.rockingChair
    act.phase += dt * (mounting ? s.idleSpeed : s.rideSpeed + act.boost * s.boostSpeed)
  }
}

function rawActivityPose(act, o) {
  const id = o.id
  if (id === 'coasterStation') {
    const { car } = act
    const seat = railOffset(car, 0, SEAT)
    return {
      ...seat, angle: car.angle, pitch: car.pitch * DEG, roll: car.roll * DEG,
      pose: 'sit', coaster: true, camLift: seat.y - 0.3,
    }
  }
  if (id === 'tramStop') {
    if (act.waiting || !act.car) return null
    const { x, z, angle } = act.car
    return { x, z, angle, y: TRAM_SEAT, pose: 'sit', camLift: 0.25 }
  }
  const phase = act.phase || 0
  const boost = act.boost || 0
  const rideAge = act.mount ? 0 : Math.max(0, (act.age || 0) - (act.mountDuration || 0))

  if (id === 'carousel') {
    const s = RIDE_SPEC.carousel
    const i = act.seatIndex || 0
    const theta = phase + (i * TAU) / 4
    const lx = Math.sin(theta) * s.radius
    const lz = Math.cos(theta) * s.radius
    const ly = s.saddleY + Math.sin(phase * 2 + i * Math.PI) * s.bob
    const w = localToWorld(o, lx, lz)
    return {
      x: w.x,
      y: ly,
      z: w.z,
      angle: w.yaw + theta + Math.PI / 2,
      pose: 'ride',
      pitch: Math.cos(phase * 2 + i * Math.PI) * 4,
      roll: 0,
      camLift: 0.25,
    }
  }

  if (id === 'ferrisWheel') {
    const s = RIDE_SPEC.ferrisWheel
    const car = gondolaPose(phase, act.seatIndex || 0)
    const ly = car.y - Math.cos(car.roll / DEG) * s.carDrop
    const w = localToWorld(o, car.x + Math.sin(car.roll / DEG) * s.carDrop, s.carZ)
    return {
      x: w.x,
      y: ly,
      z: w.z,
      angle: w.yaw,
      pose: 'sit',
      pitch: 0,
      roll: car.roll,
      camLift: Math.max(0, ly - 0.5) * 0.72,
    }
  }

  if (id === 'teacupRide') {
    const s = RIDE_SPEC.teacupRide
    const i = act.seatIndex || 0
    const orb = phase + (i * TAU) / s.cups
    const spin = phase * s.selfSpin + i * 2
    const cupYaw = orb + spin
    const back = s.seatBack || 0
    const lx = Math.sin(orb) * s.radius - Math.sin(cupYaw) * back
    const lz = Math.cos(orb) * s.radius - Math.cos(cupYaw) * back
    const w = localToWorld(o, lx, lz)
    return {
      x: w.x,
      y: s.seatY,
      z: w.z,
      angle: w.yaw + cupYaw,
      pose: 'sit',
      pitch: 0,
      roll: Math.sin(phase * 3) * 4,
      camLift: 0.12,
    }
  }

  if (id === 'swing') {
    const s = RIDE_SPEC.swing
    const theta = rideTilt(id, act)
    // Seat cushion top sits snugly under the seated hips along the rope normal.
    const riderLen = s.ropeLen - s.seatPad
    const lz = Math.sin(theta) * riderLen
    const ly = s.pivotY - Math.cos(theta) * riderLen
    const w = localToWorld(o, 0, lz)
    return {
      x: w.x,
      y: ly,
      z: w.z,
      angle: w.yaw,
      pose: 'swing',
      // Hips tilt in lock-step with the swing board so the plank never cuts into the skirt.
      pitch: -theta * DEG,
      roll: 0,
      swingTheta: theta,
      camLift: 0.2,
    }
  }

  if (id === 'slide') {
    const s = RIDE_SPEC.slide
    const t = act.age || 0
    let ly, lz, climbStep, pitch = -18, poseBlend = 1
    if (t < 0.85) {
      // Climb behind the ladder, then swing the legs onto the platform.
      const climb = smooth(0, 0.52, t)
      const sit = smooth(0.52, 0.85, t)
      lz = lerp(-1.08 + climb * 0.094, s.startZ, sit)
      ly = lerp(0.144, s.topY, climb) + Math.sin(sit * Math.PI) * 0.16
      climbStep = climb * s.rungs
      poseBlend = sit
    } else if (t <= 1.7) {
      const u = smooth(0.85, 1.7, t)
      const point = slidePoint(u)
      lz = point.z
      ly = point.y
      // Follow the slope under the legs and level out before the landing.
      const ahead = slidePoint(Math.min(1, u + 0.4))
      pitch += Math.atan2(ly - ahead.y, 0.5) * DEG * 0.74 * smooth(0, 0.15, u)
    } else {
      const u = smooth(1.7, s.duration, t)
      lz = lerp(s.endZ, 1.35, u)
      ly = s.endY * (1 - u) + Math.sin(u * Math.PI) * 0.19
      poseBlend = 1 - u
    }
    const w = localToWorld(o, 0, lz)
    return {
      x: w.x,
      y: ly,
      z: w.z,
      angle: w.yaw,
      pose: 'slide',
      poseBlend,
      // Stand upright on the ladder while remaining attached to the slide.
      // Release the ground tilt only as the feet reach the landing.
      rideBlend: t < 1.7 ? 1 : poseBlend,
      climbStep,
      pitch,
      roll: 0,
      done: !act.mount && t >= s.duration,
      camLift: ly * 0.3,
    }
  }

  if (id === 'seesaw') {
    const s = RIDE_SPEC.seesaw
    const tilt = rideTilt(id, act)
    const lx = -s.seatX * Math.cos(tilt) - s.seatPad * Math.sin(tilt)
    const ly = s.pivotY - s.seatX * Math.sin(tilt) + s.seatPad * Math.cos(tilt)
    const w = localToWorld(o, lx, 0)
    return {
      x: w.x,
      y: ly,
      z: w.z,
      angle: w.yaw + Math.PI / 2,
      pose: 'ride',
      pitch: -tilt * DEG,
      roll: 0,
      camLift: 0.15,
    }
  }

  if (id === 'trampoline') {
    const s = RIDE_SPEC.trampoline
    const raw = Math.abs(Math.sin(phase))
    const apex = s.bounceH + boost * s.boostH
    const ly = s.matY + raw * apex - trampolineDip(phase)
    const w = localToWorld(o, 0, 0)
    return {
      x: w.x,
      y: ly,
      z: w.z,
      angle: w.yaw,
      pose: 'bounce',
      pitch: 0,
      roll: 0,
      airFrac: raw,
      camLift: raw * 0.35,
    }
  }

  if (id === 'springHorse') {
    const s = RIDE_SPEC.springHorse
    const rock = rideTilt(id, act)
    const lz = Math.sin(rock) * (s.saddleY - s.pivotY)
    const ly = s.pivotY + Math.cos(rock) * (s.saddleY - s.pivotY)
    const w = localToWorld(o, 0, lz)
    return {
      x: w.x,
      y: ly,
      z: w.z,
      angle: w.yaw,
      pose: 'ride',
      pitch: rock * DEG,
      roll: 0,
      camLift: 0.1,
    }
  }

  const spec = SEAT_SPECS[id]
  if (!spec) return null
  const [lx, lz] = spec.spots[act.seatIndex || 0] || spec.spots[0]
  if (spec.kind === 'rock') {
    const s = RIDE_SPEC.rockingChair
    const ramp = smooth(0, 0.35, rideAge)
    const rock = Math.sin(phase) * (lerp(s.idleAmp, s.rideAmp, ramp) + boost * s.boostAmp)
    const w = localToWorld(o, lx, lz + Math.sin(rock) * 0.16)
    return {
      x: w.x,
      y: spec.y,
      z: w.z,
      angle: w.yaw,
      pose: 'sit',
      pitch: rock * DEG * 0.85,
      roll: 0,
      camLift: 0,
    }
  }
  const w = localToWorld(o, lx, lz)
  return {
    x: w.x,
    y: spec.y,
    z: w.z,
    angle: w.yaw,
    pose: spec.kind, // 'sit' | 'lie' | 'soak'
    pitch: 0,
    roll: 0,
    camLift: 0,
  }
}

// Compute the player's world position, height offset (above object ground),
// facing angle, body pitch/roll, posture blend and animation pose for any active activity.
export function activityPose(act, o) {
  if (!act || !o) return null
  const target = rawActivityPose(act, o)
  if (!target) return null
  const m = act.mount
  if (!m || !(m.duration > 0)) {
    return { poseBlend: 1, ...target, hop: 0, mounting: false }
  }
  const rawU = clamp((m.elapsed || 0) / m.duration, 0, 1)
  const u = rawU * rawU * (3 - 2 * rawU)
  const hop = Math.sin(rawU * Math.PI)
  const dAng = angleDelta(target.angle - (m.fromAngle || 0))
  return {
    ...target,
    x: lerp(m.fromX, target.x, u),
    y: lerp(m.fromY || 0, target.y, u) + hop * (m.arc || 0),
    z: lerp(m.fromZ, target.z, u),
    angle: (m.fromAngle || 0) + dAng * u,
    pitch: (target.pitch || 0) * u,
    roll: (target.roll || 0) * u,
    swingTheta: (target.swingTheta || 0) * u,
    camLift: (target.camLift || 0) * u,
    poseBlend: (target.poseBlend ?? 1) * u,
    rideBlend: (target.rideBlend ?? 1) * u,
    hop,
    mounting: rawU < 1,
  }
}

// Evaluate a dismount or walk-through transition (`ui.transition` / `v.transition`).
// `toPos` supplies the live target world coordinates `{ x, y, z, angle }`.
export function transitionPose(tr, toPos = null) {
  if (!tr || !(tr.duration > 0)) return null
  const rawU = clamp((tr.elapsed || 0) / tr.duration, 0, 1)
  const u = rawU * rawU * (3 - 2 * rawU)
  const tx = toPos?.x ?? tr.toX
  const ty = toPos?.y ?? tr.toY ?? 0
  const tz = toPos?.z ?? tr.toZ
  if (tr.kind === 'walk') {
    const targetAng = tr.toAngle ?? toPos?.angle ?? tr.fromAngle ?? 0
    const dAng = angleDelta(targetAng - (tr.fromAngle || 0))
    return {
      kind: 'walk',
      x: lerp(tr.fromX, tx, u),
      y: lerp(tr.fromY ?? ty, ty, u),
      z: lerp(tr.fromZ, tz, u),
      angle: (tr.fromAngle || 0) + dAng * smooth(0, 0.35, rawU),
      velocity: tr.speed || 3.4,
      walking: true,
      done: rawU >= 1,
    }
  }
  const inv = 1 - u
  const hop = Math.sin(rawU * Math.PI)
  const targetAng = toPos?.angle ?? tr.toAngle ?? tr.fromAngle ?? 0
  const dAng = angleDelta(targetAng - (tr.fromAngle || 0))
  return {
    kind: 'dismount',
    x: lerp(tr.fromX, tx, u),
    y: lerp(tr.fromY ?? ty, ty, u) + hop * (tr.arc || 0),
    z: lerp(tr.fromZ, tz, u),
    angle: (tr.fromAngle || 0) + dAng * u,
    pose: tr.pose || 'sit',
    pitch: (tr.fromPitch || 0) * inv,
    roll: (tr.fromRoll || 0) * inv,
    swingTheta: (tr.fromSwingTheta || 0) * inv,
    airFrac: tr.fromAirFrac ?? 0.5,
    camLift: (tr.fromCamLift || 0) * inv,
    poseBlend: (tr.fromPoseBlend ?? 1) * inv,
    rideBlend: (tr.fromRideBlend ?? 1) * inv,
    hop,
    dismounting: true,
    done: rawU >= 1,
  }
}

// Helper for tests to audit that every buildable object in facilities, oriental,
// garden (except rocks/bridge) and furnitureNames has an interaction.
export const INTERACTIVE_CATALOG_IDS = Object.keys({
  ...facilities,
  ...oriental,
  ...garden,
  ...furnitureNames,
}).filter((id) => id !== 'bridge' && id !== 'rocks')

export const labelForName = (id) => names[id] || id

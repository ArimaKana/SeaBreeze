import { outfits } from './outfits.js'
export const groups = [
  {
    id: 'hair',
    name: '发型',
    choices: {
      breeze: '侧分双辫',
      bob: '齐刘海',
      fluffy: '蓬松短发',
      twintails: '双马尾',
      crop: '清爽短发',
      long: '中分长发',
      ponytail: '高马尾',
      bun: '丸子头',
      curly: '小卷毛',
      doubleBun: '双丸子头',
      hime: '姬发式',
      wolf: '狼尾短发',
      halfUp: '公主半扎',
      wavy: '波浪长卷',
      parted: '中分短发',
    },
    color: 'hairColor',
    label: '发色',
  },
  {
    id: 'eyes',
    name: '眼睛',
    choices: {
      round: '圆眼',
      almond: '杏眼',
      droopy: '下垂眼',
      sleepy: '慵懒',
      cat: '猫眼',
      starry: '星光眼',
      lash: '长睫眼',
      phoenix: '丹凤眼',
      bead: '豆豆眼',
    },
    color: 'eyeColor',
    label: '瞳色',
  },
  {
    id: 'nose',
    name: '鼻子',
    choices: { round: '圆鼻', pointed: '尖鼻', upturned: '翘鼻', wide: '宽鼻', dot: '小巧' },
    color: 'skin',
    label: '肤色',
  },
  {
    id: 'mouth',
    name: '嘴巴',
    choices: { open: '开心', smile: '微笑', grin: '露齿笑', cat: '猫嘴', o: '惊喜', pout: '嘟嘴' },
    color: 'skin',
    label: '肤色',
  },
]
export const colors = {
  hairColor: ['#392d30', '#77422d', '#b46739', '#eaa84d', '#efd9ac', '#e68692', '#8d74b5', '#5388a1', '#6b4734'],
  eyeColor: ['#302329', '#5d3423', '#ab6637', '#778247', '#419692', '#4070aa', '#895696', '#c66978'],
  skin: ['#ffe1c7', '#ffcead', '#f2ba8d', '#df9e72', '#ca885e', '#ad6e4a', '#8c5039', '#673d32'],
}
export const defaultLook = () => ({
  ...outfits.tea,
  hair: 'breeze',
  hairColor: colors.hairColor[8],
  eyes: 'round',
  eyeColor: colors.eyeColor[2],
  nose: 'dot',
  mouth: 'smile',
  skin: colors.skin[0],
  extra: 'none',
})
export function randomLook(current) {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
  const look = { ...defaultLook(), ...current }
  for (const g of groups) look[g.id] = pick(Object.keys(g.choices))
  for (const field in colors) look[field] = pick(colors[field])
  return look
}

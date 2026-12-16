// What each release brought, newest first. Every version needs an entry: the
// announcement opens once per version, and each island remembers in its own
// save which ones it has shown. `art` is an object id or a journal sticker.
export const NEWS = [
  {
    version: '0.2.0',
    date: '2026-12-16',
    title: '丰收时节，来喝杯茶吧',
    items: [
      {
        art: 'strawberry',
        title: '种田与收获',
        text: '新增草莓、蓝莓、番茄、玉米、西瓜和葡萄，加上小麦、南瓜、胡萝卜共 9 种作物。当季种得快，浇水、施堆肥长得更好，有的还能反复收获。',
      },
      {
        art: 'recycler',
        title: '回收箱',
        text: '在「建造 → 庭院」里摆一个回收箱，把果蔬和用不上的东西放进去换柚币。农产品加价收，每天还有一样双倍收购，果蔬会变成堆肥。',
      },
      {
        art: 'tea',
        title: '更好玩的茶话会',
        text: '倒茶要停在七分满，点心按口味提示猜，聊天要选对话题。连着招待好会攒下默契，气氛到了还能一起举杯。每天两张茶单，收获新作物能学会新茶点。',
      },
      {
        art: 'sofa',
        title: '家具焕新',
        text: '奶油原木系列 40 件家具和三种室内隔墙全部重做，已经摆好的会直接换上新样子。',
      },
      {
        art: '小鹿',
        title: '小动物也变样了',
        text: '15 只小动物换了新模样；点一下小动物，走到它身边就会摸到它。',
      },
    ],
  },
]

const seen = (s) => (Array.isArray(s.newsSeen) ? s.newsSeen : [])
export const unread = (s, version) => NEWS.some((n) => n.version === version) && !seen(s).includes(version)
export function markRead(s, version) {
  if (!seen(s).includes(version)) s.newsSeen = [...seen(s), version]
}

// What each release brought, newest first. A small release may go without an
// entry: the latest one opens once, and each island remembers in its own save
// which ones it has shown. `art` is an object id or a journal sticker.
export const NEWS = [
  {
    version: '0.4.1',
    date: '2026-12-21',
    title: '海滨小城，热热闹闹迎客来',
    items: [
      {
        art: 'lighthouse',
        title: '海滨小城与动态标题页',
        text: '原本的方形小岛扩建为连绵的海滨小城，街巷沿着海岸铺展开来；沙滩与草地过渡更柔和，靠近可建边界时还会亮起提示。进岛前新增实时巡游自己小岛的动态标题页。',
      },
      {
        art: 'ferrisWheel',
        title: '游乐设施与家具互动',
        text: '在「小岛手账 → 手作」解锁海风摩天轮、旋转木马、旋转咖啡杯、彩虹秋千、弹跳蹦床等 10 座游乐设施，在「建造 → 设施」摆到室外就能亲自游玩；已有家具和庭院摆件也补全了坐卧、摇摆等互动。',
      },
      {
        art: 'balloonCart',
        title: '海岛访客与茶话会',
        text: '摆上游乐设施会陆续吸引 12 位小城访客分批前来游玩（最多同时 5 位在岛），玩上一阵后会挥手道别回城，留出安静的海风独处时光，稍后再换新朋友来访。靠近可看到名字，点击能聊天、送礼与收下回礼，也能邀请来访或已结识的客人一起参加茶话会。',
      },
      {
        art: 'spyglass',
        title: '相机拍照与自拍合影',
        text: '按 P 或点「拍照」随时定格风景与穿搭，支持后置取景与前置自拍切换，提供多种机位、滤镜、画框、动作与快捷换装，照片保存在「我的相册」。开前置自拍时，附近访客还会主动凑过来一起合影。',
      },
      {
        art: 'pavilion',
        title: '四季天气与雨天氛围',
        text: '天气随季节自动变换：晴朗、多云、落樱/海风/落叶/轻雪、小雨与冬日飘雪，点天气按钮可看预报。下雨时户外作物会自动浇水、鱼群更活跃，并伴有雨丝、水洼涟漪与雨夜暖光。',
      },
      {
        art: 'closet',
        title: '四季衣橱与新捏脸',
        text: '新增 20 套四季主题服饰（共 35 套，含「花朝齐胸」「荷风宋韵」「锦秋马面」「雪霁鹤氅」4 套季节汉服，支持按季节筛选与收藏 4 套搭配）和 4 款季节装饰；捏脸新增 6 种发型以及星光眼、长睫眼、丹凤眼、豆豆眼 4 款新眼型。',
      },
      {
        art: '小鹿',
        title: '动作焕新与动物体型优化',
        text: '人物与小动物动作全面重做，边跑边播种、浇水和收获不再打断步子；小鹿、小羊、羊驼、孔雀等动物按更自然的体型比例放大，并同步适配了步频与互动气泡高度。',
      },
    ],
  },
  {
    version: '0.3.1',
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

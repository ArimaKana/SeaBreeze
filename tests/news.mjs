import { NEWS } from '../src/game/news.js'

// For saves that have read every announcement, so nothing covers the island.
export const newsSeen = NEWS.map((n) => n.version)
// A first arrival reads the announcement and closes it.
export const closeNews = (page) => page.getByRole('button', { name: '知道了，去岛上看看' }).click()

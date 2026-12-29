// Seconds are absolute. The music enters with the logo at 6 s.
export const fps = 30
export const duration = 64
export const cut = [
  ['coast', 0],
  ['window', 3],
  ['title', 6],
  ['deer', 10],
  ['connect', 13],
  ['depart', 16.5],
  ['bridge', 19],
  ['clear', 22],
  ['plan', 24.5],
  ['grade', 27],
  ['climb', 30],
  ['roll', 32.5],
  ['loop', 34.5],
  ['home', 38],
  ['rooms', 40.5],
  ['stairs', 44],
  ['cook', 46.5],
  ['soup', 50],
  ['table', 52.5],
  ['sunset', 56],
  ['cover', 59],
].map(([name, start], i, all) => ({
  name, start: start * fps, frames: ((all[i + 1]?.[1] ?? duration) - start) * fps,
}))

// Sticker art for the journal. Every species has its own silhouette in an
// 80 × 60 box; the page adds the white die-cut edge with one shared filter.
const INK = '#6f4a2c'
const fin = (d, fill, attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`
const line = (d, color, width, attrs = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${attrs}/>`
const dots = (color, list) =>
  `<g fill="${color}">${list.map(([x, y, r = 1]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`
const scales = (color, d) => line(d, color, 1.5)
const eye = (x, y, r = 3.5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r * 0.2}" cy="${y + r * 0.1}" r="${r * 0.56}" fill="#3a2a1e" stroke="none"/><circle cx="${x + r * 0.42}" cy="${y - r * 0.3}" r="${r * 0.2}" fill="#fff" stroke="none"/>`
const barbels = line('M69.5 32q3 2 3.2 5.5M67.3 33.5q1.2 3 .6 5', INK, 1.6)

// Fins sit behind the body, markings are clipped to it, and the outline is
// redrawn on top so a pattern never eats the ink.
function fish(id, { body, fill, belly = '', fins = '', marks = '', gill = '', eye: [x, y, r], mouth, extra = '' }) {
  return `<g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><clipPath id="${id}"><path d="${body}"/></clipPath>${fins}<path d="${body}" fill="${fill}"/><g clip-path="url(#${id})" stroke="none">${belly}${marks}</g><path d="${body}" fill="none"/>${gill ? line(gill, INK, 1.7) : ''}${eye(x, y, r)}<ellipse cx="${x - 3.6}" cy="${y + 4.8}" rx="2.6" ry="1.5" fill="#ff9aa2" opacity=".6" stroke="none"/>${line(mouth, INK, 1.8)}${extra}</g>`
}

// One wing pair is drawn and mirrored, so the two sides always match.
function butterfly(half, body) {
  const side = `<g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${half}</g>`
  return `${side}<g transform="translate(80 0) scale(-1 1)">${side}</g><g stroke="${body}" stroke-width="2.2" stroke-linecap="round"><path d="M39 17.5Q36 10.5 31 9.5M41 17.5Q44 10.5 49 9.5" fill="none" stroke-width="1.6"/><ellipse cx="40" cy="31" rx="2.5" ry="10.5" fill="${body}"/><circle cx="40" cy="19.8" r="2.9" fill="${body}"/></g>`
}

export const stickers = {
  鲫鱼: fish('crucian', {
    body: 'M20 30Q25 13 45 13Q63 14 69 30Q63 46 45 47Q25 47 20 30Z',
    fill: '#c7cfa2',
    belly: '<path d="M18 34Q45 40 70 33V50H18Z" fill="#eef1d4"/>',
    fins:
      fin('M22 30L8 18Q13 30 8 42Z', '#a9b37c') +
      fin('M29 18Q33 5 53 15L51 20Z', '#9aa66c') +
      fin('M38 45Q36 54 46 49Z', '#a9b37c') +
      fin('M27 41Q24 50 33 46Z', '#a9b37c'),
    marks: scales('#9aa66c', 'M32 25q4 3 0 6M40 24q4 3 0 6M48 25q4 3 0 6M36 31q4 3 0 6M44 31q4 3 0 6'),
    gill: 'M55 22Q52 30 55 38',
    eye: [61, 26.5],
    mouth: 'M68.5 31.5Q66.5 33.5 64.8 32.5',
    extra: fin('M51 34Q45 37 47 43Q53 41 54 35Z', '#a9b37c', 'stroke-width="1.8"'),
  }),
  鲤鱼: fish('carp', {
    body: 'M18 30Q25 17 47 17Q65 18 71 29Q65 42 47 43Q25 43 18 30Z',
    fill: '#dba55e',
    belly: '<path d="M16 34Q47 38 72 32V50H16Z" fill="#f6dca6"/>',
    fins:
      fin('M20 30L6 16Q12 30 6 44Z', '#c4864a') +
      fin('M27 21Q35 8 56 19L55 23Z', '#bd7c40') +
      fin('M40 41Q38 50 48 46Z', '#c4864a') +
      fin('M27 38Q24 47 33 43Z', '#c4864a'),
    marks: scales('#b47d3d', 'M30 25q4 3 0 6M38 24q4 3 0 6M46 24q4 3 0 6M54 25q4 3 0 6M34 31q4 3 0 6M42 30q4 3 0 6M50 31q4 3 0 6'),
    gill: 'M58 22Q55 30 58 37',
    eye: [63.5, 25.5],
    mouth: 'M70.5 30Q68 32 66.3 31',
    extra: fin('M53 33Q47 36 49 42Q55 40 56 34Z', '#c4864a', 'stroke-width="1.8"') + barbels,
  }),
  金鱼: fish('goldfish', {
    body: 'M26 30Q29 14 45 14Q60 15 63 30Q60 45 45 46Q29 46 26 30Z',
    fill: '#ff9a3d',
    belly: '<path d="M24 35Q45 40 64 34V50H24Z" fill="#ffd896"/>',
    fins:
      fin('M29 30Q18 2 7 11Q1 21 9 30Q1 39 7 49Q18 58 29 30Z', '#ffb65c') +
      line('M26 28Q16 14 9 14M26 30Q14 30 6 30M26 32Q16 46 9 46', '#f28c28', 1.4) +
      fin('M35 16Q39 3 52 14L50 19Z', '#ffb65c') +
      fin('M42 44Q40 54 50 49Z', '#ffb65c') +
      fin('M32 43Q29 51 37 48Z', '#ffb65c'),
    gill: 'M50 22Q47 30 50 38',
    eye: [56.5, 25.5, 4.3],
    mouth: 'M62.6 32.5Q60.6 34.6 59 33.4',
    extra: fin('M46 34Q40 38 42 44Q48 42 49 35Z', '#ffb65c', 'stroke-width="1.8"'),
  }),
  黑鲈: fish('bass', {
    body: 'M16 31Q28 19 50 19Q67 20 73 29Q67 41 50 42Q28 42 16 31Z',
    fill: '#86a877',
    belly: '<path d="M14 35Q46 39 74 33V50H14Z" fill="#e3ebc8"/>',
    fins:
      fin('M18 31L5 19Q11 31 5 43Z', '#567a50') +
      fin('M30 23L32.5 13L36 20.5L39 12L42 19.5L45 12.5L48 20Z', '#567a50') +
      fin('M49 20.5Q55 11 62 22Z', '#6d9364') +
      fin('M40 40.5Q39 49 47 45.5Z', '#6d9364') +
      fin('M27 38.5Q25 46 32 43.5Z', '#6d9364'),
    marks: line('M22 29.5Q45 26.5 61 29', '#3f5f45', 3.2, 'stroke-dasharray="7 3.4"'),
    gill: 'M57 23Q54 31 57 38',
    eye: [63.5, 26],
    mouth: 'M72.6 30.5Q66 34 58.5 32.5',
    extra: fin('M52 34Q46 37 48 43Q54 41 55 35Z', '#6d9364', 'stroke-width="1.8"'),
  }),
  彩虹鳟: fish('trout', {
    body: 'M14 30Q30 20 52 20Q68 21 73 30Q68 39 52 40Q30 40 14 30Z',
    fill: '#96baa3',
    belly: '<path d="M12 33Q46 37 74 33V50H12Z" fill="#f3eed6"/>',
    fins:
      fin('M16 30L5 20Q10 30 5 40Z', '#7b9b88') +
      fin('M39 21.5L44.5 12L51 21Z', '#7b9b88') +
      fin('M26 24.5Q27.5 19.5 31.5 23Z', '#7b9b88') +
      fin('M42 38.5Q41 46 48 43Z', '#7b9b88') +
      fin('M29 37.5Q27 44 34 42Z', '#7b9b88'),
    marks:
      line('M19 30.5Q45 27.5 66 30', '#ff8fa8', 3.6) +
      dots('#3d4f45', [[27, 26.5], [33, 24.5], [39, 25.5], [45, 24], [51, 25], [57, 25.5], [36, 28, 0.9], [48, 27.5, 0.9]]),
    gill: 'M60 24Q57.5 30 60 36.5',
    eye: [65.5, 27.2, 3.2],
    mouth: 'M72.5 31.5Q70.3 33 68.4 32',
    extra: fin('M54 33Q49 36 51 41Q56 39.5 57 34Z', '#7b9b88', 'stroke-width="1.8"'),
  }),
  锦鲤: fish('koi', {
    body: 'M18 30Q25 16 47 16Q65 17 71 29Q65 43 47 44Q25 44 18 30Z',
    fill: '#fffaf0',
    belly: '<path d="M16 36Q47 40 72 34V50H16Z" fill="#ffeeda"/>',
    fins:
      fin('M21 30Q12 12 5 19Q9 30 5 41Q12 48 21 30Z', '#fff1dc') +
      fin('M29 19Q37 7 54 17.5L53 22Z', '#fff1dc') +
      fin('M38 42.5Q35 52 45 48Z', '#fff1dc') +
      fin('M26 39.5Q23 48 32 44.5Z', '#fff1dc'),
    marks:
      '<path d="M55 14Q66 15 71 27Q65 28 60 25Q55 22 55 14Z" fill="#ea533b"/>' +
      '<path d="M33 14Q43 13 50 16Q52 23 45 26.5Q36 28 32 22Z" fill="#ea533b"/>' +
      '<path d="M16 27Q22 22 27 25Q29 31 24 35Q18 34 16 27Z" fill="#ea533b"/>' +
      '<path d="M40 32Q48 30 53 34.5Q51 41 44 41.5Q38 39 40 32Z" fill="#3b3633"/>',
    gill: 'M57 23Q54 30 57 37',
    eye: [63.5, 25.5],
    mouth: 'M70.5 30Q68 32 66.3 31',
    extra: fin('M51 34Q43 39 44 50Q53 47 55 37Z', '#fff1dc', 'stroke-width="1.8"') + barbels,
  }),
  海鲈鱼: fish('seabass', {
    body: 'M14 31Q30 21 54 21Q70 22 75 30Q70 38 54 39Q30 40 14 31Z',
    fill: '#abc8d8',
    belly: '<path d="M12 34.5Q48 37 76 33V50H12Z" fill="#f3f7f5"/>',
    fins:
      fin('M16 31L4 19Q10 31 4 43Z', '#7ea2b8') +
      fin('M34 23L37.5 13L41 20.5L44.5 13L48 21.5Z', '#7ea2b8') +
      fin('M51 22Q57 12.5 64 23.5Z', '#8fb3c8') +
      fin('M42 37.5Q41 45 48 42Z', '#8fb3c8') +
      fin('M30 37Q28 44 35 41.5Z', '#8fb3c8'),
    marks: line('M20 29.5Q46 26.5 62 29', '#6f93a8', 1.4),
    gill: 'M61 24Q58.5 30.5 61 36.5',
    eye: [66.8, 27.3, 3.2],
    mouth: 'M74.6 31L66.5 32.8',
    extra: fin('M55 32.5Q50 35.5 52 40.5Q57 39 58 33.5Z', '#8fb3c8', 'stroke-width="1.8"'),
  }),
  小丑鱼: fish('clown', {
    body: 'M22 30Q26 15 44 15Q60 16 65 30Q60 44 44 45Q26 45 22 30Z',
    fill: '#ff8a2a',
    belly: '<path d="M20 36Q44 41 66 35V50H20Z" fill="#ffb35c"/>',
    fins:
      fin('M25 30Q15 18 9 21Q4 30 9 39Q15 42 25 30Z', '#ff9233', 'stroke="#2b2623" stroke-width="3"') +
      fin('M31 18Q34 9 42 9Q50 9 54 17Z', '#ff9233', 'stroke="#2b2623" stroke-width="3"') +
      fin('M40 43.5Q38 52 47 48Z', '#ff9233', 'stroke="#2b2623" stroke-width="3"') +
      fin('M29 42Q27 50 35 47Z', '#ff9233', 'stroke="#2b2623" stroke-width="3"'),
    marks:
      '<path d="M25 10Q30 30 25 50L30.5 50Q35.5 30 30.5 10Z" fill="#fffaf0" stroke="#2b2623" stroke-width="1.8"/>' +
      '<path d="M38 10Q43 30 38 50L43.5 50Q48.5 30 43.5 10Z" fill="#fffaf0" stroke="#2b2623" stroke-width="1.8"/>' +
      '<path d="M52 10Q57 30 52 50L57 50Q62 30 57 10Z" fill="#fffaf0" stroke="#2b2623" stroke-width="1.8"/>',
    eye: [60.3, 25.5, 3.6],
    mouth: 'M64.6 32Q62.8 34 61.2 33',
    extra: fin('M47 33Q41 36 42 42Q48 41 50 35Z', '#ff9233', 'stroke="#2b2623" stroke-width="2.6"'),
  }),
  比目鱼: fish('flounder', {
    body: 'M18 30Q30 11 52 13Q69 17 73 30Q69 43 52 47Q30 49 18 30Z',
    fill: '#c49a62',
    fins:
      fin('M20 30L7 23Q5 30 7 37Z', '#d2ae74') +
      fin('M21 26Q28 8 50 6.5Q66 8 72 24Z', '#e3c48d') +
      fin('M21 34Q28 52 50 53.5Q66 52 72 36Z', '#e3c48d'),
    marks:
      dots('#8f6b40', [[30, 24, 1.5], [38, 20, 1.3], [46, 24, 1.6], [34, 33, 1.4], [44, 36, 1.6], [52, 30, 1.3], [27, 30, 1.2], [40, 28, 1.1], [54, 40, 1.2], [50, 19, 1.1]]) +
      dots('#e9d3a6', [[36, 26, 1.2], [48, 33, 1.2], [30, 38, 1.1], [56, 24, 1]]),
    gill: 'M56 21Q53 29 56 38',
    eye: [61, 24.5, 2.8],
    mouth: 'M72.5 30.5Q70 32.5 68 31.5',
    extra: eye(64, 31.5, 2.8),
  }),
  竹荚鱼: fish('mackerel', {
    body: 'M12 30Q32 22 54 23Q70 25 75 30Q70 35 54 37Q32 38 12 30Z',
    fill: '#8cc4b2',
    belly: '<path d="M10 33Q46 35 76 32V50H10Z" fill="#f1f6ee"/>',
    fins:
      fin('M14 30L3 18Q9 30 3 42Z', '#f2c94c') +
      fin('M36 23.5L39.5 14.5L43 22.5L46 14.5L49.5 23Z', '#6fae9d') +
      fin('M52 23.5L56 15.5L62 25Z', '#6fae9d') +
      fin('M42 36.5Q41 43 47 40.5Z', '#6fae9d') +
      fin('M30 35.5Q28 41.5 35 39.5Z', '#6fae9d'),
    marks:
      line('M18 30.2Q45 27.6 64 29.6', '#5c9c8c', 1) +
      line('M22 29.6l2.6-.5M27 29l2.6-.4M32 28.6l2.6-.3M37 28.4l2.6-.2M42 28.3l2.6-.1M47 28.3h2.6M52 28.5l2.6.2M57 28.9l2.6.3', '#4f8f80', 1.6),
    gill: 'M62 25Q60 30 62 35',
    eye: [67.5, 28, 3],
    mouth: 'M74.5 31L68.5 32.2',
    extra: fin('M56 31.5Q51 34 53 38.5Q57.5 37.5 58.5 32.5Z', '#6fae9d', 'stroke-width="1.8"'),
  }),
  红鲷鱼: fish('bream', {
    body: 'M18 31Q24 12 46 10Q62 10 70 24Q73 31 66 38Q54 48 38 47Q24 45 18 31Z',
    fill: '#f4735f',
    belly: '<path d="M16 36Q44 41 72 33V52H16Z" fill="#ffc9b5"/>',
    fins:
      fin('M20 31L6 18Q12 31 6 44Z', '#d9534a') +
      fin('M27 17.5L29 8.5L32 14L35.5 6L38.5 11.5L42 5L45 10.5L48.5 5L51.5 10.8L55 6L57.5 11.8L60.5 14.5Z', '#d9534a') +
      fin('M40 46Q38 54 47 50.5Z', '#e8705f') +
      fin('M27 42Q24 50 33 47Z', '#e8705f'),
    marks: dots('#7fd0f0', [[58, 17, 1.1], [62.5, 20.5, 1.1], [56, 22, 1], [64.5, 26, 1], [60, 26.5, 0.9]]),
    gill: 'M54 20Q51 30 54 39',
    eye: [62.5, 24.5],
    mouth: 'M71 32Q68.5 34.5 66 33.5',
    extra: fin('M49 35Q43 38 45 44Q51 42 52 36Z', '#e8705f', 'stroke-width="1.8"'),
  }),
  柠檬蝶: butterfly(
    fin('M39 28Q31 5 15 8Q5 13 9 25Q17 33 39 31Z', '#ffe45c') +
      fin('M39 31Q19 32 14 40Q12 51 23 52Q34 50 39 35Z', '#ffe45c') +
      line('M35 26Q28 12 17 13', '#fff8c9', 2.6) +
      dots('#ffa62b', [[19, 20, 3], [24, 43, 2.4]]),
    INK,
  ),
  蓝闪蝶: butterfly(
    fin('M39 29L31 7Q14 2 7 11Q4 23 11 30Q23 34 39 32Z', '#3d8bfd', 'stroke="#26263a" stroke-width="4.6"') +
      fin('M39 32Q22 33 13 37Q10 49 22 53.5Q34 52 39 36Z', '#3d8bfd', 'stroke="#26263a" stroke-width="4.6"') +
      fin('M34 26Q28 12 15 11Q10 18 14 26Z', '#8fd0ff', 'stroke="none"') +
      fin('M34 35Q22 36 18 41Q19 48 26 48.5Z', '#74b8ff', 'stroke="none"'),
    '#26263a',
  ),
  桃红蝶: butterfly(
    fin('M39 28Q35 7 19 6Q8 8 9 19Q14 30 39 31Z', '#ff9ec4') +
      fin('M39 31Q17 31 14 40Q14 47 21 48.5Q22 53.5 19 57.5Q26.5 57 27.5 50Q35 49 39 35Z', '#ff9ec4') +
      fin('M34 26Q29 13 19 11Q13 14 14 21Z', '#ffc9de', 'stroke="none"') +
      fin('M9 19Q8 8 19 6Q23 6.5 26 8.5Q17 10 13 20Z', '#c9477a', 'stroke="none"') +
      dots('#fff', [[15.5, 11.5, 1.3], [20.5, 9.5, 1.1]]) +
      dots('#7fd0f0', [[22, 43, 2.2]]),
    INK,
  ),
}

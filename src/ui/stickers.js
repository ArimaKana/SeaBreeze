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

const inkGroup = (inner) =>
  `<g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`

// ── Small animals ───────────────────────────────────────────────────
function rabbit({ fur, shade, inner }) {
  return inkGroup(`
    <circle cx="16" cy="45" r="5.5" fill="${fur}"/>
    <path d="M42 19Q36 4 41 3Q47 5 47 18Z" fill="${fur}"/>
    <path d="M50 18Q50 4 55 4Q60 6 56 20Z" fill="${fur}"/>
    <path d="M42.6 15.5Q39.5 7 41.8 6.2Q44.5 7.5 44.8 15Z" fill="${inner}" stroke="none"/>
    <path d="M52 15.5Q52.5 7 54.8 6.8Q56.8 8 54.8 16Z" fill="${inner}" stroke="none"/>
    <path d="M18 45Q14 30 29 27Q44 25 49 38Q52 48 48 53Q34 57 22 53Q18 50 18 45Z" fill="${fur}"/>
    <path d="M26 51Q30 42 41 44Q47 46 48 53Q36 56 26 51Z" fill="${shade}" stroke="none"/>
    <circle cx="48" cy="29" r="12.5" fill="${fur}"/>
    <ellipse cx="31" cy="53" rx="8" ry="4.4" fill="${fur}"/>
    <ellipse cx="45" cy="53.5" rx="7" ry="4.2" fill="${fur}"/>
    ${eye(52.5, 27.5, 3.1)}
    <path d="M58 31.5Q60.5 30.8 62 32.5Q60.5 34.8 58.2 33.5Z" fill="#ff9aa2" stroke-width="1.5"/>
    ${line('M60.2 34.4Q58.5 36.8 56 35.8M60.2 34.4Q61.8 36.4 63.4 35.2', INK, 1.5)}
    <ellipse cx="49.5" cy="35" rx="2.5" ry="1.5" fill="#ff9aa2" opacity=".6" stroke="none"/>
  `)
}

function bird(id, { main, dark, belly, beak = '#f5b942' }) {
  const shape = 'M17 36Q17 20 32 17Q40 12 51 13Q63 15 64 27Q66 41 53 48Q36 54 24 47Q17 43 17 36Z'
  return inkGroup(`
    <clipPath id="${id}"><path d="${shape}"/></clipPath>
    <path d="M20 36L6 27Q9 35 8 43Q14 40 22 41Z" fill="${dark}"/>
    <path d="${shape}" fill="${main}"/>
    <g clip-path="url(#${id})" stroke="none"><path d="M12 43Q34 47 66 39V58H12Z" fill="${belly}"/></g>
    <path d="${shape}" fill="none"/>
    <path d="M23 35Q33 25 45 32Q46 45 32 46Q24 43 23 35Z" fill="${dark}"/>
    ${line('M29 38Q34 36 40 39M31 41Q35 39.5 39 42', '#00000038', 1.3)}
    <path d="M62 26L71 29.5L62 33Z" fill="${beak}" stroke-width="1.8"/>
    ${eye(55.5, 25, 3.2)}
    <ellipse cx="52.5" cy="32.5" rx="2.6" ry="1.5" fill="#ff9aa2" opacity=".6" stroke="none"/>
    <path d="M35 52V55.5M35 55.5L31.5 56.5M35 55.5L38.5 56.5M45 51V54.5M45 54.5L41.5 55.5M45 54.5L48.5 55.5" fill="none" stroke-width="1.8"/>
  `)
}

function cat(id, { main, belly, paw, stripes = '', face = '', ear = '#ffb3bd' }) {
  const body = 'M20 54Q15 36 30 28Q44 23 51 35Q57 46 53 54Z'
  return inkGroup(`
    <clipPath id="${id}-body"><path d="${body}"/></clipPath>
    <clipPath id="${id}-head"><circle cx="47" cy="26" r="13.5"/></clipPath>
    <path d="M20 52Q6 50 7 39Q8 31 14 33Q10 40 14 44Q18 47 23 46Z" fill="${main}"/>
    <path d="${body}" fill="${main}"/>
    <g clip-path="url(#${id}-body)" stroke="none">${belly}${stripes}</g>
    <path d="${body}" fill="none"/>
    <path d="M34 18L32 5L44 13Z" fill="${main}" stroke-width="2"/>
    <path d="M50 13L60 5L61 19Z" fill="${main}" stroke-width="2"/>
    <path d="M35.5 15L34.5 8.5L41.2 13Z" fill="${ear}" stroke="none"/>
    <path d="M52.5 13L59 8.5L59.5 17Z" fill="${ear}" stroke="none"/>
    <circle cx="47" cy="26" r="13.5" fill="${main}"/>
    <g clip-path="url(#${id}-head)" stroke="none">${face}</g>
    <circle cx="47" cy="26" r="13.5" fill="none"/>
    <ellipse cx="35" cy="53.5" rx="7" ry="4" fill="${paw}"/>
    <ellipse cx="47" cy="53.5" rx="7" ry="4" fill="${paw}"/>
    ${line('M38 31L29 29M38 33.5L29 34.5M56 31L65 29M56 33.5L65 34.5', INK, 1.2)}
    ${eye(42.5, 25, 3.1)}${eye(52.5, 25, 3.1)}
    <path d="M45.8 30.3Q47.5 29.6 49.2 30.3Q48.3 32.7 47.5 32.9Q46.7 32.7 45.8 30.3Z" fill="#f28b9b" stroke-width="1.3"/>
    ${line('M47.5 32.9Q46 35.6 43.6 34.7M47.5 32.9Q49 35.6 51.4 34.7', INK, 1.4)}
    <ellipse cx="38" cy="30.5" rx="2.5" ry="1.5" fill="#ff9aa2" opacity=".6" stroke="none"/>
    <ellipse cx="56.5" cy="30.5" rx="2.5" ry="1.5" fill="#ff9aa2" opacity=".6" stroke="none"/>
  `)
}

function dog(id, { main, cream, paw = cream, ears, face = '', bodyMarks = '', tail = '', tongue = '' }) {
  const body = 'M20 54Q15 36 30 28Q44 23 51 35Q57 46 53 54Z'
  return inkGroup(`
    <clipPath id="${id}-body"><path d="${body}"/></clipPath>
    <clipPath id="${id}-head"><circle cx="47" cy="26" r="13.5"/></clipPath>
    ${tail}
    <path d="${body}" fill="${main}"/>
    <g clip-path="url(#${id}-body)" stroke="none">${bodyMarks}</g>
    <path d="${body}" fill="none"/>
    ${ears}
    <circle cx="47" cy="26" r="13.5" fill="${main}"/>
    <g clip-path="url(#${id}-head)" stroke="none">${face}</g>
    <circle cx="47" cy="26" r="13.5" fill="none"/>
    <ellipse cx="35" cy="53.5" rx="7" ry="4" fill="${paw}"/>
    <ellipse cx="47" cy="53.5" rx="7" ry="4" fill="${paw}"/>
    <ellipse cx="53" cy="32.8" rx="9.5" ry="6.8" fill="${cream}" stroke-width="2"/>
    ${eye(41.5, 24.3, 2.7)}${eye(51.5, 24.3, 3)}
    <ellipse cx="59" cy="29.8" rx="3.3" ry="2.3" fill="#3a2a1e" stroke="none"/>
    ${tongue}
    ${line('M58 33.4Q55 36.8 51.5 35.3', INK, 1.5)}
    <ellipse cx="38.5" cy="29.5" rx="2.4" ry="1.4" fill="#ff9aa2" opacity=".6" stroke="none"/>
  `)
}

function redPanda() {
  const tail = 'M27 47Q13 53 6 44Q1 34 10 29Q21 26 28 37Z'
  const body = 'M21 54Q16 36 31 29Q45 25 51 36Q57 46 53 54Z'
  return `<g transform="translate(5 0)" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
    <clipPath id="redpanda-tail"><path d="${tail}"/></clipPath>
    <clipPath id="redpanda-body"><path d="${body}"/></clipPath>
    <clipPath id="redpanda-head"><circle cx="48" cy="26" r="13.5"/></clipPath>
    <path d="${tail}" fill="#cb6d37"/>
    <g clip-path="url(#redpanda-tail)" stroke="none">
      <path d="M8 25q5 11 1 25l5 1q4-13-1-26Z" fill="#6b3d2a"/>
      <path d="M17 24q5 12 1 27l5 2q4-14-1-28Z" fill="#6b3d2a"/>
      <path d="M1 29Q6 27 10 28L8 52Q1 45 1 29Z" fill="#6b3d2a"/>
    </g>
    <path d="${tail}" fill="none"/>
    <path d="${body}" fill="#cb6d37"/>
    <g clip-path="url(#redpanda-body)" stroke="none">
      <path d="M14 49Q31 43 58 48V60H14Z" fill="#5a3526"/>
    </g>
    <path d="${body}" fill="none"/>
    <path d="M35 18Q31 5 41 9Q44 10 44 14Z" fill="#cb6d37" stroke-width="2"/>
    <path d="M52 13Q59 5 61 13Q61 17 59 19Z" fill="#cb6d37" stroke-width="2"/>
    <path d="M36.5 14Q35 8.5 40 10.5Z" fill="#fff2e0" stroke="none"/>
    <path d="M54 12.5Q58 8.5 58.5 13.5Q57.5 15.5 56 16Z" fill="#fff2e0" stroke="none"/>
    <circle cx="48" cy="26" r="13.5" fill="#cb6d37"/>
    <g clip-path="url(#redpanda-head)" stroke="none">
      <path d="M31 31Q38 26 47 29Q56 26 65 31V44H31Z" fill="#fff6e8"/>
      ${dots('#fff6e8', [[41.5, 19.8, 3.6], [53.5, 19.4, 3.6]])}
    </g>
    <circle cx="48" cy="26" r="13.5" fill="none"/>
    <ellipse cx="48" cy="33.2" rx="8.6" ry="6.2" fill="#fff6e8" stroke="none"/>
    <path d="M44.4 27.5Q41.8 31 42.8 35.5M52.6 27.5Q55.2 31 54.2 35.5" fill="none" stroke="#8c4528" stroke-width="2.4"/>
    ${eye(42.5, 25.2, 2.9)}${eye(52.5, 24.8, 3)}
    <ellipse cx="48" cy="31" rx="3.1" ry="2.2" fill="#3a2a1e" stroke="none"/>
    ${line('M48 33Q46.5 35.8 44 34.8M48 33Q49.5 35.8 52 34.8', INK, 1.5)}
    <ellipse cx="47" cy="53.5" rx="6.5" ry="4" fill="#5a3526"/>
    <ellipse cx="37" cy="53.5" rx="6.5" ry="4" fill="#5a3526"/>
    <ellipse cx="37.5" cy="31.5" rx="2.5" ry="1.5" fill="#ff9aa2" opacity=".65" stroke="none"/>
    <ellipse cx="57.5" cy="31.5" rx="2.5" ry="1.5" fill="#ff9aa2" opacity=".65" stroke="none"/>
  </g>`
}

function deer() {
  const fur = '#d4975a',
    dark = '#b87a40',
    cream = '#fff2dc',
    hoof = '#4a3526'
  const body = 'M14 34Q14 25 31 24.5Q47 25 49 33Q50 42 32 43Q15 43 14 34Z'
  return inkGroup(`
    <clipPath id="deer-body"><path d="${body}"/></clipPath>
    <path d="M15 30Q8 26 7 32Q9 37 16 36Z" fill="${cream}"/>
    <path d="M20 40V55h4.6V40Z" fill="${dark}"/><path d="M39 40V55h4.6V40Z" fill="${dark}"/>
    <path d="M26 41V56.5h4.8V41Z" fill="${fur}"/><path d="M45 40V56.5h4.8V40Z" fill="${fur}"/>
    <path d="M20 52.4h4.6V55H20ZM39 52.4h4.6V55H39ZM26 53.9h4.8v2.6H26ZM45 53.9h4.8v2.6H45Z" fill="${hoof}" stroke="none"/>
    <path d="M39 32Q42 21 46 13L57 15Q56 26 49 37Z" fill="${fur}"/>
    <path d="${body}" fill="${fur}"/>
    <g clip-path="url(#deer-body)" stroke="none">
      <path d="M12 38.5Q32 42 51 37V46H12Z" fill="${cream}"/>
      ${dots(cream, [[22, 29.5, 1.4], [29, 28, 1.4], [36, 29, 1.4], [25, 34, 1.4], [32, 33.5, 1.4], [40, 32.5, 1.4], [19, 34, 1.4]])}
    </g>
    <path d="${body}" fill="none"/>
    <path d="M45 10Q38 2 35 5Q37 12 44 14Z" fill="${fur}"/>
    <path d="M57 7Q61 0 66 2Q65 8 60 11Z" fill="${fur}"/>
    <path d="M43.5 10.5Q39.5 5.5 38 6.5Q39.5 10.5 43 12Z" fill="#ffc9b8" stroke="none"/>
    <path d="M58.5 7.5Q61 3.5 63.5 4Q63 7 60.5 9Z" fill="#ffc9b8" stroke="none"/>
    ${line('M49 6Q48 3 45 1.5M49 4Q51 2.5 52 1M55.5 5.5Q56.5 3 59 1.5', INK, 1.8)}
    <ellipse cx="53" cy="14" rx="10" ry="8.5" fill="${fur}"/>
    <ellipse cx="62" cy="17" rx="5.6" ry="4.3" fill="${cream}"/>
    <ellipse cx="66" cy="15.6" rx="2.4" ry="1.8" fill="#3a2a1e" stroke="none"/>
    ${eye(56, 12.5, 2.7)}
    <ellipse cx="53.5" cy="19" rx="2.5" ry="1.5" fill="#ff9aa2" opacity=".6" stroke="none"/>
    ${line('M64.5 20Q63 22 61 21', INK, 1.4)}
  `)
}

function sheep() {
  const wool = '#fffaf0',
    shade = '#e6d9c4',
    face = '#ffe8d2',
    leg = '#6b564a',
    hoof = '#3d2f29'
  const body = 'M13 37a7 7 0 0 1 2-12a8 8 0 0 1 12-7a9 9 0 0 1 15 1a7.5 7.5 0 0 1 9 9a7 7 0 0 1-3 12a8 8 0 0 1-13 4a8.5 8.5 0 0 1-14-1a7 7 0 0 1-8-6Z'
  return inkGroup(`
    <path d="M19 41V55h5V41Z" fill="${leg}"/><path d="M37 41V55h5V41Z" fill="${leg}"/>
    <path d="M26 42V56.5h5.2V42Z" fill="${leg}"/><path d="M43 40V56.5h5.2V40Z" fill="${leg}"/>
    <path d="M19 52.4h5V55h-5ZM37 52.4h5V55h-5ZM26 53.9h5.2v2.6H26ZM43 53.9h5.2v2.6H43Z" fill="${hoof}" stroke="none"/>
    <path d="${body}" fill="${wool}"/>
    ${line('M21 31q3-3 6 0M30 27q3-3 6 0M27 38q3-3 6 0M37 36q3-3 6 0', shade, 1.8)}
    <path d="M47 26Q40 26 40 32Q43 35 48 32Z" fill="${face}"/>
    <path d="M64 26Q71 26 71 32Q68 35 63 32Z" fill="${face}"/>
    <path d="M45.5 28.5Q42.5 28.5 42.5 31Q44.5 32.5 46.5 31Z" fill="#ffc4b4" stroke="none"/>
    <path d="M65.5 28.5Q68.5 28.5 68.5 31Q66.5 32.5 64.5 31Z" fill="#ffc4b4" stroke="none"/>
    <ellipse cx="55.5" cy="31" rx="9" ry="9.5" fill="${face}"/>
    <path d="M45.5 26a5 5 0 0 1 5-7.5a6.5 6.5 0 0 1 11 0.5a5 5 0 0 1 3.5 8Q58 24.5 55.5 25.5Q52 24 45.5 26Z" fill="${wool}"/>
    ${eye(51.3, 32, 2.5)}${eye(59.7, 32, 2.5)}
    <ellipse cx="55.5" cy="36" rx="2.2" ry="1.5" fill="#f29a9a" stroke-width="1.2"/>
    ${line('M55.5 37.5Q54 39.6 52.2 38.8M55.5 37.5Q57 39.6 58.8 38.8', INK, 1.4)}
    <ellipse cx="48.5" cy="36.5" rx="2.3" ry="1.4" fill="#ff9aa2" opacity=".6" stroke="none"/>
    <ellipse cx="62.5" cy="36.5" rx="2.3" ry="1.4" fill="#ff9aa2" opacity=".6" stroke="none"/>
  `)
}

function alpaca() {
  const wool = '#f8e7c9',
    shade = '#e3cba2',
    face = '#fff3e0'
  const body = 'M13 37a6 6 0 0 1 3-10a7 7 0 0 1 10-5a8 8 0 0 1 12 0a7 7 0 0 1 9 7a7 7 0 0 1-2 12a8 8 0 0 1-12 4a9 9 0 0 1-13-1a7 7 0 0 1-7-7Z'
  return inkGroup(`
    <circle cx="12.5" cy="34" r="4.6" fill="${wool}"/>
    <path d="M18 42V56h5V42Z" fill="${shade}"/><path d="M34 42V56h5V42Z" fill="${shade}"/>
    <path d="M25 43V57.5h5.2V43Z" fill="${wool}"/><path d="M40 42V57.5h5.2V42Z" fill="${wool}"/>
    <path d="M38 33Q40 19 45 10L56 11Q55 25 46 38Z" fill="${wool}"/>
    <path d="${body}" fill="${wool}"/>
    ${line('M20 31q3-3 6 0M29 28q3-3 6 0M26 38q3-3 6 0M35 37q3-3 6 0', shade, 1.8)}
    <path d="M45 7L44 0.5L50 4.5Z" fill="${wool}"/>
    <path d="M54 4.5L60 0.5L59.5 7.5Z" fill="${wool}"/>
    <path d="M46 6L45.6 3L48.3 5Z" fill="#ffc9b8" stroke="none"/>
    <path d="M55.6 5L58.5 3L58.3 6Z" fill="#ffc9b8" stroke="none"/>
    <ellipse cx="52" cy="12" rx="9.5" ry="7.5" fill="${wool}"/>
    <path d="M46.5 7.5a3.5 3.5 0 0 1 4-4.5a4 4 0 0 1 6.5 1a3 3 0 0 1 1 5Q52 7 46.5 7.5Z" fill="${wool}"/>
    <ellipse cx="60.5" cy="14.5" rx="5" ry="4" fill="${face}"/>
    <ellipse cx="64" cy="13.3" rx="1.6" ry="1.2" fill="#8a5a4a" stroke="none"/>
    ${eye(55.5, 11.5, 2.5)}
    <ellipse cx="52.5" cy="16.5" rx="2.4" ry="1.4" fill="#ff9aa2" opacity=".6" stroke="none"/>
    ${line('M63 16.8Q61.6 18.6 60 17.6', INK, 1.4)}
  `)
}

function peacock() {
  const blue = '#2f7fe0',
    deep = '#1b57ad',
    teal = '#1f93a3',
    green = '#2f9d6b',
    gold = '#e3ad42',
    beak = '#f2b84b',
    leg = '#c9a26b'
  // One feather is drawn pointing up from the fan's hinge and rotated into place.
  const feather = (angle, len, w, r) =>
    `<g transform="rotate(${angle} 40 42)"><ellipse cx="40" cy="${42 - len / 2}" rx="${w}" ry="${len / 2}" fill="${green}"/><circle cx="40" cy="${43.5 - len + r}" r="${r}" fill="${gold}"/><circle cx="40" cy="${43.5 - len + r}" r="${r * 0.55}" fill="#2a5fc4" stroke="none"/></g>`
  const fan = [-80, -60, -40, -20, 0, 20, 40, 60, 80].map((a) => feather(a, 29, 5.6, 3.8)).join('')
  const inner = [-70, -50, -30, -10, 10, 30, 50, 70].map((a) => feather(a, 19, 4.8, 2.6)).join('')
  return inkGroup(`
    <g stroke-width="1.6">${fan}${inner}</g>
    <path d="M37 49V56.5M43 49V56.5M37 56.5l-2.6 1M37 56.5l2.6 1M43 56.5l-2.6 1M43 56.5l2.6 1" fill="none" stroke="${leg}" stroke-width="2"/>
    <path d="M33 36Q29 43 34 49M47 36Q51 43 46 49" fill="none" stroke="${deep}" stroke-width="2"/>
    <path d="M36.5 37V24h7V37Z" fill="${blue}"/>
    <ellipse cx="40" cy="41" rx="8.5" ry="9.5" fill="${blue}"/>
    <path d="M32.5 43Q40 50 47.5 43Q46 50.5 40 50.5Q34 50.5 32.5 43Z" fill="${teal}" stroke="none"/>
    <circle cx="40" cy="20.5" r="6.2" fill="${blue}"/>
    <path d="M37.7 22h4.6L40 26.8Z" fill="${beak}" stroke-width="1.6"/>
    ${eye(36.9, 19.6, 2.2)}${eye(43.1, 19.6, 2.2)}
    <path d="M40 14.5V9.8M37 15L35.4 10.8M43 15L44.6 10.8" fill="none" stroke="${deep}" stroke-width="1.5"/>
    ${dots(teal, [[40, 8.9, 1.5], [35, 9.9, 1.4], [45, 9.9, 1.4]])}
    <ellipse cx="34.2" cy="23.6" rx="1.8" ry="1.1" fill="#ff9aa2" opacity=".6" stroke="none"/>
    <ellipse cx="45.8" cy="23.6" rx="1.8" ry="1.1" fill="#ff9aa2" opacity=".6" stroke="none"/>
  `)
}

function squirrel() {
  const fur = '#d9743a',
    dark = '#b85a28',
    cream = '#fff0d8',
    tail = '#c9682f',
    tip = '#f2b070'
  const tailPath = 'M28 52Q10 55 6 40Q3 24 14 15Q24 9 29 17Q32 25 26 30Q20 34 22 41Q23 46 29 45Z'
  const body = 'M25 55Q20 41 31 35Q42 32 46 43Q48 51 45 55Z'
  return inkGroup(`
    <clipPath id="squirrel-tail"><path d="${tailPath}"/></clipPath>
    <clipPath id="squirrel-body"><path d="${body}"/></clipPath>
    <path d="${tailPath}" fill="${tail}"/>
    <g clip-path="url(#squirrel-tail)" stroke="none"><circle cx="22" cy="16" r="8.5" fill="${tip}"/></g>
    <path d="${tailPath}" fill="none"/>
    ${line('M25 31Q17 32 16 40', INK, 1.6)}
    <path d="${body}" fill="${fur}"/>
    <g clip-path="url(#squirrel-body)" stroke="none"><path d="M31 57Q32 44 41 43Q47 46 47 57Z" fill="${cream}"/></g>
    <path d="${body}" fill="none"/>
    <path d="M38 22L36 9L46 17Z" fill="${fur}"/>
    <path d="M51 17L60 8L60 22Z" fill="${fur}"/>
    <path d="M39.5 18.5L38.5 12.5L43.5 16.5Z" fill="#ffc9b8" stroke="none"/>
    <path d="M53.5 16.5L58 11.5L58 18.5Z" fill="#ffc9b8" stroke="none"/>
    <circle cx="48" cy="30" r="12.5" fill="${fur}"/>
    <ellipse cx="49" cy="36" rx="9" ry="6.2" fill="${cream}" stroke="none"/>
    ${eye(43.2, 29.5, 2.9)}${eye(53.2, 29.2, 3)}
    <ellipse cx="48.8" cy="33.8" rx="2.7" ry="1.9" fill="#3a2a1e" stroke="none"/>
    ${line('M48.8 35.7Q47.3 38.3 44.8 37.4M48.8 35.7Q50.3 38.3 52.8 37.4', INK, 1.5)}
    <ellipse cx="39.5" cy="35.5" rx="2.4" ry="1.4" fill="#ff9aa2" opacity=".65" stroke="none"/>
    <ellipse cx="57.5" cy="35.5" rx="2.4" ry="1.4" fill="#ff9aa2" opacity=".65" stroke="none"/>
    <ellipse cx="33" cy="55" rx="8" ry="3.6" fill="${dark}"/>
    <ellipse cx="45.5" cy="51" rx="3.6" ry="5" fill="${fur}"/>
  `)
}

// ── Insects (top view) ──────────────────────────────────────────────
function ladybug() {
  return inkGroup(`
    <path d="M34 19L29 12M46 19L51 12" fill="none" stroke-width="1.6"/>
    <circle cx="29" cy="12" r="1.8" fill="${INK}" stroke="none"/><circle cx="51" cy="12" r="1.8" fill="${INK}" stroke="none"/>
    <path d="M27 25Q22 29 21 35M53 25Q58 29 59 35M23 42L15 47M57 42L65 47M28 47L22 55M52 47L58 55" fill="none" stroke-width="2"/>
    <circle cx="40" cy="20" r="6.5" fill="#2f2a28"/>
    <ellipse cx="40" cy="35" rx="18" ry="16" fill="#e8533f"/>
    <path d="M40 20V51" fill="none"/>
    ${dots('#2f2a28', [[32, 30, 3.2], [48, 30, 3.2], [31, 40, 2.8], [49, 40, 2.8], [34, 23.5, 2], [46, 23.5, 2]])}
    <ellipse cx="32" cy="27" rx="4" ry="2.2" fill="#ff8f7a" opacity=".8" stroke="none" transform="rotate(-28 32 27)"/>
  `)
}

function bee() {
  return inkGroup(`
    <clipPath id="bee-body"><ellipse cx="40" cy="38" rx="11.5" ry="14"/></clipPath>
    <path d="M37 23Q22 8 13 13Q7 19 20 26Q29 29 37 28Z" fill="#eaf5f7" opacity=".9"/>
    <path d="M43 23Q58 8 67 13Q73 19 60 26Q51 29 43 28Z" fill="#eaf5f7" opacity=".9"/>
    <path d="M37 28Q22 26 15 33Q16 39 30 37Q36 35 39 31Z" fill="#eaf5f7" opacity=".85"/>
    <path d="M43 28Q58 26 65 33Q64 39 50 37Q44 35 41 31Z" fill="#eaf5f7" opacity=".85"/>
    ${line('M35 24Q25 15 17 15M45 24Q55 15 63 15', '#a9c7cf', 1.2)}
    <path d="M36 14Q32 8 29 7M44 14Q48 8 51 7" fill="none" stroke-width="1.6"/>
    <circle cx="29" cy="7" r="1.8" fill="${INK}" stroke="none"/><circle cx="51" cy="7" r="1.8" fill="${INK}" stroke="none"/>
    <path d="M29 27L20 24M28 33L19 36M31 44L24 50M51 27L60 24M52 33L61 36M49 44L56 50" fill="none" stroke-width="1.8"/>
    <path d="M37 50L40 56L43 50Z" fill="#4a3a2c"/>
    <ellipse cx="40" cy="38" rx="11.5" ry="14" fill="#ffd24a"/>
    <g clip-path="url(#bee-body)" stroke="none">
      <path d="M26 30H54V35H26ZM26 39H54V44H26Z" fill="#4a3a2c"/>
    </g>
    <ellipse cx="40" cy="38" rx="11.5" ry="14" fill="none"/>
    <circle cx="40" cy="24" r="8" fill="#ffcf48"/>
    <circle cx="40" cy="15.5" r="5.5" fill="#4a3a2c"/>
    <circle cx="37.8" cy="14.5" r="1.3" fill="#fff" stroke="none"/><circle cx="42.2" cy="14.5" r="1.3" fill="#fff" stroke="none"/>
  `)
}

function firefly() {
  return inkGroup(`
    <circle cx="40" cy="44" r="14" fill="#d7ff62" opacity=".32" stroke="none"/>
    <path d="M37 11Q33 5 29 5M43 11Q47 5 51 5" fill="none" stroke-width="1.6"/>
    <circle cx="29" cy="5" r="1.8" fill="#3a3a30" stroke="none"/><circle cx="51" cy="5" r="1.8" fill="#3a3a30" stroke="none"/>
    <path d="M33 24Q25 31 22 39M47 24Q55 31 58 39M34 33Q26 41 25 49M46 33Q54 41 55 49" fill="none" stroke-width="1.8"/>
    <ellipse cx="40" cy="44.5" rx="10" ry="10.5" fill="#d9ff5e"/>
    <ellipse cx="40" cy="34" rx="9.5" ry="13" fill="#4a4a3d"/>
    ${line('M40 23V45M35.5 26Q36.5 34 35.5 43M44.5 26Q43.5 34 44.5 43', '#33342a', 1.4)}
    <circle cx="40" cy="23" r="7" fill="#c96b3a"/>
    <circle cx="40" cy="15" r="5.5" fill="#3d3d33"/>
    <circle cx="37.8" cy="14" r="1.3" fill="#fff" stroke="none"/><circle cx="42.2" cy="14" r="1.3" fill="#fff" stroke="none"/>
  `)
}

function dragonfly() {
  return inkGroup(`
    <path d="M38 20Q22 8 7 12Q5 17 38 23Z" fill="#dcf4fa" opacity=".92"/>
    <path d="M42 20Q58 8 73 12Q75 17 42 23Z" fill="#dcf4fa" opacity=".92"/>
    <path d="M38 24Q21 28 11 37Q15 41 38 28Z" fill="#dcf4fa" opacity=".9"/>
    <path d="M42 24Q59 28 69 37Q65 41 42 28Z" fill="#dcf4fa" opacity=".9"/>
    ${line('M36 21L12 14M44 21L68 14M36 26L18 35M44 26L62 35', '#9fc5cf', 1.2)}
    <path d="M38.5 26L38 52Q40 58 42 52L41.5 26Z" fill="#4d9fb2"/>
    ${line('M38.4 34h3.2M38.3 40h3.4M38.2 46h3.6', '#33788a', 1.4)}
    <ellipse cx="40" cy="23" rx="6" ry="8.5" fill="#59b6c9"/>
    <path d="M38 9L36 5M42 9L44 5" fill="none" stroke-width="1.5"/>
    <circle cx="36" cy="13" r="5.2" fill="#7fd0e8"/>
    <circle cx="44" cy="13" r="5.2" fill="#7fd0e8"/>
    <circle cx="36.6" cy="13" r="2.4" fill="#35464e" stroke="none"/>
    <circle cx="43.4" cy="13" r="2.4" fill="#35464e" stroke="none"/>
    <circle cx="35.8" cy="12.2" r="0.8" fill="#fff" stroke="none"/>
    <circle cx="42.6" cy="12.2" r="0.8" fill="#fff" stroke="none"/>
  `)
}

function beetle() {
  return inkGroup(`
    <path d="M36 15Q33 8 31 4Q37 4 40 9Q43 4 49 4Q47 8 44 15Z" fill="#4f3726"/>
    <path d="M34 23Q27 29 22 38M34 31Q25 37 21 47M35 39Q27 46 25 54M46 23Q53 29 58 38M46 31Q55 37 59 47M45 39Q53 46 55 54" fill="none" stroke-width="2.2"/>
    <path d="M32 27Q25 30 20 34M48 27Q55 30 60 34" fill="none" stroke-width="2.2"/>
    <ellipse cx="40" cy="40" rx="14.5" ry="15" fill="#6b4a33"/>
    <path d="M40 25V55" fill="none" stroke="#3e2c1e" stroke-width="1.8"/>
    <ellipse cx="40" cy="27" rx="11.5" ry="8" fill="#5a3d2b"/>
    <path d="M28.5 31Q40 37 51.5 31" fill="none" stroke="#3e2c1e" stroke-width="1.6"/>
    <ellipse cx="40" cy="17.5" rx="6.5" ry="5" fill="#4f3726"/>
    <ellipse cx="34" cy="35" rx="4.5" ry="3" fill="#8a6448" opacity=".55" stroke="none" transform="rotate(-20 34 35)"/>
    <circle cx="36.5" cy="17" r="1.3" fill="#fff" stroke="none"/><circle cx="43.5" cy="17" r="1.3" fill="#fff" stroke="none"/>
  `)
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
  泥鳅: fish('loach', {
    body: 'M11 31Q24 21 44 21Q64 23 74 30Q64 38 44 39Q24 39 11 31Z',
    fill: '#9b8a55',
    belly: '<path d="M8 33Q42 37 78 32V44H8Z" fill="#e6d9ad"/>',
    fins:
      fin('M14 31L5 19Q10 31 5 43Z', '#857544') +
      fin('M40 22Q47 13 56 23Z', '#857544') +
      fin('M39 38Q39 45 48 39.5Z', '#857544') +
      fin('M29 38Q28 44 36 39.5Z', '#857544'),
    marks:
      line('M20 28.5Q44 25.5 66 27.5', '#6f6238', 2.4) +
      dots('#6f6238', [[27, 32, 1.2], [36, 30.5, 1.1], [45, 31, 1.2], [54, 30.5, 1.1]]) +
      line('M30 34.5q2 1.5 4 0M38 34.7q2 1.5 4 0M46 34.4q2 1.5 4 0M54 33.8q2 1.5 4 0', '#c2b585', 1.2),
    gill: 'M61 25Q59 30 61 35',
    eye: [67, 27.5, 3],
    mouth: 'M73 30.5Q70.5 32.5 68.5 31.5',
    extra:
      fin('M55 33Q50 35.5 52 40Q57 38.5 58 33.5Z', '#857544', 'stroke-width="1.8"') +
      line('M72 31.5Q76 33 77.5 36M70 32.5Q73 35.5 73 39M72 29.5Q75.5 28 77 25.5', INK, 1.7),
  }),
  草鱼: fish('grasscarp', {
    body: 'M14 30Q28 16 52 17Q69 19 75 29Q69 40 52 41Q28 42 14 30Z',
    fill: '#93a75e',
    belly: '<path d="M12 34Q47 39 76 33V52H12Z" fill="#edf0cc"/>',
    fins:
      fin('M16 30L3 18Q9 30 3 43Z', '#738848') +
      fin('M33 19Q42 7 55 18Z', '#738848') +
      fin('M41 40Q39 48 48 44Z', '#738848') +
      fin('M29 39Q27 46 35 43Z', '#738848'),
    marks: scales('#6f8446', 'M30 24q5 3.5 0 7M38 23q5 3.5 0 7M46 23q5 3.5 0 7M54 24q5 3.5 0 7M33 30q5 3.5 0 7M41 29q5 3.5 0 7M49 29q5 3.5 0 7M57 30q5 3.5 0 7M37 35q5 3 0 6M45 35q5 3 0 6M53 35q5 3 0 6'),
    gill: 'M61 22Q58 30 61 37',
    eye: [66, 25.5, 3.2],
    mouth: 'M74.3 30Q71.5 32.5 69 31.5',
    extra: fin('M55 34Q49 37 51 43Q57 41 58 35Z', '#738848', 'stroke-width="1.8"'),
  }),
  鲶鱼: fish('catfish', {
    body: 'M12 31Q22 24 42 25Q56 25 63 20Q72 20 74 31Q72 41 62 40Q54 37 42 36Q22 37 12 31Z',
    fill: '#6f6359',
    belly: '<path d="M10 33Q42 37 76 33V44H10Z" fill="#c0b4a3"/>',
    fins:
      fin('M14 31L4 21Q9 31 4 41Q9 42 14 31Z', '#5b5048') +
      fin('M32 26Q35 13 47 29Z', '#5b5048') +
      fin('M28 36Q28 46 40 40Z', '#5b5048') +
      fin('M24 34Q22 41 30 38Z', '#5b5048'),
    marks:
      dots('#544940', [[24, 29, 2.2], [33, 31, 2.6], [42, 29, 2.4], [50, 32, 2.2], [60, 27, 2.6], [68, 25, 2.2], [64, 36, 2.4], [36, 34, 1.8]]) +
      dots('#8d8071', [[28, 27, 1.4], [45, 33, 1.3], [56, 31, 1.5], [40, 27, 1.2]]),
    gill: 'M59 24Q56 31 59 37',
    eye: [66, 27.2, 2.8],
    mouth: 'M73.4 31.8Q66 35.8 57 32.5',
    extra:
      fin('M52 34Q46 38 48 43Q54 41 55 35Z', '#5b5048', 'stroke-width="1.8"') +
      line('M71 34Q76 37 77.5 42M67 35Q70 40 69 45M71 24Q76 22 77.5 18M68 23.5Q72 20 73 15.5', INK, 1.7),
  }),
  鳜鱼: fish('mandarin', {
    body: 'M17 31Q19 13 42 11Q62 11 70 24Q74 32 67 40Q56 49 40 48Q23 47 17 31Z',
    fill: '#d3a94b',
    belly: '<path d="M15 38Q44 44 73 36V54H15Z" fill="#f7e3a4"/>',
    fins:
      fin('M19 31L6 17Q12 31 6 45Z', '#b98a35') +
      fin('M27 15L28.5 6L32 11.5L35 4L38 10L42 3.5L45 9.5L49 4.5L52 10.5L56 7.5L60 15Z', '#a8782c') +
      fin('M40 47Q38 54 48 50Z', '#b98a35') +
      fin('M27 43Q24 50 34 47Z', '#b98a35'),
    marks:
      '<path d="M24 22Q31 18 37 22Q36 28 29 29Q23 27 24 22Z" fill="#7c5a2b"/>' +
      '<path d="M40 17Q48 15 53 20Q51 26 44 26Q39 23 40 17Z" fill="#7c5a2b"/>' +
      '<path d="M30 34Q37 30 43 34Q42 40 35 41Q29 39 30 34Z" fill="#7c5a2b"/>' +
      '<path d="M46 32Q53 29 58 33Q57 38 50 39Q45 36 46 32Z" fill="#7c5a2b"/>' +
      '<path d="M20 30Q24 27 27 30Q25 35 21 35Z" fill="#7c5a2b"/>' +
      '<path d="M58 11Q65 20 63 36L67 35Q70 22 63 10Z" fill="#4f3b22"/>' +
      dots('#f2d68a', [[33, 26, 1], [45, 29, 1], [50, 24, 1], [38, 37, 1], [55, 37, 1], [26, 38, 1]]),
    gill: 'M55 23Q52 32 55 40',
    eye: [62.5, 25.5, 3.4],
    mouth: 'M71.6 32.5Q66.5 36 60 33',
    extra: fin('M51 37Q43 41 45 48Q54 46 56 38Z', '#c1953f', 'stroke-width="1.8"'),
  }),
  鲭鱼: fish('scomber', {
    body: 'M10 30Q28 21 52 22Q70 24 76 30Q70 36 52 38Q28 39 10 30Z',
    fill: '#5f9fb5',
    belly: '<path d="M8 32Q44 34.5 78 31.5V46H8Z" fill="#eef4f5"/>',
    fins:
      fin('M13 30Q5 19 4 21Q10 30 4 40Q5 42 13 30Z', '#3f7c93') +
      fin('M26 24L30 14L35 22.5L39 13.5L43 22L47 15L50 23Z', '#3f7c93') +
      fin('M52 23L58 15L62 25Z', '#3f7c93') +
      fin('M40 38Q39 44 46 41Z', '#3f7c93') +
      fin('M29 37Q27 43 34 40.5Z', '#3f7c93'),
    marks:
      line('M22 27.5q4-2.4 8 0t8 0t8 0t8 0t8 0', '#2c5a70', 2.2) +
      line('M27 30.5q4-2.2 8 0t8 0t8 0t8 0', '#2c5a70', 2.2) +
      line('M36 25q4-2 8 0t8 0t8 0', '#3d7187', 1.8),
    gill: 'M63 25Q61 30.5 63 35.5',
    eye: [68.5, 27.8, 3],
    mouth: 'M75.4 31Q71 32.8 68 32',
    extra:
      fin('M57 32Q52 35 54 39Q58.5 37.5 59.5 33Z', '#3f7c93', 'stroke-width="1.8"') +
      fin('M52 22.8L54 18.5L56.5 23.3Z', '#ffd24a', 'stroke-width="1.4"') +
      fin('M58 23.6L60 19.5L62.5 24.5Z', '#ffd24a', 'stroke-width="1.4"') +
      fin('M64 25.2L66 21.5L68.2 26.6Z', '#ffd24a', 'stroke-width="1.4"') +
      fin('M52 37.4L53.5 41.5L56.5 37.6Z', '#ffd24a', 'stroke-width="1.4"') +
      fin('M58 36.6L59.5 40.6L62.5 36.2Z', '#ffd24a', 'stroke-width="1.4"') +
      fin('M64 35.4L65.5 39L68 34.6Z', '#ffd24a', 'stroke-width="1.4"'),
  }),
  河豚: fish('puffer', {
    body: 'M43 10Q61 10 64 30Q61 50 43 50Q24 50 22 30Q25 10 43 10Z',
    fill: '#d9b65c',
    belly: '<path d="M20 36Q43 43 66 36V54H20Z" fill="#fff6dd"/>',
    fins:
      fin('M24 30L10 19Q15 30 10 42Z', '#c49b45') +
      fin('M34 12L33 6L37 11Z', '#c9a24c') +
      fin('M43 10.5L43 4.5L47 10.5Z', '#c9a24c') +
      fin('M51 11.5L53 5.5L55 12.5Z', '#c9a24c') +
      fin('M23 22L18 17L26 18Z', '#c9a24c') +
      fin('M22 38L17 43L25 42Z', '#c9a24c') +
      fin('M34 48.5L33 54.5L38 49.5Z', '#c9a24c') +
      fin('M43 49.5L43 55.5L47 49.5Z', '#c9a24c') +
      fin('M51 48.5L53 54L55 47.5Z', '#c9a24c') +
      fin('M60 20L66 15L62 24Z', '#c9a24c') +
      fin('M61 40L66 45L59 43Z', '#c9a24c'),
    marks:
      dots('#a87f3c', [[33, 20, 2], [40, 16, 1.6], [48, 18, 2.2], [55, 23, 1.8], [30, 27, 1.8], [56, 30, 1.8], [34, 33, 1.6], [47, 25, 1.4], [40, 22, 1.2]]) +
      dots('#f4e3ad', [[37, 19, 1.3], [52, 19, 1.2], [28, 34, 1.2], [45, 29, 1.2], [59, 26, 1.1]]),
    gill: '',
    eye: [56.5, 25, 3.8],
    mouth: 'M65 34Q62 37 58.5 35',
    extra: fin('M51 35Q45 37 46 42Q52 41 54 36Z', '#c49b45', 'stroke-width="1.8"') +
      line('M64.5 31.5q1.6 1.2 0 2.4', INK, 1.6),
  }),
  石斑鱼: fish('grouper', {
    body: 'M15 31Q20 15 42 14Q62 14 71 24Q76 31 70 39Q60 47 42 47Q22 46 15 31Z',
    fill: '#b56a52',
    belly: '<path d="M13 36Q44 42 74 34V52H13Z" fill="#eac0a8"/>',
    fins:
      fin('M17 31L4 18Q10 31 4 45Z', '#96513f') +
      fin('M25 19L27 10L31 16L34 8L38 15L42 7.5L46 14.5L50 8L54 14.5L57 10L60 17Z', '#96513f') +
      fin('M40 46Q38 54 48 49.5Z', '#a65c48') +
      fin('M27 44Q24 51 34 47.5Z', '#a65c48'),
    marks:
      dots('#7c4033', [[26, 24, 2.2], [33, 19, 2], [41, 18.5, 2.4], [49, 19, 2], [57, 21, 2.2], [30, 32, 2.2], [39, 28, 2.6], [47, 27, 2.2], [55, 27, 2.4], [63, 25, 1.8], [35, 40, 2.2], [44, 37, 2.4], [52, 36, 2], [58, 42, 2.2], [48, 43, 1.8]]) +
      dots('#e3a58c', [[33, 24, 1.2], [45, 22, 1.3], [52, 32, 1.2], [27, 38, 1.2], [61, 34, 1.2]]),
    gill: 'M60 22Q57 31 60 39',
    eye: [65.5, 25.3, 3.4],
    mouth: 'M72.4 33.5Q64 39 54 34.5',
    extra:
      line('M65 36.2Q59 38.5 54 35.8', INK, 1.5) +
      fin('M53 34Q44 37 46 45Q55 43 57 35Z', '#a65c48', 'stroke-width="1.8"'),
  }),
  金枪鱼: fish('tuna', {
    body: 'M12 30Q28 14 56 15Q72 17 77 30Q72 43 56 45Q28 46 12 30Z',
    fill: '#3f5f8f',
    belly: '<path d="M10 32Q46 33.5 78 31V49H10Z" fill="#dfe8ee"/>',
    fins:
      fin('M15 30Q5 13 3 15Q9 30 3 45Q5 47 15 30Z', '#2c446c') +
      fin('M33 17Q43 5 52 16Z', '#2c446c') +
      fin('M56 16.5L64 13L66 21Z', '#2c446c') +
      fin('M41 43.5Q39 51 49 46Z', '#2c446c') +
      fin('M29 42Q27 49 36 45Z', '#2c446c'),
    marks:
      line('M14 29.5Q45 25 74 26.5', '#ffd24a', 2.2) +
      line('M18 30.5l3-.4M25 29.9l3-.3M32 29.2l3-.2M39 28.6l3-.1M46 28.1h3M53 27.8l3 .1', '#c9a13a', 1.2) +
      '<path d="M18 15Q40 12 60 25Q40 20 18 22Z" fill="#2c446c" opacity=".35"/>',
    gill: 'M65 21Q62 30 65 38',
    eye: [69.5, 26.5, 3.2],
    mouth: 'M76.4 30.8Q72.5 33.2 68.8 32.2',
    extra:
      fin('M50 34Q43 40 46 46Q55 43 57 35Z', '#314d7a', 'stroke-width="1.8"') +
      fin('M58.5 16.4L60.8 12.2L63.2 18Z', '#ffd24a', 'stroke-width="1.4"') +
      fin('M64.5 18.4L67 14.5L69 20.4Z', '#ffd24a', 'stroke-width="1.4"') +
      fin('M58 43.5L60 47.8L62.5 42.5Z', '#ffd24a', 'stroke-width="1.4"') +
      fin('M64 41.5L66 45.5L68.5 39.8Z', '#ffd24a', 'stroke-width="1.4"'),
  }),
  凤蝶: butterfly(
    fin('M39 28Q35 7 19 5Q6 7 7 18Q12 30 39 32Z', '#ffdc4a', 'stroke="#2b2a26" stroke-width="4.6"') +
      fin('M37 27Q33 12 20 10Q11 12 12 20Q17 27 37 29Z', '#ffe978', 'stroke="none"') +
      line('M34 27Q26 17 16 13M34 28Q23 24 12 24', '#e0a62c', 1.4) +
      dots('#2b2a26', [[14, 13.5, 1.5], [10.5, 19, 1.3]]) +
      fin('M39 31Q17 30 13 39Q12 47 19 50Q20 56 13 59Q23 59 25 52Q34 51 39 35Z', '#ffdc4a', 'stroke="#2b2a26" stroke-width="4.6"') +
      fin('M35 34Q21 34 18 40Q17 45 21 47Q33 46 35 36Z', '#ffe978', 'stroke="none"') +
      dots('#8fd0f0', [[20, 43.5, 1.8]]) +
      dots('#ff9a3d', [[24.5, 46, 1.5]]) +
      line('M35 35Q25 36 20 42', '#e0a62c', 1.3),
    '#2b2a26',
  ),
  白粉蝶: butterfly(
    fin('M39 28Q35 7 20 6Q8 8 9 19Q14 30 39 31Z', '#fffdf6') +
      fin('M9 19Q8 9 19 6Q24 6 27 8Q17 10 13 21Z', '#b9c1c9', 'stroke="none"') +
      line('M34 26Q27 16 17 12', '#dfe3e7', 1.8) +
      dots('#3a3632', [[23, 18.5, 2.2], [15.5, 12, 1.3]]) +
      fin('M39 31Q17 30 13 39Q12 47 19 50Q20 55 17 59Q26 57 27 51Q35 50 39 35Z', '#fffdf6') +
      fin('M13 39Q12 47 19 50Q20 54 18 56Q15 52 14 46Z', '#c7cdd4', 'stroke="none"') +
      dots('#3a3632', [[25, 42.5, 2]]),
    '#3f3a36',
  ),
  瓢虫: ladybug(),
  蜜蜂: bee(),
  萤火虫: firefly(),
  蜻蜓: dragonfly(),
  独角仙: beetle(),
  白兔: rabbit({ fur: '#fbf8f1', shade: '#e8e1d4', inner: '#ffc2c8' }),
  灰兔: rabbit({ fur: '#b9bdc5', shade: '#989da8', inner: '#ffc2c8' }),
  小蓝鸟: bird('bird-blue', { main: '#6fb2e8', dark: '#4b8cc9', belly: '#fff1d2' }),
  小黄鸟: bird('bird-yellow', { main: '#ffd64f', dark: '#e8a93a', belly: '#fff3d4' }),
  小红鸟: bird('bird-red', { main: '#ef6a5b', dark: '#c94a42', belly: '#ffe9cf' }),
  橘猫: cat('cat-orange', {
    main: '#f2a55a',
    belly: '<path d="M28 58V39Q42 38 54 44V58Z" fill="#fff0d8"/>',
    paw: '#fff0d8',
    stripes:
      line('M15 36q7 0 11 2M14 42q7 0 12 2M15 48q7 0 11 2', '#c97a32', 2.6) +
      line('M43 12V20M48 11V19M53 12V19', '#c97a32', 2.4) +
      line('M34 28l6 1M34 32l5 1M61 28l-6 1M61 32l-5 1', '#c97a32', 2.2),
    face: '<ellipse cx="47" cy="34" rx="8.5" ry="5.8" fill="#fff0d8"/>',
  }),
  奶牛猫: cat('cat-tuxedo', {
    main: '#3e3a3c',
    belly: '<path d="M31 58V36Q46 34 55 43V58Z" fill="#fffaf0"/>',
    paw: '#fffaf0',
    face:
      '<path d="M33 31Q39 26 47 29Q55 26 61 31V44H33Z" fill="#fffaf0"/>' +
      '<path d="M45 12Q48 12 49.5 22Q47 25 44.5 22Z" fill="#fffaf0"/>',
  }),
  柴犬: dog('shiba', {
    main: '#e9a04c',
    cream: '#fff2dc',
    ears:
      '<path d="M34 18L33 4L45 12Z" fill="#e9a04c" stroke-width="2"/>' +
      '<path d="M49 12L59 4L60 18Z" fill="#e9a04c" stroke-width="2"/>' +
      '<path d="M35.5 15L35 8L41.5 12.5Z" fill="#ffd9a8" stroke="none"/>' +
      '<path d="M52 12.5L58 8L58.5 16Z" fill="#ffd9a8" stroke="none"/>',
    face:
      '<path d="M29 30Q38 25 47 28Q56 25 65 30V44H29Z" fill="#fff2dc"/>' +
      dots('#fff2dc', [[41.5, 19.5, 1.6], [51.5, 19.2, 1.6]]),
    bodyMarks: '<path d="M26 58V37Q39 37 51 44V58Z" fill="#fff2dc"/>',
    tail:
      line('M24 43Q8 43 8 32Q8 21 18 21Q27 21 26 30Q25 36 18 35Q14 34 15 29', INK, 8.6) +
      line('M24 43Q8 43 8 32Q8 21 18 21Q27 21 26 30Q25 36 18 35Q14 34 15 29', '#e9a04c', 4.2),
  }),
  小白狗: dog('whitedog', {
    main: '#fbf7ef',
    cream: '#fffdf7',
    ear: '',
    ears:
      '<path d="M36 14Q25 10 26 24Q31 30 39 21Z" fill="#efe6d6" stroke-width="2"/>' +
      '<path d="M56 14Q67 11 65 25Q60 30 53 21Z" fill="#efe6d6" stroke-width="2"/>' +
      '<path d="M35 16Q30 14 29.5 22Q32 25 36 20Z" fill="#ffb3bd" stroke="none"/>' +
      '<path d="M56 16Q62 14 62 22Q59 25 55 20Z" fill="#ffb3bd" stroke="none"/>',
    bodyMarks: '<path d="M17 46Q24 32 39 31Q35 43 31 56H20Z" fill="#ece3d4"/>',
    tongue: '<path d="M54 36.5Q55.2 41 52.4 41.2Q50.4 40 51.4 36.4Z" fill="#ff9aa2" stroke-width="1.4"/>',
    tail: '<path d="M20 48Q10 45 8 36Q10 32 14 36Q14 42 23 41Z" fill="#fbf7ef"/>',
  }),
  小熊猫: redPanda(),
  小鹿: deer(),
  小羊: sheep(),
  羊驼: alpaca(),
  孔雀: peacock(),
  松鼠: squirrel(),
}

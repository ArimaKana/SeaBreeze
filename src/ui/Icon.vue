<script setup>
defineProps({ id: String })
</script>
<template>
  <svg
    class="art"
    viewBox="0 0 64 64"
    stroke-linejoin="round"
    stroke-linecap="round"
    stroke-width="2.6"
    stroke="#744d32"
    fill="none"
    aria-hidden="true"
  >
    <g v-if="id === 'hand'" transform="rotate(13 32 32)" fill="#fff9e9">
      <path
        d="M18 41Q8 31 9 27Q12 19 22 31L19 14Q19 6 26 10L30 24V8Q34 1 38 9V25L43 10Q49 6 51 14L46 28L52 20Q60 18 58 26L51 41Q48 49 44 51L25 52Q21 46 18 41Z"
      />
      <path d="M25 31Q33 31 36 38" stroke="#ddb890" />
      <rect x="21" y="49" width="26" height="9" rx="4.5" fill="#ffcb68" />
    </g>
    <g v-else-if="id === 'rod'">
      <path d="M10 54Q35 7 54 9L53 39" stroke-width="2.3" />
      <path d="M11 52Q37 9 54 9" stroke-width="6" />
      <path d="M11 52Q37 9 54 9" stroke="#efa955" stroke-width="3" />
      <path d="M10 53L20 38" stroke-width="10" />
      <path d="M10 53L20 38" stroke="#b26a3a" stroke-width="5" />
      <circle cx="27" cy="40" r="7" fill="#77c7ba" />
      <circle cx="27" cy="40" r="2" fill="#fff8d9" />
      <ellipse cx="53" cy="43" rx="6" ry="9" fill="white" />
      <path d="M47 43Q47 31 53 33Q59 33 59 43Z" fill="#ff6551" />
    </g>
    <g v-else-if="id === 'net'">
      <path d="M10 55L32 32" stroke-width="9" />
      <path d="M10 55L32 32" stroke="#e4a456" stroke-width="4.6" />
      <path d="M29 30Q19 55 38 52Q56 52 57 26L37 12Z" fill="#f1faee" stroke="#859fa6" />
      <path d="M27 32L43 50M36 29L50 44M27 40L39 29M30 49L53 27M39 51L54 37" stroke="#a3bab3" stroke-width="1.7" />
      <ellipse cx="39" cy="22" rx="21" ry="11" transform="rotate(31 39 22)" stroke-width="7" />
      <ellipse cx="39" cy="22" rx="21" ry="11" transform="rotate(31 39 22)" stroke="#fa6647" stroke-width="3.7" />
    </g>
    <g v-else-if="id === 'axe'" transform="rotate(-34 32 32)">
      <path d="M28 4Q32 2 37 4L36 29Q35 39 39 54Q40 60 34 61Q29 62 28 57Q24 41 27 29Z" fill="#d89148" />
      <path d="M31 24Q28 40 33 55" stroke="#ffcc7e" stroke-width="2.8" />
      <path d="M6 6Q16 10 29 8L42 8Q44 8 44 11V20Q44 22 42 22H31Q22 22 16 31L9 35Q2 21 6 6Z" fill="#668797" />
      <path d="M6 6L13 8Q11 20 17 30L9 35Q2 20 6 6Z" fill="#dff6f6" />
      <path d="M17 12Q24 13 33 11" stroke="#b5d6dc" stroke-width="2.3" />
      <path d="M29 8L28 21H37L38 8Z" fill="#475e6c" />
      <circle cx="33" cy="15" r="1.65" stroke="none" fill="#f9cd75" />
    </g>
    <g v-else-if="id === 'hammer'" transform="rotate(36 32 32)">
      <rect x="27" y="17" width="10" height="43" rx="4" fill="#c57d3e" />
      <rect x="11" y="8" width="42" height="23" rx="5" fill="#c4834d" />
      <path d="M16 13H45" stroke="#f8b768" stroke-width="3.8" />
      <rect x="10" y="7" width="8" height="25" rx="3" fill="#ffda89" />
      <rect x="46" y="7" width="8" height="25" rx="3" fill="#ffda89" />
    </g>
    <g v-else-if="id === 'shovel'" transform="rotate(39 32 32)">
      <rect x="28" y="16" width="8" height="29" rx="3" fill="#db9752" />
      <path d="M22 9Q32 30 42 9Z" stroke-width="8" />
      <path d="M22 9Q32 30 42 9Z" stroke="#e55735" stroke-width="3.5" />
      <path d="M18 35H46Q48 53 32 60Q16 54 18 35" fill="#95b6bf" />
      <path d="M23 40Q23 48 30 53" stroke="#e7f7eb" stroke-width="3" />
      <path d="M32 35V44" stroke="#638b96" stroke-width="4" />
    </g>
    <g v-else-if="id === 'can'">
      <path d="M19 29Q2 13 6 37Q9 48 21 47M21 26Q20 1 34 7Q43 11 41 25" stroke-width="8" />
      <path d="M19 29Q2 13 6 37Q9 48 21 47M21 26Q20 1 34 7Q43 11 41 25" stroke="#5ab6a4" stroke-width="3.6" />
      <path d="M39 37L53 27L57 31L45 49H39M16 24Q28 19 44 24V52Q28 60 16 52Z" fill="#5fc2ae" />
      <ellipse cx="30" cy="24" rx="14.5" ry="4.5" fill="#389580" />
      <path d="M50 30Q41 19 48 19Q58 18 61 30L55 33Z" fill="#fec659" />
      <path d="M22 32V46" stroke="#b3f0d9" stroke-width="4.6" />
    </g>
    <g v-else-if="id === 'bag'">
      <rect x="22" y="4" width="20" height="23" rx="9" stroke-width="5" />
      <rect x="5" y="29" width="54" height="24" rx="6" fill="#b68243" />
      <rect x="10" y="11" width="44" height="47" rx="14" fill="#e99a42" />
      <path d="M10 27Q8 10 31 10Q54 10 54 27Q31 35 10 27Z" fill="#ffd474" />
      <rect x="17" y="36" width="30" height="17" rx="5" fill="#ffc56b" />
      <rect x="27" y="23" width="10" height="13" rx="3" fill="#9e572e" />
      <circle cx="32" cy="29" r="1.5" fill="#ffd97e" stroke="none" />
    </g>
    <g v-else-if="id === 'wardrobe'" transform="rotate(-9 32 32)">
      <path
        d="M22 9Q32 15 42 9L54 15Q57 17 59 28L48 33 46 29 48 52Q33 57 16 52L18 29 16 33 5 28Q7 17 10 15Z"
        fill="#f68c75"
      />
      <path d="M22 9Q32 13 42 9Q39 20 32 20T22 9Z" fill="#fff2c0" />
      <path d="M9 23L17 27M55 23L47 27M20 47Q32 50 44 47" stroke="#ffe8ac" stroke-width="3" />
      <path
        d="M32 24L34.8 30 41 31 36 36 37 42 32 39 26 42 27 35 23 31 29 30Z"
        fill="#fff5c2"
        stroke="#b3613a"
        stroke-width="1.6"
      />
    </g>
    <g v-else-if="id === 'build'">
      <path d="M11 42C4 2 58 1 54 42Z" fill="#ffb632" />
      <path d="M21 36V18Q21 7 32 7Q43 7 43 18V36" fill="#ffda5d" />
      <path d="M5 41Q32 36 59 41V50Q31 58 5 50Z" fill="#ffcc4c" />
      <rect x="27" y="18" width="10" height="17" rx="3" fill="#fff4c9" stroke="none" />
      <path d="M24 26H40" stroke="#fff4c9" stroke-width="7" />
    </g>
    <g v-else-if="id === 'home'">
      <rect x="40" y="9" width="10" height="17" fill="#bc7945" />
      <rect x="10" y="23" width="44" height="32" rx="5" fill="#ffe8ad" />
      <rect x="24" y="30" width="16" height="25" rx="8" fill="#56b3a2" />
      <path d="M3 28L29 6Q32 4 35 6L61 28L57 35L32 15L7 35Z" fill="#ed6c48" />
      <circle cx="35" cy="43" r="1.4" fill="#ffca56" />
    </g>
    <g v-else-if="id === 'journal'" transform="rotate(9 32 32)">
      <rect x="11" y="10" width="42" height="49" rx="6" fill="#389784" />
      <rect x="10" y="6" width="42" height="49" rx="6" fill="#fff7d8" />
      <rect x="10" y="5" width="42" height="45" rx="6" fill="#65c7ae" />
      <path d="M7 15h8m-8 12h8M7 39h8" stroke-width="4" />
      <path d="M41 49v12l-4-3-4 3V49" fill="#ff8953" stroke-width="2" />
      <circle cx="33" cy="27" r="11.3" fill="#ffbc43" />
      <path d="M31 17q-2-9 10-8-1 8-10 8" fill="#8cca4b" />
      <path d="M26 26l2-3" stroke="#fff6bc" stroke-width="3" />
    </g>
    <g v-else-if="id === 'sun'">
      <path
        v-for="i in 8"
        :key="i"
        d="M32 2V8"
        :transform="'rotate(' + i * 45 + ' 32 32)'"
        stroke="#ffae35"
        stroke-width="5.3"
      />
      <circle cx="32" cy="32" r="18" stroke="#ffac36" fill="#ffd157" stroke-width="3" />
      <path d="M20 29Q21 23 26 22" stroke-width="4" stroke="#fff2b2" />
      <path
        d="M26 54Q19 44 32 41C35 29 51 30 54 41Q67 43 60 54Z"
        fill="#fffdfa"
        stroke="#cbdef0"
        stroke-width="2"
      />
    </g>
    <g v-else-if="id === 'tea'">
      <path d="M24 32Q24 46 34 46Q44 46 44 32Z" fill="#fff6dc" />
      <path d="M24 32H44" stroke="#c98b52" stroke-width="3" />
      <ellipse cx="34" cy="31" rx="10.5" ry="3.6" fill="#d89a3e" />
      <path d="M41 35Q52 35 50 27Q49 23 44 26" stroke-width="5" />
      <path d="M41 35Q50 35 49 28" stroke="#c98b52" stroke-width="2" />
      <path d="M14 50Q34 57 54 50" stroke="#6fa99a" stroke-width="5" />
      <path d="M31 22Q27 17 32 12M39 21Q43 16 38 10" stroke="#fff3cc" stroke-width="3.6" />
    </g>
    <g v-else-if="id === 'cook'">
      <path d="M12 30H52V44Q52 54 42 54H22Q12 54 12 44Z" fill="#ef7d62" />
      <rect x="7" y="26" width="50" height="8" rx="4" fill="#f6a08d" />
      <path d="M12 34H6M52 34H58" stroke-width="5" />
      <circle cx="32" cy="23" r="4.5" fill="#ffd680" />
      <path d="M24 14Q20 9 25 5M32 14Q28 8 33 3M40 14Q36 9 41 5" stroke="#fff3cc" stroke-width="3.4" />
      <path d="M21 36Q21 47 29 48" stroke="#ffd9cc" stroke-width="3" />
    </g>
    <g v-else-if="id === 'crop'">
      <path d="M8 52Q32 40 56 52Q50 60 32 60T8 52Z" fill="#a5693f" />
      <path d="M32 50V26" stroke-width="7" />
      <path d="M32 50V26" stroke="#69b04a" stroke-width="3" />
      <path d="M32 33Q12 35 9 16Q28 13 32 33Z" fill="#8cca4b" />
      <path d="M32 27Q34 6 56 8Q55 28 32 27Z" fill="#5fb35a" />
      <path d="M16 20Q24 23 28 29M49 13Q41 17 37 23" stroke="#e4f6bb" stroke-width="2" />
    </g>
    <g v-else-if="id === 'recycle'">
      <path d="M12 24H52L48 56Q47 60 43 60H21Q17 60 16 56Z" fill="#5cb894" />
      <rect x="8" y="15" width="48" height="10" rx="4" fill="#83d2ac" />
      <path d="M25 14Q25 6 32 6Q39 6 39 14" stroke-width="3.6" />
      <path d="M25 40Q26 33 33 33L37 34M39 40Q40 47 34 49L29 49M24 47L23 41" stroke="#fff8dc" stroke-width="4" />
      <path d="M36 29L42 35L35 39ZM31 44L25 49L31 54ZM19 43L24 37L29 43Z" fill="#fff8dc" stroke="none" />
    </g>
    <g v-else>
      <path
        d="M25 5H39L41 12L46 15L54 13L60 24L54 30V35L60 41L53 52L45 49L41 52L39 60H25L23 52L18 49L11 52L4 41L10 35V30L4 24L11 13L18 15L23 12Z"
        fill="#91b4b9"
      />
      <circle cx="32" cy="32" r="11" fill="#fff9e4" />
    </g>
  </svg>
</template>

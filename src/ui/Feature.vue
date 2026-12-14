<script setup>
defineProps({ id: String })
</script>
<template>
  <svg viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <g v-if="id === 'set'" stroke="#85552c" stroke-width="2.4">
      <path d="M18 12C18 4 29 4 29 11Q29 15 24 17V21" stroke-width="3.6" />
      <path d="M24 19L42 31Q45 36 39 36H9Q3 36 6 31Z" fill="#eaa156" />
      <path d="M11 32H36" stroke="#ffd281" stroke-width="3" />
      <path
        d="M37 5L39 11 44 13 39 15 37 21 35 15 30 13 35 11Z"
        fill="#ffd55a"
        stroke="#b77c35"
        stroke-width="1.5"
      />
    </g>
    <g v-if="id === 'bottom'" stroke="#4b5d64" stroke-width="2.1">
      <path d="M11 8H37L42 37 26 39 24 27 22 39 6 37Z" fill="#5397ae" />
      <path d="M10 14H38M24 15V20M7 32L22 34M26 34L41 32" />
      <path d="M11 16Q12 22 17 20M36 16Q35 22 30 20" stroke="#90d5d7" stroke-width="3" />
      <circle cx="24" cy="11" r="2.4" fill="#fed869" stroke="none" />
    </g>
    <g v-if="id === 'shoes'" stroke="#805230" stroke-width="2.2" transform="rotate(12 24 24)">
      <path d="M6 13Q13 19 21 9L31 20Q46 22 43 33Q43 39 34 39H9Q4 39 5 33Z" fill="#e5794a" />
      <path d="M5 31Q23 34 43 30V34Q42 39 35 39H9Q3 39 5 31Z" fill="#ffe9ac" />
      <path d="M18 19L23 16M22 23L27 20M27 26L31 23" stroke="#fff6e0" stroke-width="3" />
    </g>
    <g v-if="id === 'hair'" stroke="#794530" stroke-width="2.2">
      <path fill="#b87241" d="M5 32Q3 12 15 9C16 4 22 5 23 7Q28 3 35 9C42 14 45 23 42 36L35 41H12Q6 40 5 32Z" />
      <path fill="#fdd1a9" d="M12 24Q20 24 26 16Q30 22 37 24L37 31C36 45 13 45 12 32Z" />
      <path d="M10 19Q12 12 19 12" stroke="#ffc579" stroke-width="3" />
      <path d="M20 30v2m10-2v2" stroke-width="3" />
    </g>
    <g v-if="id === 'eyes'">
      <path fill="#fffcf1" stroke="#6a432e" stroke-width="3" d="M5 25Q21 2 43 24Q24 46 5 25Z" />
      <circle cx="24" cy="24" r="10" fill="#9a6044" />
      <circle cx="24" cy="24" r="7" fill="#573426" />
      <circle cx="21" cy="20" r="3.5" fill="white" />
      <path d="M9 19L6 14M17 14L15 9M5 25Q21 2 43 24" stroke="#6a432e" stroke-width="3" />
    </g>
    <g v-if="id === 'nose'">
      <path
        d="M24 9Q23 22 15 26C7 34 19 41 27 36L33 34Q39 27 32 25L31 23"
        fill="#ffc395"
        stroke="#a35d3e"
        stroke-width="2.7"
      />
      <path d="M25 34q3-4 6-3" stroke="#b15c3d" stroke-width="2.8" />
      <ellipse cx="20" cy="28" rx="4" ry="2.3" fill="#ffebc3" />
    </g>
    <g v-if="id === 'mouth'">
      <path d="M6 16Q25 21 42 16Q37 39 24 39Q11 39 6 16Z" fill="#863b37" stroke="#833a32" stroke-width="2.7" />
      <path d="M10 18Q25 22 38 18L36 23Q22 26 12 23Z" fill="#fffdf2" />
      <path d="M14 32Q24 25 34 32Q24 43 14 32Z" fill="#ff7d81" />
    </g>
    <g v-if="id === 'extra'">
      <path d="M17 28Q17 5 42 6Q44 28 17 28Z" fill="#84bb48" stroke="#4f904c" stroke-width="2" />
      <g v-for="i in 6" :key="i" :transform="'rotate(' + i * 60 + ' 21 26)'">
        <ellipse cx="21" cy="15" rx="6.8" ry="9.3" fill="#fffcef" stroke="#b68554" stroke-width="1.6" />
      </g>
      <circle cx="21" cy="26" r="8" fill="#ffbd3b" stroke="#dd8932" stroke-width="2" />
    </g>
  </svg>
</template>

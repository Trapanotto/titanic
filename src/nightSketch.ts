import type { sketches } from './night.ts'

// Hand-drawn ink lines on the same paper as the diary.
const drawings = {
  harbour: {
    alt: 'Eine Frau winkt am Kai. Hinter ihr liegen ein Schlepper und die Lagerhäuser.',
    art: `
    <g opacity=".63">
      <path d="M4 74L16 73V45L36 32L56 45V71M8 47L36 29L62 46M54 44L73 35L92 47V72M78 37V14H85L87 43M76 15H88M62 71V55H72V70M25 70V51H43V72M9 71H111"/>
      <path stroke-width="3" d="M20 47h3m7-3h3m7 1h3m22 3h4m7 0h4"/>
      <path d="M229 75L254 16L266 74M236 57l23-11-13-5 10-8M246 23l56 13-44-23-12 10M263 20l27 12M297 35v18q-6 6 2 8M268 73h44m-46-5h25"/>
    </g>
    <path fill="#396579" fill-opacity=".24" d="M154 80Q219 87 288 75L273 93L173 96Z"/>
    <path d="M167 83V73H260V80M189 73V53H226V74M183 52H231M197 58v6h9v-6ZM212 58v6h8v-6ZM237 72l-3-35h13l2 35M234 45h14M234 49h13M177 72V32M175 33l-14 5 14 4M177 36l13 30M270 77V62M175 87l93-4"/>
    <path opacity=".5" d="M241 32q-2-10-15-9t-24-8q-11-9-26-3M232 34q-6-6-16-4t-27-10"/>
    <path stroke="#34687d" d="M147 98l126-1m-111 7 37-2m16 2 48-2m11-8 36-1m-44 17 30-2M4 81l58-1M9 91l53-2M34 100l39-1"/>
    <path fill="#efe0be" d="M90 58q-5 10 5 18L81 111l47 2-14-37q10-11 0-19L137 33l-6-5-23 21H95L73 28l-7 5Z"/>
    <path d="M95 49q-8-16 7-16t6 16M84 35q18-7 36 0M92 32l3-10h14l4 10M94 76h20M90 109l9-29m17 28-6-28M97 113v7m15-7v7M5 122l310-4"/>
    <path stroke="#a64d38" d="M69 30Q66 13 42 13l12 8-6 8q13-5 21 1M134 31q9-19 24-14l-6 6 4 8q-15-5-22 0M99 69l6-11 7 10-13 1"/>
    `,
  },
  passage: {
    alt: 'Ein langer Gang mit Kabinentüren, Deckenlampen und einer roten Glocke rechts.',
    art: `
    <path d="M10 4l127 44h46L310 5M10 124l127-42h46l128 42M137 48v34m46 0V48M144 81V55h32v26M151 81V60h18v20M12 90l125-20m46 0 124 20M15 94l121-22m48 0 122 23"/>
    <path stroke="#994636" d="M48 124l99-42m27 0 95 42M64 124l86-41m21 0 83 41M104 119h110M122 107h76M134 98h52M147 91h26"/>
    ${[0, 1]
      .map(
        (side) => `<g transform="translate(${side * 320} 0) scale(${side ? -1 : 1} 1)">
      <path d="M19 120V16L59 30V108M26 114V24l27 9v73M32 41l16 3v22l-16 1ZM33 83l15-2v18l-15 4ZM79 101V38l24 7v48M85 98V44l13 4v45M113 90V46l15 4v35M117 88V51l8 2v32"/>
      <path stroke-width="3" d="M44 74h4m45-4h2m26-2h1"/>
    </g>`,
      )
      .join('')}
    <path fill="#c89841" fill-opacity=".45" d="M160 4v9m-17 0h34q-16 27-34 0ZM160 31v4m-9 0h18q-9 14-18 0ZM155 46h10q-5 8-10 0Z"/>
    <path fill="#a64d38" d="M245 55q9-14 15 1l2 8 4 4-26-1 4-4Z"/><path d="M250 68q4 10 7 0M238 53l-5-3m6 9h-8m31-10 4-5"/>
    `,
  },
  horizon: {
    alt: 'Zwei Möwen über dem offenen Meer, von der Reling aus gesehen.',
    art: `
    <path fill="#518ba1" fill-opacity=".17" stroke="none" d="M6 59l308-1v63H6Z"/>
    <path stroke="#34687d" d="M5 59q70-2 147 0t162-1M26 67l68-1m12 3 48-2m39 1 74-3m-85 11 38-1m-193 6 94-5m101 7 82-4M15 99l75-3m27 2 95-4m12 14 81-4m-223 7 97-2M11 115l41-2"/>
    <path d="M64 30q17-9 31 5 8-20 36-19-24 5-32 24l-8-1q-9-10-27-9ZM180 37q14-9 23 0 6-10 23-8-16 1-21 12Z"/>
    <path stroke-width="3" d="M6 89Q161 104 314 88M30 92v31M158 98v25M286 91v32"/>
    <path d="M5 96q156 14 310-1M5 109q137 17 309-1M27 87h6m122 6h6m122-6h6"/>
    <path stroke="#a64d38" d="M258 108c-21-23-52 7-19 14 21 3 35-19 7-23-18-4-28 16-6 19 13 2 26-15 0-15"/>
    `,
  },
}

export function sketchArt(key: (typeof sketches)[number]['key']) {
  const { alt, art } = drawings[key]
  return `<svg viewBox="0 0 320 130" role="img" aria-label="${alt}" fill="none" stroke="#443d36" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`
}

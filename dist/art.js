// All insignia are drawn here so the atlas can share ink colors across the map and court screens.
const glyphs = {
  pine:'<path d="m12 2-5 7h3L5 15h4l-5 4h7v3h2v-3h7l-5-4h4l-5-6h3z"/>',
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-24 12 12)"/><path d="M5 6a8 8 0 1 1-1 10m1-12v3h3"/><circle cx="12" cy="12" r="1.6"/>',
  spear:'<path d="M4 21 16 7m-.7-.2L17 3l3-1-.4 4.1L16 9zM4 17l3.5 3"/>',
  bow:'<path d="M4 3c8 0 7.4 4.5 10 7s7 2.5 7 10L4 3Zm.5.5 2 13 13 3M3 21 18.5 5.5M15 5.5h3.5V9"/>',
  crown: '<path d="m3 7 4.8 4.2L12 4l4.2 7.2L21 7l-2 10H5L3 7Z"/><path d="M6 20h12M8 14h8"/><circle cx="3" cy="6" r="1"/><circle cx="21" cy="6" r="1"/>',
  map: '<path d="m2.8 5.5 6-2.2 6.3 2.5 6-2v14.8l-6 2-6.3-2.5-6 2.2zM8.8 3.4v14.5m6.3-12v14.7"/><path d="m11.2 10.8 1.5 1"/>',
  coin: '<ellipse cx="12" cy="12" rx="8.5" ry="9"/><ellipse cx="12" cy="12" rx="6.2" ry="6.8"/><path d="m12 8 2.4 4-2.4 4-2.4-4z"/>',
  wheat: '<path d="M5 21 18 5M10 15c-4 .2-5-2.5-4.8-5 3.2.1 5 2.4 4.8 5Zm3.2-4c-3.4-.5-4.6-3.1-4-5.4 3.4 1 4.9 2.6 4 5.4Zm.2.4c.5-3.5 3.5-4.8 6.6-3.9-1.1 3.2-3.1 4.5-6.6 3.9ZM9.9 16c2.2-3.2 4.8-3.8 7.8-2.4-2.1 3-4.5 3.5-7.8 2.4ZM16 7.3c-1-3.2.4-5 3.4-6.4.6 3.5-.6 5.6-3.4 6.4Z"/>',
  swords: '<path d="m4 3 3.3 1.2 12.2 13.5-1.8 1.8L4.6 6.2zM16.1 19.6l3.7-4m-1.5 3.1 2.9 2.7M4 20.9l3-3m-2-2.5 4 4M12.8 9.1l4.6-5 3.1-.8-.9 3.1-4.9 5.1M9.2 12.5l-3.7 4.1 1.7 1.7 3.8-4.1"/>',
  star: '<path d="m12 2 2.2 5.7 5.5-1.3-2.6 5.1 3.9 3.6-5.9.3-1.5 5.7-3.2-4.9-5.3 1.7 2-5.4-4.6-3 5.8-1.1z"/><path d="m12 7 1.5 3 2.9 1.5-2.9 1.4-1.5 3-1.4-3-3-1.4 3-1.5z"/>',
  book: '<path d="M3.5 4.5h5c1.7 0 3 1 3.5 2.5.7-1.5 1.8-2.5 3.6-2.5h5v14h-5c-1.5 0-2.9.7-3.6 1.6-.7-.9-2.1-1.6-3.5-1.6h-5zM12 7v13M6.2 8.8h2.6m-2.6 3h2.6m6.7-3h2.6m-2.6 3h2.6"/>',
  scroll: '<path d="M5 5c0-1.7 1.4-2.5 3-2.5h11.2c-1.6 0-2.6 1.2-2.6 2.6v11.4c0 2 1 3.3 2.5 3.3s2.4-1.4 2.1-3h-4.5M19 19.8H6.7c-1.6 0-2.8-1-2.9-3.2V7.2h8M5 5v2.2h-2C2.8 5.7 3.3 5 5 5Zm3.1 6h5m-5 3.2h4"/>',
  castle: '<path d="M3 21V6h2V3h2v3h2v4h6V6h2V3h2v3h2v15zM3 9h6m6 0h6M9 21v-5a3 3 0 0 1 6 0v5M5.6 13v2m12.8-2v2"/>',
  manor: '<path d="M11 21V8m-5.5 5 5.5-5 6 5m-9 8v-7h7v7M12 8l4-6 2 2-6 4Zm0 0 6 4 2-2-8-2Zm-.5.3-4 6-2-2 6-4Zm0 0-6-4-2 2 8 2ZM3 21h18"/>',
  village: '<path d="m2 12 6-5 6 5m-10-1v9h9v-8m-6 8v-5h3v5m2-12 4-4 6 6m-7 1h5v9h-4m1-6h1"/>',
  port: '<path d="M12 6v13M8 8h8M3 14c0 4 4 7 9 7s9-3 9-7m-20 2 2-3 3 2m12 0 3-2 2 3"/><circle cx="12" cy="3.7" r="2.2"/>',
  abbey: '<path d="M4 21h16v-9l-5-3V6l-3-3-3 3v3l-5 3zM9 21v-4a3 3 0 0 1 6 0v4M12 2v5m-2-3h4"/>',
  shield: '<path d="M12 2.5c2.6 2 5.3 2.6 8 2.8v7.4c0 4.2-3.4 7-8 9-4.6-2-8-4.8-8-9V5.3c2.7-.2 5.4-.8 8-2.8Z"/><path d="m8.5 12 2.4 2.5 4.6-5.2"/>',
  banner: '<path d="M5 22V3m0 1c5-2.6 9.1 2.6 15 0l-2.4 4.1 2.4 4.3c-6 2.5-10-2.5-15 0"/>',
  sun: '<circle cx="12" cy="12" r="4.3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  rain: '<path d="M5 15a4 4 0 0 1-1-7.8 6 6 0 0 1 11.4-1.6 4.8 4.8 0 1 1 2.6 9.4zM7 18l-1 3m6-3-1 3m6-3-1 3"/>',
  cloud: '<path d="M6 18a4.5 4.5 0 0 1-1-8.9 6.1 6.1 0 0 1 11.8-2.3A5.6 5.6 0 1 1 18 18z"/>',
  lightning: '<path d="M6 15a4 4 0 0 1-1-8 5.8 5.8 0 0 1 11.3-1.6A5 5 0 1 1 18 15M13 11l-4 6h4l-2 5 7-9h-5l1-2"/>',
  locate: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',minus:'<path d="M4 12h16"/>',
  settings:'<path d="m10 2-1 3-2 .9-3-.6-2 3 2.1 2.4-.2 2.3-1.9 2.3 2 3 2.8-.6 2 .9 1.2 3H14l1.1-3 2-.9 2.9.6 2-3-2-2.3v-2.3l2-2.4-2-3-2.9.6-2-.9L14 2z"/><circle cx="12" cy="12" r="3.5"/>',
  volume:'<path d="M3 9h4l5-4v14l-5-4H3zM15.5 8a5.7 5.7 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2.5-3 2.5-3 5m0 2.5v.1"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  down:'<path d="m6 9 6 6 6-6"/>',right:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12m0-12L6 18"/>',
  check:'<path d="m4 12 5 5L20 6"/>',pause:'<path d="M8 5v14m8-14v14" stroke-width="3.2"/>',play:'<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
  feather:'<path d="M3 21 18 5m-11 12c-1.6-4.4-.1-8.6 3.8-11.8 3-2.4 6.4-3.1 10.1-3.5-.8 4.5-2.5 8.9-5.9 11.4-2.5 2-4.9 3.1-8 3.9Zm3.1-5.7.2-4.2m2.7 2.8 4.8-.6"/>',
  pin:'<path d="M12 21c-4-5-7.1-8.4-7.1-12.3a7.1 7.1 0 0 1 14.2 0C19.1 12.6 16 16 12 21Z"/><circle cx="12" cy="8.5" r="2.5"/>',
  realms:'<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/><path d="M5.5 12.5c2-1 3 1 5 0s3-2.5 5-1.5 2 .5 3 0" stroke-dasharray="1.6 1.6"/>',
  layers:'<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  horse:'<path d="m3 19 3-9 4-3 1-4 3 3 3-2 2 5 3 4-2 3-6-2-2 6M8 14l3-3m6-2h.5"/>',
  mouse:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 2v7"/>',
  flag:'<path d="M5 22V3l14 3-4 4 4 3-14-2"/>',
  route:'<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M5 15.5v-4c0-2 2-3.5 4-3.5h2m8 .5v4c0 2-2 3.5-4 3.5h-2"/>',
  sword:'<path d="M20.5 3.5 20 7 10 17l-3-3L17 4Z"/><path d="m5 12 7 7M8.5 15.5 4 20"/><circle cx="3.6" cy="20.4" r=".9"/>',
  helm:'<path d="M5 20v-8a7 7 0 0 1 14 0v8h-5v-6h-4v6Z"/><path d="M12 5V2.5M12 14v3"/>',
  armor:'<path d="M8.5 3 4 5.5l1.5 4.5-.5 10 7 1.5 7-1.5-.5-10L20 5.500 15.500 3c-.6 1.500-1.800 2.300-3.500 2.300S9.100 4.500 8.500 3Z"/><path d="M12 5.300V21.500M5.300 14h13.400"/>',
  ring:'<circle cx="12" cy="15" r="6"/><path d="m9.800 9.400-1.800-3.200L10 3.500h4l2 2.700-1.800 3.200"/>',
  anvil:'<path d="M2.500 7H17c0 2.200 1.800 3.700 4.500 3.700-.8 2-2.800 3.300-6 3.300l-.5 2.500 2 3.500H7l2-3.500-.5-2.500C5.500 14 3.200 11 2.500 7Z"/>',
  pouch:'<path d="m9 8-2-5 5 1 5-1-2 5c2 3 6 6 6 9 0 3-3 4-9 4s-9-1-9-4c0-3 4-6 6-9ZM8 8h8"/><path d="m12 11 2.7 3.5-2.7 3.2-2.7-3.2z"/>',
};
export function icon(name,size=20){return '<svg class="ico" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(glyphs[name]||glyphs.shield)+'</svg>';}

export function crest() {
  return `<svg class="crest" viewBox="0 0 58 69" aria-hidden="true">
    <path d="M3 9 17 8 29 4 41 8 55 9v28c0 12-11 21-26 29C14 58 3 49 3 37Z" fill="#452c2a" stroke="#d4ae68" stroke-width="2.1"/>
    <path d="M6 12c9 .1 17-2 23-5 6 3 14 5 23 5v25c0 10-10 19-23 26C16 56 6 47 6 37Z" fill="#713c36" stroke="#b28d59" stroke-width=".65"/>
    <path d="M29 9c7 3 15 4.4 21 4.6v23c0 10-9 18-21 24.3Z" fill="#5d322f"/>
    <path d="m10 17 7 6-2-9 9 13-2-13 9 16 4-5c1.8-3.2 5.1-3.7 8.4-.9l5.2 1.5-6.4 2.1c-.6 9.9-6 14.2-12.4 15.5l-2.1 4.3 5.6 1.3-1.3 1.1-6-.6-3 1.5-1.1-.6 3.3-2.5 1.7-4.9-3.1-.5L15 49l1.6-6.2-6.1 2.3 5.2-7.5-7.8.4 8.6-4.7-7.5-3.6 9.1.1-8.2-6.6 9.6 2.2z" fill="#dbbd7f" stroke="#4c3629" stroke-width=".8"/>
    <path d="m16 22 12 13m-14-6 13 8m2.4-3.4 3.3 2.5-1.6-6.5m.4 10.7 6.5-4.5" fill="none" stroke="#846948" stroke-width=".9"/><circle cx="40.5" cy="25.7" r=".9" fill="#281f18"/>
    <path d="m23 56 6-2 6 2-6 3z" fill="#caa66b"/>
  </svg>`;
}
export function compass() {
  let ticks='',points='';
  for(let n=0;n<64;n++) ticks+=`<path d="M60 13v${n%8===0?6:n%4===0?4:1.6}" transform="rotate(${n*360/64} 60 60)"/>`;
  for(let i=0;i<8;i++){const h=i%2?26:42,w=i%2?4.2:6;points+=`<g transform="rotate(${i*45} 60 60)"><path d="M60 ${60-h} 60 60 ${60-w} 63Z" fill="#59472f"/><path d="M60 ${60-h} ${60+w} 63 60 60Z" fill="#d8c7a0" stroke="#68553b" stroke-width=".7"/></g>`;}
  return `<svg viewBox="0 0 120 125" class="compass" aria-label="指北针"><g fill="none" stroke="#67573f"><circle cx="60" cy="60" r="47" stroke-width=".9"/><circle cx="60" cy="60" r="44.5" stroke-width=".5"/><circle cx="60" cy="60" r="38" stroke-width=".8"/><circle cx="60" cy="60" r="31" stroke-width=".5"/><g stroke-width=".7">${ticks}</g></g>${points}<circle cx="60" cy="60" r="4.1" fill="#bf995c" stroke="#604b35"/><circle cx="60" cy="60" r="1.6" fill="#5a4933"/><g fill="#4c4030" font-family="Georgia,serif" font-size="12" text-anchor="middle"><text x="60" y="11">N</text><text x="113" y="64">E</text><text x="60" y="120">S</text><text x="7" y="64">W</text></g></svg>`;
}
export function knight(){
  let hatch='';
  for(let i=0;i<10;i++) hatch+=`<path d="m${7+i*3.6} 48 -5 10m${24+i*2.2} -32 -3 8"/>`;
  return `<svg viewBox="0 0 60 62" class="knight" aria-hidden="true"><defs><clipPath id="portraitClip"><circle cx="30" cy="31" r="28"/></clipPath></defs><circle cx="30" cy="31" r="29" fill="#a38b65" stroke="#c6a86e"/><g clip-path="url(#portraitClip)"><path fill="#847b65" d="M0 0h60v62H0z"/><path fill="#4e554f" d="M0 45 60 5v57H0z"/><path d="M2 62q3-12 10-15l11-6 16-3 14 13 7 11z" fill="#343a39" stroke="#211f19"/><path d="m15 60 4-14 5-7h11l4 5-9 7-6 11" fill="#915947" stroke="#473b32"/><path d="M18 25q0-17 13-18 12-1 15 15l-3 12-6 8-10 3-7-9Z" fill="#b7ad91" stroke="#403f37" stroke-width="1.3"/><path d="M28 8q-7 10-7 18l6 2 3-3c1.5-7 3-13 6-17z" fill="#e0d2a6"/><path d="m18 23 9 3 20-6-1 5-17 7-10-3z" fill="#454742" stroke="#45423b"/><path d="m27 31 18-6-2 8-9 9-5 1z" fill="#978d78" stroke="#49463d"/><path d="m29 32 3 8 2-10m2 0 1 6m2-7 1 4" fill="none" stroke="#4b4a40"/><path d="m17 22 10 2 19-5m-25 1c1-8 5-13 11-13" fill="none" stroke="#e0cda3" stroke-width="1.2"/><g fill="none" stroke="#252a26" stroke-width=".55" opacity=".65">${hatch}</g><path d="M34 51q9-10 16-5l8 12-9 5-14-5Z" fill="#96937f" stroke="#443e33"/><path d="m38 52 12-3m-12 6 15-3m-12 6 14-3" fill="none" stroke="#625e50"/></g><circle cx="30" cy="31" r="27.1" fill="none" stroke="#d1b684" stroke-width=".8"/></svg>`;
}

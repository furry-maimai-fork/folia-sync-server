export const logo = `<svg class="brand-mark" viewBox="0 0 448 448" aria-hidden="true">
  <rect width="448" height="448" rx="112" fill="currentColor"/>
  <g fill="var(--bg)"><rect x="109" y="54" width="88" height="156" rx="10"/><rect x="209" y="54" width="150" height="84" rx="10"/><rect x="109" y="222" width="200" height="80" rx="10"/><rect x="109" y="314" width="88" height="80" rx="10"/></g>
</svg>`;

// Paths are static. Song metadata never enters the SVG markup.
const paths: Record<string, string> = {
  search: '<circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/>',
  forward: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back: '<path d="m14 5-7 7 7 7"/>',
  enter: '<path d="M6 18 18 6M6 6h12v12"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  sort: '<path d="M4 6h12M4 12h8M4 18h5m9-8v10m-3-3 3 3 3-3"/>',
  grid: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.6"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.6"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.6"/><rect x="14" y="14" width="6.5" height="6.5" rx="1.6"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  moon: '<path d="M20.9 13.4A9 9 0 0 1 10.6 3.1a9 9 0 1 0 10.3 10.3Z" fill="currentColor" stroke="none"/>',
  link: '<path d="m9.5 14.5 5-5M10 6l2.6-2.6a5.7 5.7 0 0 1 8 8L18 14M6 10l-2.6 2.6a5.7 5.7 0 0 0 8 8L14 18"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M4 16V5a2 2 0 0 1 2-2h9"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  next: '<path d="m10 5 7 7-7 7"/>',
  wave: '<path d="M3 10v4m4.5-9v14M12 3v18m4.5-14v10m4.5-7v4"/>',
  none: '<path d="M4 12h16" stroke-dasharray="2 4"/>',
  sonnet: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M3 9h18M8 5l-3 4m9-4-3 4m9-4-3 4"/>',
  tilt: '<path d="m3 17 5-12m0 14 6-15m0 15 4-10m1 10 2-5"/>',
  claddagh: '<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-42 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(42 12 12)"/>',
  diorama: '<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5m-9 5L3 7m9 5v10"/>',
  partita: '<path d="M2 20h5v-5h5v-5h5V5h5"/>',
  monet: '<path d="M3 8c8-8 10 5 18-3M3 13c8-8 10 5 18-3M3 18c8-8 10 5 18-3"/>',
  cadenza: '<path d="M12 22 4 14a6 6 0 0 1 8-9 6 6 0 0 1 8 9Z"/>',
  tempera: '<circle cx="9" cy="9" r="6"/><circle cx="15" cy="15" r="6"/>',
  hanabi: '<path d="M12 2v6m0 8v6M2 12h6m8 0h6M5 5l4 4m6 6 4 4M5 19l4-4m6-6 4-4"/>',
  github: '<path stroke="none" fill="currentColor" d="M12 .7a11.55 11.55 0 0 0-3.65 22.51c.58.11.79-.25.79-.56v-2.23c-3.21.7-3.9-1.36-3.9-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.76 1.19 1.76 1.19 1.03 1.77 2.7 1.26 3.36.96.11-.74.4-1.26.73-1.54-2.56-.29-5.26-1.28-5.26-5.71 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.75.8 1.19 1.83 1.19 3.09 0 4.44-2.7 5.41-5.28 5.7.42.36.79 1.06.79 2.15v3.23c0 .32.21.68.79.56A11.55 11.55 0 0 0 12 .7Z"/>',
};

export function icon(name: string): string {
  const path = Object.hasOwn(paths, name) ? paths[name] : paths.wave;
  return `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
}

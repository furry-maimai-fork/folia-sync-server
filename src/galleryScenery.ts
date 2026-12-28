import { escapeHtml, normalizeHexColor, type GalleryEntry } from './stageGalleryView.js';

type Variant = 'dark' | 'light';

function palette(entry: GalleryEntry, requested: Variant) {
  const { stage } = entry;
  const kind = stage[requested] ? requested : requested === 'dark' ? 'light' : 'dark';
  const theme = stage[kind];
  if (!theme) return null;
  return {
    kind,
    ground: normalizeHexColor(theme.backgroundColor, ''),
    ink: normalizeHexColor(theme.primaryColor, ''),
    accent: normalizeHexColor(theme.accentColor, ''),
    secondary: normalizeHexColor(theme.secondaryColor, ''),
    words: theme.wordColors,
  };
}

/** These properties can also be applied to the parent of the type layer. */
export function stageInks(entry: GalleryEntry, kind: Variant = 'dark'): string {
  const p = palette(entry, kind);
  if (!p) return '';
  return (['ground', 'ink', 'accent', 'secondary'] as const)
    .filter(key => p[key])
    .map(key => `--stage-${key}:${p[key]}`)
    .join(';');
}

/** Keep the order and indices of wordColors, including repeated colours. */
export function scenery(entry: GalleryEntry, kind: Variant = 'dark'): string {
  const p = palette(entry, kind);
  if (!p) return '';
  const buttons = p.words.map(({ word, color }, index) => {
    const ink = normalizeHexColor(color, '');
    if (!word || !ink) return '';
    const label = `${escapeHtml(word)} ${ink.toUpperCase()}`;
    return `<button type="button" data-swatch-index="${index}" style="--word-ink:${ink}"
      class="folio-swatch${index === 0 ? ' is-current' : ''}" aria-pressed="${index === 0}"
      title="${label}" aria-label="${label}"></button>`;
  }).join('');
  return `<div class="folia-landscape" data-kind="${p.kind}" style="${stageInks(entry, kind)}">
    ${buttons ? `<div class="folio-swatches" role="group" aria-label="高亮词配色">${buttons}</div>` : ''}
  </div>`;
}

/** Hard stops keep the four cached colour samples separate, even at list size. */
export function miniature(entry: GalleryEntry, kind: Variant = 'dark'): string {
  const p = palette(entry, kind);
  if (!p) return '';
  const inks = [p.ground, p.ink, p.accent, p.secondary].filter(Boolean);
  if (!inks.length) return '';
  const stops = inks.map((c, i) => `${c} ${100 * i / inks.length}% ${100 * (i+1) / inks.length}%`);
  const fill = inks.length === 1 ? inks[0] : `linear-gradient(107deg,${stops.join(',')})`;
  return `<span class="folia-miniature" aria-hidden="true" style="background:${fill}"></span>`;
}

export const sceneryStyles = String.raw`
.folia-landscape,.folia-miniature {
  display:block; position:absolute; inset:0; overflow:hidden;
  border-radius:inherit; pointer-events:none;
}
.folia-landscape {background:var(--stage-ground)}
.folio-swatches {
  position:absolute; inset:auto 0 0; height:24%; display:flex; align-items:stretch;
  gap:1px; pointer-events:auto;
}
.folio-swatches .folio-swatch {
  position:relative; display:block; flex:1 1 0; min-width:0;
  padding:0; border:0; border-radius:0; margin:0; background:none;
  cursor:pointer; touch-action:manipulation; color:var(--stage-ink);
}
.folio-swatch::before {
  content:""; display:block; position:absolute; inset:0; background:var(--word-ink);
  transform:scaleY(.666667); transform-origin:50% 100%;
  transition:transform .48s cubic-bezier(.18,.78,.18,1);
}
.folio-swatches .folio-swatch:focus-visible {outline:2px solid currentColor; outline-offset:-3px}
@media(hover:hover) {
  .folio-swatch:hover::before {transform:scaleY(.82)}
}
.folio-swatch.is-current::before,.folio-swatch:focus-visible::before {transform:scaleY(1)}
@media(prefers-reduced-motion:reduce) {
  .folio-swatch::before {transition:none}
}
`;

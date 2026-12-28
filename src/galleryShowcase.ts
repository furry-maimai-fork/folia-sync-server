import { logo, icon } from './galleryArt.js';
import { escapeHtml, normalizeHexColor, type GalleryEntry, type ThemeSummary } from './stageGalleryView.js';

type Side = 'light' | 'dark';

// Keep the same order as wordColors, even when several words share a colour.
function spectrum(theme: ThemeSummary | null): string {
  const tones = theme?.wordColors ?? [];
  const fraction = (n: number) => (100 * n / tones.length).toFixed(3) + '%';
  const stops = tones.map(({ color }, i) => {
    return `${normalizeHexColor(color, 'currentColor')} ${fraction(i)} ${fraction(i + 1)}`;
  });
  const paint = stops.length > 1
    ? `linear-gradient(to right,${stops.join(',')})`
    : normalizeHexColor(tones[0]?.color, 'none');
  return `<div class="spectrum" aria-hidden="true" style="--paint:${paint}"></div>`;
}

function sheet(side: Side, theme: ThemeSummary): string {
  const daytime = side === 'light';
  const label = daytime ? '浅色' : '深色';
  const colors = [
    ['背景', theme.backgroundColor], ['主色', theme.primaryColor],
    ['强调色', theme.accentColor], ['次色', theme.secondaryColor],
  ].map(([role, color]) => {
    const hex = normalizeHexColor(color, '');
    return hex ? `<div class="color" style="--color:${hex}">
      <dt>${role}</dt><dd>${hex.toUpperCase()}</dd>
    </div>` : '';
  }).join('');
  const highlights = theme.wordColors.map(({word,color}) => {
    const ink = normalizeHexColor(color, '');
    if (!ink) return '';
    return `<li><bdi style="color:${ink}">${escapeHtml(word)}</bdi><code>${ink.toUpperCase()}</code></li>`;
  }).join('');
  return `<section class="sheet ${side}" aria-label="${label}主题">
    <div class="about">
      <h2>${icon(daytime ? 'sun' : 'moon')}<bdi>${escapeHtml(theme.name || label + '主题')}</bdi></h2>
      ${theme.description ? `<p dir="auto">${escapeHtml(theme.description)}</p>` : ''}
    </div>
    <dl aria-label="主题颜色">${colors}</dl>
    ${highlights ? `<div class="words">
      <h3>高亮词<sup>${theme.wordColors.length}</sup></h3>
      <ul>${highlights}</ul>
    </div>` : ''}
  </section>`;
}

// The title is set once across the two backgrounds. A single stored palette
// gets the full width, without a synthetic counterpart.
export function renderShowcasePage(entry: GalleryEntry): string {
  const {light, dark} = entry.stage;
  const title = escapeHtml(entry.songTitle || '未记歌名');
  const first = light ?? dark;
  const last = dark ?? light;
  const units = Array.from(entry.songTitle).reduce((n,ch) => n + (/[\x00-\x7F]/.test(ch) ? .59 : 1), 0);
  const titleSize = Math.max(4.1, Math.min(10.4, 54 / Math.max(1,units)));
  const style = [
    `--paper:${normalizeHexColor(first?.backgroundColor,'#101011')}`,
    `--ink:${normalizeHexColor(first?.primaryColor,'#fafafa')}`,
    `--paper2:${normalizeHexColor(last?.backgroundColor,'#101011')}`,
    `--ink2:${normalizeHexColor(last?.primaryColor,'#fafafa')}`,
    `--size:${titleSize.toFixed(2)}`,
  ].join(';');
  return `<!doctype html>
<html lang="zh-CN" style="${style}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title} - Folia</title>
<style>${showcaseStyles}</style>
</head>
<body>
<main id="stage-showcase" class="${light && dark ? 'pair' : 'single'}">
  <header>
    <div class="brand">${logo}<span>Folia</span></div>
    <div class="line">
      ${spectrum(light)}
      <h1 dir="auto">${title}</h1>
      ${spectrum(dark)}
    </div>
  </header>
  <div class="pages">
    ${light ? sheet('light',light) : ''}${dark ? sheet('dark',dark) : ''}
    ${!first ? '<p class="empty">未保存主题配色</p>' : ''}
  </div>
</main>
</body>
</html>`;
}

const showcaseStyles = String.raw`
* {box-sizing:border-box}
:root {
  --bg:var(--paper);
  --face:linear-gradient(90deg,var(--ink) 50%,var(--ink2) 50%);
  --base:linear-gradient(90deg,var(--paper) 50%,var(--paper2) 50%);
  --font:Inter,-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif;
  color:var(--ink);background:var(--base);font-family:var(--font);
  -webkit-text-size-adjust:100%;-webkit-print-color-adjust:exact;print-color-adjust:exact;
}
body,h1,h2,h3,p,dl,dd,ul {margin:0}
body {
  min-height:100vh;min-height:100svh;display:grid;align-items:center;
  text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased;
}
main {
  width:100%;min-width:0;overflow:clip;background:var(--base);
  padding:clamp(28px,3.2vw,54px) 0 clamp(36px,4.1vw,70px);
}
header {text-align:center}
.brand {
  --logo:clamp(22px,1.85vw,32px);
  display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:.42em;
  font:bold var(--logo)/1 Arial,sans-serif;letter-spacing:-.065em;
}
.brand-mark {justify-self:end;height:1.12em;width:1.12em}
.brand span {justify-self:start;color:var(--ink2)}
.line {
  display:grid;grid-template-columns:minmax(0,1fr) fit-content(65%) minmax(0,1fr);
  align-items:center;gap:clamp(28px,5vw,96px);
  margin:clamp(30px,3.25vw,58px) 0 clamp(38px,4.55vw,76px);
}
h1 {
  color:transparent;background:var(--face);background-clip:text;-webkit-background-clip:text;
  font-size:clamp(33px,calc(var(--size) * 1vw),calc(var(--size) * 16px));
  font-weight:750;letter-spacing:-.053em;padding:0 .09em 0 .04em;min-width:0;
  line-height:1.23;overflow-wrap:anywhere;text-wrap:balance;
}
.spectrum {
  height:clamp(52px,7.6vw,128px);transform:skewX(-16deg);
  background:var(--paint);border-radius:clamp(6px,.82vw,15px);
}
.spectrum:first-child {margin-left:clamp(15px,4vw,80px)}
.spectrum:last-child {margin-right:clamp(15px,4vw,80px)}
.pages {
  --gap:clamp(22px,4.1vw,74px);
  max-width:1560px;margin-inline:auto;
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));row-gap:clamp(26px,2.55vw,42px);
}
.single .pages {grid-template-columns:minmax(0,1fr);max-width:820px}
.sheet {
  min-width:0;display:grid;grid-template-rows:subgrid;grid-row:span 3;
  padding-inline:var(--gap);align-items:start;
  --rule:color-mix(in srgb,currentColor 20%,transparent);
}
.sheet.dark {color:var(--ink2)}
.about {overflow-wrap:anywhere}
h2 {
  display:flex;align-items:center;gap:.4em;
  font-size:clamp(21px,2.1vw,34px);line-height:1.3;
  letter-spacing:-.03em;font-weight:650;
}
.glyph {width:.84em;height:.84em;flex:none}
.about p {
  margin-top:.6em;font-size:clamp(15px,1.22vw,20px);
  font-weight:450;line-height:1.65;text-wrap:pretty;
}
dl {display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
.color {min-width:0;position:relative}
.color::before {
  display:block;content:"";height:clamp(48px,4.15vw,74px);
  background:var(--color);margin-bottom:13px;
}
.color:first-child::before {border-radius:10px 0 0 10px;box-shadow:inset 0 0 0 1px var(--rule)}
.color:last-child::before {border-radius:0 10px 10px 0}
dt {font-size:clamp(13px,1vw,16px);font-weight:550;line-height:1.4}
dd {
  margin:5px 0 0;letter-spacing:-.025em;
  font:500 clamp(12px,1vw,16px)/1.35 ui-monospace,SFMono-Regular,Consolas,monospace;
}
.words {min-width:0}
.words h3 {
  display:flex;align-items:center;gap:6px;
  margin-bottom:clamp(14px,1.65vw,26px);
  font-size:clamp(14px,1.25vw,20px);line-height:1.32;font-weight:600;
}
.words h3::after {content:"";height:1px;flex:1;background:var(--rule);margin-left:10px}
.words sup {font:500 .73em/1.3 var(--font);align-self:flex-start}
.words ul {
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));list-style:none;
  padding:0;row-gap:clamp(16px,1.6vw,25px);
}
.words li {min-width:0;padding-right:5px}
.words bdi {
  display:block;font-size:clamp(15px,1.58vw,25px);font-weight:660;line-height:1.3;
  overflow-wrap:anywhere;letter-spacing:-.03em;text-wrap:balance;
}
.words code {
  display:block;margin-top:5px;
  font:500 clamp(11px,.92vw,14px)/1.25 ui-monospace,SFMono-Regular,Consolas,monospace;
  color:color-mix(in srgb,currentColor 76%,var(--paper));
}
.dark .words code {color:color-mix(in srgb,currentColor 76%,var(--paper2))}
.empty {text-align:center}
@supports not (grid-template-rows:subgrid) {
  .sheet {display:flex;flex-direction:column}
  dl,.words {width:100%}
}
@media (max-width:940px) {
  .pair .words ul {grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media (max-width:780px) {
  .pages {--gap:3.8vw;row-gap:25px}
  .line {gap:5vw;margin:34px 0 41px;grid-template-columns:minmax(0,1fr) fit-content(62%) minmax(0,1fr)}
  h1 {font-size:clamp(25px,calc(var(--size)*1.22vw),77px)}
  h2 {font-size:clamp(18px,3.6vw,24px)}
  .about p {font-size:14px}
  .words bdi {font-size:clamp(14px,2.6vw,18px)}
  .words code {font-size:10px}
  .words li {padding-right:2px}
  .words ul {row-gap:14px}
  dd {font-size:10px}
  dt {font-size:12px}
  .color::before {height:38px;margin-bottom:8px}
}
@media (max-width:510px) {
  .brand {--logo:18px}
  .spectrum {height:10vw;border-radius:4px}
  .line {margin:26px 0 32px}
  .pages {--gap:3.95vw;row-gap:19px}
  .about p {font-size:13px;line-height:1.55}
  h2 {font-size:clamp(16px,4.45vw,21px)}
  .pair dl {grid-template-columns:repeat(2,minmax(0,1fr));row-gap:13px}
  .pair .color::before {height:25px;margin-bottom:6px}
  .pair .color:nth-child(odd)::before {border-radius:6px 0 0 6px}
  .pair .color:nth-child(even)::before {border-radius:0 6px 6px 0}
  dd {margin-top:2px;font-size:11px}
  .pair .words ul {grid-template-columns:repeat(2,minmax(0,1fr))}
  .single .words ul {grid-template-columns:repeat(3,minmax(0,1fr))}
  .words bdi {font-size:clamp(13px,3.5vw,16px)}
  .words code {margin-top:3px}
}
@media (forced-colors:active) {
  h1 {color:CanvasText;background:none}
}
`;

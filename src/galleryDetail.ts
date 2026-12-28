import type { GalleryEntry, ThemeSummary } from './stageGalleryView.js';
import { escapeHtml, normalizeHexColor } from './stageGalleryView.js';
import { icon } from './galleryArt.js';

type Scheme = 'light' | 'dark';

function palettePage(kind: Scheme, theme: ThemeSummary): string {
  const swatches = [
    ['背景', theme.backgroundColor], ['主色', theme.primaryColor],
    ['强调色', theme.accentColor], ['次色', theme.secondaryColor],
  ].map(([name, hex]) => {
    const value = normalizeHexColor(hex, '').toUpperCase();
    if (!value) return '';
    return `<button type="button" class="tone" data-copy="${value}" style="--tone:${value}"
      aria-label="复制${name} ${value}" title="复制 ${value}">
      <i aria-hidden="true">${icon('copy')}</i>
      <span>${name}</span><code>${value}</code></button>`;
  }).join('');
  const words = theme.wordColors.map(({ word, color }, index) => {
    const ink = normalizeHexColor(color, '').toUpperCase();
    if (!ink) return '';
    return `<button type="button" class="mark-word" data-word-index="${index}" data-copy="${ink}" style="--tone:${ink}"
      title="复制 ${ink}" aria-label="${escapeHtml(word)}，复制 ${ink}"><bdi>${escapeHtml(word)}</bdi></button>`;
  }).join('');
  const base = normalizeHexColor(theme.backgroundColor, 'var(--bg)');
  const label = kind === 'dark' ? '深色' : '浅色';
  return `<section class="scheme-panel" data-kind="${kind}" aria-label="${label}配色">
    ${theme.name ? `<h3>${escapeHtml(theme.name)}</h3>` : ''}
    ${theme.description ? `<p>${escapeHtml(theme.description)}</p>` : ''}
    <div class="tone-strip">${swatches}</div>
    ${words ? `<h4>高亮词<sup>${theme.wordColors.length}</sup></h4>
      <div class="word-set" style="--sheet:${base}">${words}</div>` : ''}
  </section>`;
}

export function detailNotes(entry: GalleryEntry): string {
  const { songTitle, stage } = entry;
  const width = Array.from(songTitle).reduce((n,c) => n + (c.charCodeAt(0) < 128 ? .56 : 1), 0);
  const size = width > 15 ? 37 : width > 9 ? 44 : width > 6 ? 54 : 68;
  const schemes = (['dark','light'] as const).filter(kind => stage[kind]);
  const switcher = schemes.map(kind => `<button type="button" data-scheme="${kind}">
    ${icon(kind === 'dark' ? 'moon' : 'sun')}${kind === 'dark' ? '深色' : '浅色'}</button>`).join('');
  return `<h1 tabindex="-1" dir="auto" style="--title-size:${size}px">${escapeHtml(songTitle || '未记歌名')}</h1>
    ${schemes.length ? `<section class="scheme-group">
      <div class="scheme-head"><h2>主题配色</h2>
        ${schemes.length > 1 ? `<div class="scheme-switch" role="group" aria-label="切换配色方案">${switcher}</div>` :
          `<span class="single-scheme">${schemes[0]==='light'?'浅色':'深色'}</span>`}
      </div>
      <div class="scheme-window">${schemes.map(k=>palettePage(k,stage[k]!)).join('')}</div>
    </section>` : ''}`;
}

export const detailStyles = String.raw`
.detail-meta {
  display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px 18px;
  color:var(--muted);font-size:clamp(13px,1.1vw,16px);font-variant-numeric:tabular-nums;
  margin-top:clamp(14px,1.35vw,24px);
}
.preview-caption p {
  margin-top:9px;color:var(--muted);font-size:clamp(13px,1.13vw,17px);
  line-height:1.68;overflow-wrap:anywhere;text-wrap:pretty;
}
.sample:has(.scene[data-active=dark]) .caption-light,
.sample:has(.scene[data-active=light]) .caption-dark {display:none}
.detail .notes {
  min-width:0;overflow-wrap:anywhere;container-type:inline-size;
  font-variant-numeric:tabular-nums;letter-spacing:-.01em;
}
.detail .notes h1 {
  margin:0 0 0 -.035em;font-size:min(var(--title-size),14cqi);
  font-weight:700;letter-spacing:-.05em;line-height:1.14;text-wrap:balance;outline:none;
}
.scheme-head,.scheme-switch,.word-set {
  display:flex;align-items:center;
}
.scheme-group {border-top:1px solid var(--line);margin-top:clamp(22px,5cqi,34px);padding:clamp(14px,3.3cqi,23px) 0 24px}
.scheme-head {justify-content:space-between;gap:8px;min-height:40px}
.scheme-head h2 {font-size:clamp(20px,4.7cqi,26px);line-height:1.35;letter-spacing:-.04em}
.scheme-switch {position:relative;gap:0;font-size:14px}
.scheme-switch button {
  width:clamp(60px,14cqi,77px);min-height:42px;gap:5px;
  font-weight:500;color:var(--muted);border-radius:6px;white-space:nowrap;
}
.scheme-switch .glyph {width:16px;height:16px}
.scheme-switch [aria-pressed=true],.scheme-switch button:hover {color:var(--ink)}
.scheme-switch::after {
  content:'';position:absolute;bottom:1px;left:calc(25% - 10px);
  height:3px;border-radius:3px;width:20px;background:var(--ink);
  transition:transform .46s var(--ease);
}
.detail[data-palette=light] .scheme-switch::after {transform:translateX(clamp(60px,14cqi,77px))}
.single-scheme,.scheme-panel p {color:var(--muted);font-size:14px;line-height:1.65}
.scheme-window {overflow:hidden;position:relative;overflow-anchor:none}
.scheme-panel {display:flow-root;min-width:0;padding-top:14px;background:var(--bg)}
.scheme-panel h3 {font-weight:580;font-size:clamp(17px,3.5cqi,20px);line-height:1.45;letter-spacing:-.022em}
.scheme-panel p {margin:5px 0 0}
.js .scheme-window[data-live] .scheme-panel {transition:transform .48s var(--ease)}
.js .detail[data-palette=light] .scheme-panel[data-kind=dark],
.js .detail[data-palette=dark] .scheme-panel[data-kind=light] {position:absolute;inset:0 0 auto}
.js .detail[data-palette=light] .scheme-panel[data-kind=dark] {transform:translateX(-100%)}
.js .detail[data-palette=dark] .scheme-panel[data-kind=light] {transform:translateX(100%)}
.js .detail:not([data-palette]) .scheme-panel:nth-child(2) {display:none}
html:not(.js) .scheme-switch {display:none}
.tone-strip {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:18px 0 24px}
.tone {
  flex-direction:column;min-width:0;align-items:stretch;text-align:left;
  gap:3px;line-height:1.35;outline-offset:-1px;
}
.tone i {
  position:relative;display:grid;place-items:center;overflow:hidden;
  background:var(--tone);height:clamp(48px,12cqi,76px);margin-bottom:7px;
  transition:transform .42s var(--ease);transform-origin:bottom;
  box-shadow:inset 0 0 0 1px #80808032;
}
.tone:first-child i {border-radius:12px 0 0 12px}
.tone:last-child i {border-radius:0 12px 12px 0}
.tone i .glyph {
  color:white;mix-blend-mode:difference;width:18px;height:18px;
  transform:translateY(260%);transition:transform .4s var(--ease);
}
.tone span {font-size:14px;font-weight:530}
.tone code {font:clamp(10px,2.64cqi,12px)/1.5 ui-monospace,"SFMono-Regular",Menlo,monospace;color:var(--muted)}
.tone:active i {transform:scaleY(.92)}
.tone:focus-visible .glyph {transform:translateY(0)}
.scheme-panel h4 {font-size:17px;font-weight:600;letter-spacing:-.026em;margin:0 0 9px}
.word-set {
  flex-wrap:wrap;gap:5px 18px;background:var(--sheet);
  padding:clamp(10px,3cqi,20px) clamp(14px,4cqi,24px);
  border-radius:13px;box-shadow:inset 0 0 0 1px #80808025;
}
.mark-word {
  position:relative;min-width:0;max-width:100%;min-height:32px;text-align:start;
  font-size:clamp(15px,3.35cqi,18px);font-weight:610;letter-spacing:-.018em;
  color:var(--tone);
}
.mark-word bdi {min-width:0;transition:transform .38s var(--ease)}
.mark-word::before {
  content:'';position:absolute;bottom:0;left:0;width:100%;height:2px;
  background:var(--tone);transform-origin:left;transform:scaleX(0);
  border-radius:3px;transition:transform .43s var(--ease);
}
.mark-word:focus-visible::before,.mark-word:active::before {transform:scaleX(1)}
@media(hover:hover){
  .tone:hover:not(:active) i {transform:scaleY(1.09)}
  .tone:hover .glyph {transform:translateY(0)}
  .mark-word:hover::before {transform:scaleX(1)}
  .mark-word:hover bdi {transform:translateY(-2px)}
}
@container(max-width:395px) {
  .detail .notes h1 {font-size:min(var(--title-size),11.7cqi)}
  .scheme-switch button,.tone span {font-size:13px}
  .scheme-panel p {font-size:13px}
  .scheme-panel {padding-top:10px}
  .word-set {gap:4px 15px}
}
`;

export const detailClient = String.raw`
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const animations=new WeakMap();
  const activeWords=new WeakMap();
  const initialized=new WeakSet();
  const send=(el,name,detail)=>el.dispatchEvent(new CustomEvent(name,{bubbles:true,detail}));

  // A second click starts from the height on screen, including mid-reversal.
  function resize(el,from,to) {
    animations.get(el)?.cancel();
    animations.delete(el);
    if (reduced.matches || !el.animate || Math.abs(from-to)<.5) return;
    const tween=el.animate({height:[from+'px',to+'px']},
      {duration:430,easing:'cubic-bezier(.18,.78,.18,1)'});
    animations.set(el,tween);
    tween.onfinish=()=>{
      if (animations.get(el)!==tween) return;
      animations.delete(el);
    };
  }

  function select(detail,kind,initial=false) {
    const box=detail.querySelector('.scheme-window');
    if (!box || !initial && kind===detail.dataset.palette) return;
    const pages=Array.from(box.querySelectorAll('.scheme-panel'));
    const target=pages.find(page=>page.dataset.kind===kind) || pages[0];
    if (!target) return;
    const current=box.getBoundingClientRect().height;
    kind=target.dataset.kind;
    activeWords.delete(detail);
    detail.dataset.palette=kind;
    pages.forEach(page=>{page.inert=page!==target});
    detail.querySelectorAll('[data-scheme]').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.scheme===kind));
    });
    if (!initial) resize(box,current,target.offsetHeight);
    box.setAttribute('data-live','');
    send(detail,'folia:palette',{kind});
  }
  function initialize() {
    const detail=document.querySelector('#reader .detail');
    if (!detail || initialized.has(detail)) return;
    initialized.add(detail);
    select(detail,detail.dataset.palette || document.documentElement.dataset.theme || 'dark',true);
  }
  document.addEventListener('folia:detail',initialize);
  initialize();

  document.addEventListener('click',event=>{
    const button=event.target.closest('.notes [data-scheme]');
    if (button) select(button.closest('.detail'),button.dataset.scheme);
  });

  function highlight(detail,button) {
    if (!detail || button===activeWords.get(detail)) return;
    if (!button && !activeWords.has(detail)) return;
    if (button) activeWords.set(detail,button);
    else activeWords.delete(detail);
    if (button) send(detail,'folia:word',{index:Number(button.dataset.wordIndex)});
  }
  // Moving from a button to its text, or directly to a neighbour, must not
  // insert an intervening reset frame.
  for (const type of ['pointerover','focusin','pointerout','focusout']) {
    document.addEventListener(type,e=>{
      const button=e.target.closest('.notes .mark-word');
      if (!button || button.closest('[inert]')) return;
      const detail=button.closest('.detail');
      if (type==='focusin' || type==='pointerover') highlight(detail,button);
      else {
        const next=e.relatedTarget?.closest?.('.notes .mark-word');
        if (next && next.closest('.detail')===detail) return;
        if (activeWords.get(detail)===button) highlight(detail,null);
      }
    });
  }
})();
`;

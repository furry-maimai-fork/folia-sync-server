// Public stage gallery. All motion is geometric; there is no opacity tween.
export const galleryStyles = String.raw`
:root {
  --bg:#09090a; --ink:#fafafa; --muted:#a4a5aa; --sub:#c3c4c8; --dim:#818287;
  --line:#29292c; --field:#1a1a1c; --fill:#262628; --hair:#343437;
  --edge:max(5.6vw,(100vw - 1512px) / 2); --main:max(6.4vw,(100vw - 1410px) / 2);
  --bar:clamp(68px,9.4svh,94px); --ease:cubic-bezier(.18,.78,.18,1);
  --sans:"Inter",-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif;
  color:var(--ink); background:var(--bg); color-scheme:dark; font-family:var(--sans); -webkit-text-size-adjust:100%;
}
:root[data-theme=light] {
  --bg:#fff; --ink:#101011; --muted:#696a6e; --sub:#444449; --dim:#797a7e;
  --line:#e8e8ea; --field:#f5f5f6; --fill:#eaeaec; --hair:#dfdfe2; color-scheme:light;
}
*,*::before,*::after {box-sizing:border-box}
[hidden],html:not(.js) .js-only,.embedded .mast {display:none!important}
:root.embedded {--bar:0px}
body,h1,h2,h3,h4,p,dl,dd {margin:0}
body {overflow:hidden; overscroll-behavior:none}
a,button,input,summary {color:inherit;font:inherit;text-decoration:none;-webkit-tap-highlight-color:transparent}
button,input {padding:0;border:0;background:none}
button,summary {cursor:pointer}
button,summary {user-select:none}
button {display:inline-flex;align-items:center;justify-content:center;gap:8px}
a:focus-visible,button:focus-visible,summary:focus-visible {outline:2px solid currentColor;outline-offset:3px}
::selection {color:var(--bg);background:var(--ink)}
.glyph {display:block;width:1.25em;height:1.25em;flex:none;pointer-events:none}
.muted {color:var(--muted)}
.round {flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;transition:transform .46s var(--ease)}
.round:active,.song:active .go {transform:scale(.9)}
.mast,.mast-tools,.brand,.hero,.toolbar,.detail-nav,.return {display:flex;align-items:center}
.mast {height:var(--bar);position:relative;z-index:6;background:var(--bg);padding-inline:var(--edge);justify-content:space-between}
.brand {gap:10px;font:700 24px/1 Arial,sans-serif;letter-spacing:-.065em}
.brand-mark {width:29px;height:29px}
.mast-tools {gap:9px;margin-right:-11px;font-size:18px}
.mast-tools .round:hover {transform:translateY(-2px) rotate(-5deg)}
.theme {overflow:hidden}
.theme span {display:grid;place-items:center;transition:transform .58s var(--ease)}
.theme .glyph {grid-area:1/1}

[data-theme=light] .theme span {transform:translateY(-185%)}
.theme .glyph + .glyph {transform:translateY(185%)}
[data-theme=light] .theme .glyph:first-child {rotate:26deg}
.theme .glyph {transition:rotate .55s var(--ease)}
.viewport {position:fixed;inset:var(--bar) 0 0;overflow:auto;overflow-x:hidden;overflow-anchor:none;overscroll-behavior:contain;scrollbar-width:none;background:var(--bg)}
.viewport::-webkit-scrollbar {display:none}
#library {z-index:1}
#reader {z-index:2}
#library.moving,#reader.moving {touch-action:none;overflow:hidden}
#search-form {--size:clamp(50px,3.92vw,60px);display:flex;align-items:center;gap:13px;padding:7px 8px 7px 23px;border-radius:80px;background:var(--field);box-shadow:inset 0 0 0 1px var(--line);height:var(--size);position:relative;overflow:hidden}
#search-form:focus-within {box-shadow:inset 0 0 0 1.5px var(--muted)}
#search-form>.glyph {color:var(--sub);width:22px;height:22px}
#q {flex:1;min-width:0;width:0;outline:none;height:100%;font-size:clamp(16px,1.15vw,19px);caret-color:var(--ink)}
#q::placeholder {color:var(--muted)}
.submit {height:calc(var(--size) - 16px);width:calc(var(--size) - 16px);background:var(--ink);color:var(--bg);font-size:19px}
.submit .glyph {transition:transform .44s var(--ease)}
.submit:hover .glyph {transform:translateX(3px)}
.clear {width:30px;height:34px;margin-right:-5px;color:var(--muted)}
.clear:hover {color:var(--ink)}
#q:placeholder-shown+.clear {display:none}
#search-form[aria-busy=true] .submit .glyph {animation:seek .96s var(--ease) infinite}
@keyframes seek {from {transform:translateX(-3px)}50% {transform:translateX(4px)}to {transform:translateX(-3px)}}

.notice {position:fixed;z-index:10;left:50%;bottom:max(26px,env(safe-area-inset-bottom));background:var(--ink);color:var(--bg);padding:13px 23px;font-size:14px;border-radius:40px;white-space:nowrap;max-width:95vw;transform:translate(-50%,calc(160% + 40px));transition:transform .48s var(--ease);pointer-events:none}
.notice.visible {transform:translate(-50%,0)}
::view-transition-group(root),::view-transition-new(root),::view-transition-old(root) {
  animation:none!important;mix-blend-mode:normal;
}
::view-transition-new(root) {z-index:2}
::view-transition-old(root) {z-index:1}


.shell {margin-inline:var(--main);padding-bottom:max(70px,env(safe-area-inset-bottom))}
.hero,.detail-nav {justify-content:space-between;gap:28px;min-height:clamp(108px,15svh,162px);padding:12px 0 22px}
.hero h1 {font-size:clamp(44px,4.4vw,78px);letter-spacing:-.055em;line-height:1.1;margin-left:-.04em}
#search-form {width:min(420px,39vw);gap:11px;padding-left:19px}
#search-form>.glyph {height:20px;width:20px}
#q {font-size:16px}
.submit .glyph {width:20px;height:20px}
.spread {
  display:grid;grid-template-columns:minmax(0,1.04fr) minmax(0,1fr);align-items:start;
  gap:clamp(36px,5.5vw,104px);position:relative;padding-top:16px;
}
.inspection {position:sticky;top:clamp(20px,4.2svh,56px);min-width:0;isolation:isolate}
.scene {
  width:100%;aspect-ratio:1.71;position:relative;isolation:isolate;container-type:inline-size;
  border-radius:clamp(18px,1.9vw,32px);overflow:hidden;overflow:clip;box-shadow:0 0 0 1px #80808020;
}
.scene-flight {position:fixed;inset:0;z-index:4;pointer-events:none}
.scene-flight .scene {position:absolute;left:0;top:0;will-change:transform}
.scene.unavailable {background:var(--field);color:var(--muted);display:grid;place-items:center;font-size:16px}
.sample-side {position:absolute;inset:0;isolation:isolate;color:var(--stage-ink);background:var(--stage-ground)}
.sample-side[data-side=light] {z-index:1;clip-path:inset(0 0 0 100%)}
[data-active=light] .sample-side[data-side=light] {clip-path:inset(0)}
[data-palette=light] .scene .sample-side[data-side=light] {clip-path:inset(0)}

.scene[data-live] .sample-side[data-side=light] {transition:clip-path .48s var(--ease)}
.legend,.scheme-name,.word-index,.preview-caption,.more {display:flex;align-items:center}
.legend {position:absolute;top:0;left:5.6%;right:5.6%;height:22%;gap:12px;justify-content:space-between;font-weight:550;font-size:clamp(13px,2.58cqi,20px);pointer-events:none}
.scheme-name {gap:8px;min-width:0}
.scheme-name bdi {white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.word-index {gap:.55em;flex:none;font-weight:500;font-size:clamp(11px,2.23cqi,16px);font-variant-numeric:tabular-nums}
.word-index b {font-weight:650}
.word-index span {margin-right:.3em}
.scene folia-kinetics {z-index:2;left:7%;right:7%;color:var(--stage-ink,var(--ink))}
.stepper {z-index:3;position:absolute;inset:0 2.4%;pointer-events:none;display:flex;align-items:center;justify-content:space-between}
.stepper .round {pointer-events:auto;width:clamp(34px,7cqi,48px);height:clamp(36px,7cqi,48px);color:var(--stage-ink);font-size:clamp(15px,3.1cqi,20px)}
.stepper .glyph {transition:transform .42s var(--ease)}
.stepper .prev:hover .glyph {transform:translateX(-4px)}
.stepper .next:hover .glyph {transform:translateX(4px)}
.scene:not(:has(.folio-swatch:nth-child(2))) .stepper,.scene[data-short] .stepper {display:none}
html:not(.js) .stepper {display:none}
.preview-caption {justify-content:space-between;gap:18px;margin-top:clamp(22px,3.3svh,38px)}
.preview-caption>div,.caption-title {min-width:0}
.caption-title {display:block;font-size:clamp(29px,2.69vw,50px);line-height:1.25;letter-spacing:-.045em;font-weight:650;overflow-wrap:anywhere;text-wrap:balance}
.more {background:var(--ink);color:var(--bg);border-radius:60px;min-height:48px;gap:13px;padding:0 22px;font-size:15px;white-space:nowrap;font-weight:580;transition:transform .42s var(--ease)}
.more .glyph,.return .glyph {transition:transform .42s var(--ease)}
.more:hover .glyph {transform:translateX(3px)}
.more:active {transform:scale(.96)}
.sample {background:var(--bg);position:relative}
.sample.departing {position:absolute;inset:0;pointer-events:none;z-index:3}
.detail-nav {min-height:clamp(80px,10svh,104px);padding-bottom:18px;gap:12px;white-space:nowrap}
.return {gap:6px;min-height:44px;font-size:16px;font-weight:550;margin-left:-5px}
.return:hover .glyph {transform:translateX(-4px)}
.share {color:var(--muted);font-size:14px;min-height:44px}
.share:hover {color:var(--ink)}
.catalog {position:relative;min-width:0}
.inspection[hidden]+.catalog {grid-column:1/-1}
.toolbar {gap:12px;justify-content:space-between;padding:0 0 13px;min-height:53px;margin-top:-8px}
.toolbar h2 {font-size:clamp(20px,1.68vw,28px);line-height:1.2;letter-spacing:-.05em;white-space:nowrap}
.order {
  display:inline-flex;align-items:center;justify-content:center;position:relative;gap:7px;
  min-height:44px;min-width:44px;color:var(--sub);font-size:14px;white-space:nowrap;
}
.order .glyph {width:19px;height:19px;transition:transform .42s var(--ease)}
.order:hover {color:var(--ink)}
.order:hover .glyph {transform:translateY(-2px)}
.order select {
  position:absolute;inset:0;width:100%;height:100%;margin:0;border:0;padding:0;
  font:inherit;appearance:none;background:none;color:transparent;cursor:pointer;border-radius:10px;
}
.order select:focus-visible {outline:2px solid var(--ink);outline-offset:2px}
.order option {background:var(--bg);color:var(--ink)}
sup {display:inline-block;vertical-align:top;margin:2px 0 0 6px;font:530 12px/1.2 var(--sans);letter-spacing:-.015em;color:var(--muted)}
#results {position:relative;isolation:isolate}
.song-list {position:relative}
.entry {position:relative;border-top:1px solid var(--line)}
.song {
  position:relative;display:grid;grid-template-columns:23px minmax(0,1fr) min(32%,168px) 19px;align-items:center;
  column-gap:clamp(10px,1.26vw,22px);min-height:clamp(76px,6.2vw,98px);
  font-size:15px;outline-offset:-2px;
}
.ordinal {color:var(--muted);font-size:13px;font-variant-numeric:tabular-nums}
.title {min-width:0;container-type:inline-size;padding-block:11px;transition:transform .47s var(--ease)}
.title small {
  display:flex;align-items:center;gap:10px;margin-top:4px;white-space:nowrap;
  font-size:12px;line-height:1.4;color:var(--muted);font-variant-numeric:tabular-nums;
}
.title time {border-left:1px solid var(--hair);padding-left:10px;line-height:1}
@container (max-width:194px) {.title small time {display:none}}
.title b {
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;
  font-size:clamp(17px,1.4vw,23px);font-weight:600;letter-spacing:-.025em;line-height:1.38;
}
.colors {
  --swatch-gap:clamp(5px,.55vw,9px);display:flex;align-items:center;justify-content:flex-end;
  width:100%;gap:var(--swatch-gap);height:clamp(21px,1.78vw,28px);color:var(--muted);
}
.colors>i {
  display:block;position:relative;flex:0 0 calc((100% - var(--swatch-gap)) / 2);height:100%;
  border-radius:5px;box-shadow:0 0 0 1px var(--line);
}
.go {justify-self:end;color:var(--dim);transition:transform .46s var(--ease)}
.song[aria-current] .go,.song:hover .go {transform:translate(2px,-2px);color:var(--ink)}
.song[aria-current] .ordinal {color:var(--ink);font-weight:650}
.indicator {position:absolute;width:3px;top:0;left:-17px;border-radius:3px;background:var(--ink);height:24px;transition:transform .48s var(--ease);pointer-events:none}
.song:hover .title {transform:translateX(3px)}
.song[aria-busy] .go {animation:seek .96s var(--ease) infinite}
#results>.previous {position:absolute;inset:0 0 auto;z-index:2;pointer-events:none;background:var(--bg)}
.no-result {text-align:center;padding:clamp(45px,10svh,145px) 20px;border-top:1px solid var(--line)}
.no-result p {color:var(--muted);font-size:16px;margin:12px auto;line-height:1.8}
.no-result a {color:var(--ink);text-decoration:underline;text-underline-offset:.28em}
@media (max-width:1100px) {
  :root {--main:5.6vw}
  .spread {gap:4.5vw;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr)}
  .hero {min-height:105px}
  .song {grid-template-columns:20px minmax(0,1fr) 33% 16px;column-gap:11px}
  .indicator {left:-11px}
  .more {font-size:14px;padding:0 17px;min-height:43px;gap:9px}
  .preview-caption {gap:12px}
}
@media (max-width:850px) {
  .ordinal {display:none}
  .song {grid-template-columns:minmax(0,1fr) 35% 18px}
  .more {font-size:13px;gap:6px;padding:0 14px}
  .caption-title {font-size:25px}
}
@media (max-width:740px) {
  :root {--bar:60px;--edge:5.6vw}
  .brand {font-size:21px;gap:8px}
  .brand-mark {width:25px;height:25px}
  .mast-tools {font-size:16px;gap:0}
  .hero {display:grid;grid-template-columns:minmax(0,1fr);gap:18px;min-height:0;padding:20px 0 22px}
  .hero h1 {font-size:clamp(38px,9vw,54px)}
  .embedded .hero h1 {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  #search-form {width:100%;--size:52px}
  .spread {display:block;padding:0}
  .inspection {position:relative;top:0;margin-bottom:30px}
  .scene {aspect-ratio:1.76;border-radius:17px}
  .preview-caption {margin-top:17px}
  .caption-title {font-size:clamp(24px,5.2vw,34px)}
  .more {min-height:41px;padding:0 16px;gap:9px}
  .toolbar {margin:0;min-height:54px;padding-bottom:6px}
  .song {min-height:71px;grid-template-columns:minmax(0,1fr) min(35%,160px) 15px}
  .go .glyph {width:16px}
  .colors {height:21px}
  .detail-nav {padding:3px 0 10px;min-height:63px}
  .return {font-size:14px}
}
@media(max-width:480px) {
  .order {margin-right:-11px}
  .order span {display:none}
  .order .glyph {width:21px;height:21px}
}
@media(max-width:395px) {
  .song {column-gap:9px}
  .more {min-height:40px;padding-inline:13px}
}
@media(prefers-reduced-motion:reduce) {
  *,*::before,*::after {transition:none!important;animation:none!important}
}
`;

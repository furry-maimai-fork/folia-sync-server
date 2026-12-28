// src/stageGalleryView.ts
// 云缓存对外那一面的**渲染与解析**：按歌名搜，点进去看这首歌被 AI 定成了什么样子。
//
// 缓存的键是**歌词文件的 MD5**，不是歌名 —— 歌名是推的时候顺手记在 `song_title`
// 列上的。所以检索只能走这一列：没记歌名的条目搜不到，这不是缺陷，这一面本来
// 就该只展示「知道自己在说哪首歌」的那些。
//
// 页面上出现的每一个字节都来自**任何人都能 PUT 的** payload，一律当不可信输入：
// 文本转义、颜色只认 `#hex`、词与理由都截长度。颜色尤其要卡死 —— 它们会被拼进
// `style="..."`，放过一个 `;` 就是一处注入。
//
// 这一面只读。路由与查询在 `stageGallery.ts`，这里只管把一条缓存翻成人能看的样子，
// 而且刻意不依赖 hono —— 单测要能直接引它。

export { renderShowcasePage } from './galleryShowcase.js';

import { galleryStyles } from './galleryStyles.js';
import { galleryClient } from './galleryClient.js';
import { icon, logo } from './galleryArt.js';
import { scenery, miniature, stageInks, sceneryStyles } from './galleryScenery.js';
import { stageType, typeStyles, typeClient } from './galleryKinetics.js';
import { detailNotes, detailStyles, detailClient } from './galleryDetail.js';

export const MAX_QUERY_CHARS = 64;
export const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 60;
const MAX_WORD_COLORS = 32;
const MAX_PARAM_ROWS = 24;
const MAX_REASON_CHARS = 400;
const MAX_NAME_CHARS = 120;
const MAX_WORD_CHARS = 24;
const MAX_DESCRIPTION_CHARS = 200;

/*
 * 模式名与一句话性格，跟 `src/services/lyricDirector/catalog.ts` 对齐。
 *
 * 服务端没有 i18n、也不该为了展示几个名字去引渲染层的模块，所以这里抄一份。
 * 加了新模式要两边一起补；认不出来的 id 退回显示 id 本身，不会白屏。
 */
const MODE_NAMES: Record<string, string> = {
  still: '静止',
  classic: '流光',
  cadenza: '心象',
  partita: '云阶',
  fume: '浮名',
  cappella: '群唱',
  tilt: '倾诉',
  claddagh: '回环',
  monet: '莫奈',
  diorama: '镜台',
  pendolo: '时计',
  sonnet: '商籁',
  tempera: '凝彩',
  lumiere: '绘光',
  hanabi: '花火',
  prompt: '提示词',
};

const MODE_HINTS: Record<string, string> = {
  still: '只有歌词文字，几乎无动画',
  classic: '逐字发光、旋转与呼吸浮动，均衡通用',
  cadenza: '大字心象、光晕与光束，情绪外放',
  partita: '分栏排版、阶梯式入场，叙事感强',
  fume: '纸张印刷质感、镜头缓慢推拉',
  cappella: '群聊气泡、表情与头像，轻松俏皮',
  tilt: '文字倾斜、裂开与换色，躁动感强',
  claddagh: '环形排布、绕环流转，浪漫',
  monet: '油画质感的歌词栏、缓慢滚动',
  diorama: '点云三维场景、镜头飞行，空间感强',
  pendolo: '钟表机械、指针与齿轮',
  sonnet: '日式 MV 分镜、相机运动与转场，电影感强',
  tempera: '印刷色块与拼贴、逐字入场',
  lumiere: '光场与烟雾、辉光崩解，华丽',
  hanabi: '花火粒子与夜空、升空绽放与拼贴，节庆感强',
  prompt: '提示词输入框风格、逐词 token 与卡拉OK进度，极客感',
};

/** 与 `src/services/themeSanitizer.ts` 同一条规则：只认 #rgb / #rrggbb。 */
const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const FALLBACK_BACKGROUND = '#0b0b10';
const FALLBACK_PRIMARY = '#f5f5f7';

export const normalizeHexColor = (value: unknown, fallback: string): string => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!HEX_COLOR_PATTERN.test(trimmed)) return fallback;
  const hex = trimmed.slice(1).toLowerCase();
  return hex.length === 3
    ? `#${hex.split('').map((char) => `${char}${char}`).join('')}`
    : `#${hex}`;
};

/** 色块上压什么颜色的字：按亮度在黑 / 白之间挑，别让浅色背景吃掉浅色字。 */
const pickTextColor = (background: string): string => {
  const hex = background.slice(1);
  const r = Number.parseInt(hex.slice(0, 2), 16);
  const g = Number.parseInt(hex.slice(2, 4), 16);
  const b = Number.parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#111827' : '#f8fafc';
};

const isRecord = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);

const readText = (value: unknown, limit: number): string => (
  typeof value === 'string' ? value.trim().slice(0, limit) : ''
);

export const escapeHtml = (value: unknown): string => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export interface WordColor {
  word: string;
  color: string;
}

export interface ThemeSummary {
  name: string;
  description: string;
  backgroundColor: string;
  primaryColor: string;
  accentColor: string;
  secondaryColor: string;
  fontStyle: string;
  animationIntensity: string;
  wordColors: WordColor[];
}

export interface StageSummary {
  mode: string;
  modeName: string;
  modeHint: string;
  reason: string;
  params: { key: string; value: string }[];
  light: ThemeSummary | null;
  dark: ThemeSummary | null;
}

export interface GalleryEntry {
  key: string;
  songTitle: string;
  provider: string;
  model: string;
  hits: number;
  createdAt: string;
  updatedAt: string;
  stage: StageSummary;
}

const readWordColors = (value: unknown, fallback: string): WordColor[] => {
  if (!Array.isArray(value)) return [];
  const result: WordColor[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const word = readText(entry.word, MAX_WORD_CHARS);
    if (!word) continue;
    result.push({ word, color: normalizeHexColor(entry.color, fallback) });
    if (result.length >= MAX_WORD_COLORS) break;
  }
  return result;
};

const readTheme = (value: unknown): ThemeSummary | null => {
  if (!isRecord(value)) return null;
  const backgroundColor = normalizeHexColor(value.backgroundColor, FALLBACK_BACKGROUND);
  const primaryColor = normalizeHexColor(value.primaryColor, FALLBACK_PRIMARY);
  const accentColor = normalizeHexColor(value.accentColor, primaryColor);
  const secondaryColor = normalizeHexColor(value.secondaryColor, accentColor);
  return {
    name: readText(value.name, MAX_NAME_CHARS),
    description: readText(value.description, MAX_DESCRIPTION_CHARS),
    backgroundColor,
    primaryColor,
    accentColor,
    secondaryColor,
    fontStyle: readText(value.fontStyle, 16) || 'sans',
    animationIntensity: readText(value.animationIntensity, 16) || 'normal',
    /* 高亮词没有合法颜色时退回强调色 —— 词本身还是要显示，只是不再「花」。 */
    wordColors: readWordColors(value.wordColors, accentColor),
  };
};

/*
 * 动画决策有两种来处，形状不一样：模型刚答出来的 mode 与 theme 并列在顶层，
 * 缓存条目里的则已经收进 `decision`。两种都认，跟 `normalizeStagePayload` 一致。
 */
const readDecision = (payload: Record<string, unknown>): Record<string, unknown> | null => {
  const nested = payload.decision;
  const candidate = isRecord(nested) ? nested : payload;
  if (!isRecord(candidate)) return null;
  if (!readText(candidate.mode, 64)) return null;
  return candidate;
};

export const summarizePayload = (raw: string | null): StageSummary => {
  let payload: Record<string, unknown> = {};
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isRecord(parsed)) payload = parsed;
    } catch {
      payload = {};
    }
  }

  const theme = isRecord(payload.theme) ? payload.theme : null;
  const decision = readDecision(payload);
  const mode = decision ? readText(decision.mode, 64) : '';
  const params: { key: string; value: string }[] = [];
  if (decision && isRecord(decision.params)) {
    for (const [key, value] of Object.entries(decision.params)) {
      if (params.length >= MAX_PARAM_ROWS) break;
      const rendered = typeof value === 'string' ? value : JSON.stringify(value ?? null);
      params.push({ key: key.slice(0, 48), value: String(rendered ?? '').slice(0, 120) });
    }
  }

  return {
    mode,
    modeName: mode ? (MODE_NAMES[mode] || mode) : '',
    modeHint: mode ? (MODE_HINTS[mode] || '') : '',
    reason: decision ? readText(decision.reason, MAX_REASON_CHARS) : '',
    params,
    light: readTheme(theme ? theme.light : null),
    dark: readTheme(theme ? theme.dark : null),
  };
};

/* 管理页保留原有布局，访客页面在文件下方单独渲染。 */

const STYLES = `
  :root {
    --bg: #08080b;
    --panel: rgba(255,255,255,0.045);
    --panel-strong: rgba(255,255,255,0.08);
    --line: rgba(255,255,255,0.10);
    --line-soft: rgba(255,255,255,0.06);
    --text: #f4f4f6;
    --muted: #9aa3b2;
    --accent: #8b5cf6;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    background-color: var(--bg);
    background-image: radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px);
    background-size: 24px 24px;
    color: var(--text);
    font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    padding: 32px 24px 64px;
  }
  .wrap { max-width: 960px; margin: 0 auto; }
  .head { margin-bottom: 24px; }
  h1 { font-size: 20px; font-weight: 700; margin: 0; letter-spacing: .01em; }
  .sub { font-size: 12px; color: var(--muted); margin-top: 6px; line-height: 1.6; }
  a { color: #c4b5fd; text-decoration: none; }
  a:hover { text-decoration: underline; }
  .card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: 18px;
    margin-bottom: 18px;
  }
  label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 6px; }
  input[type=text] {
    width: 100%;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: rgba(255,255,255,0.05);
    color: var(--text);
    font-size: 13px;
    font-family: inherit;
    outline: none;
  }
  input[type=text]:focus { border-color: rgba(139,92,246,.6); }
  button {
    font-family: inherit; font-size: 13px; font-weight: 600; border-radius: 10px;
    border: 1px solid var(--line); background: var(--panel-strong); color: var(--text);
    padding: 9px 14px; cursor: pointer;
  }
  button.primary { background: var(--accent); border-color: transparent; color: #fff; }
  .toolbar { display: flex; gap: 8px; align-items: flex-end; }
  .toolbar .field { flex: 1; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; margin-top: 18px; }
  .tile {
    display: block; background: var(--panel); border: 1px solid var(--line);
    border-radius: 14px; padding: 14px; color: inherit; text-decoration: none;
    transition: border-color .15s, background .15s;
  }
  .tile:hover { border-color: rgba(139,92,246,.45); background: var(--panel-strong); text-decoration: none; }
  .tile .name { font-size: 14px; font-weight: 600; line-height: 1.35; word-break: break-word; }
  .tile .meta { font-size: 11px; color: var(--muted); margin-top: 4px; }
  .badge {
    display: inline-block; font-size: 11px; font-weight: 600; padding: 3px 9px;
    border-radius: 999px; background: rgba(139,92,246,.18); border: 1px solid rgba(139,92,246,.4);
    color: #ddd6fe; margin-top: 8px;
  }
  .badge.none { background: rgba(255,255,255,.06); border-color: var(--line); color: var(--muted); }
  .dots { display: flex; gap: 4px; margin-top: 10px; }
  .dots i { width: 18px; height: 18px; border-radius: 6px; border: 1px solid rgba(255,255,255,.14); }
  .empty { color: var(--muted); font-size: 13px; padding: 24px 0; }
  h2 { font-size: 14px; font-weight: 600; margin: 0 0 12px; }
  .stage-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .stage-title { font-size: 22px; font-weight: 700; line-height: 1.3; word-break: break-word; }
  .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
  .fact { background: rgba(255,255,255,.04); border: 1px solid var(--line-soft); border-radius: 12px; padding: 10px 12px; }
  .fact span { display: block; font-size: 11px; color: var(--muted); }
  .fact b { font-size: 13px; font-weight: 600; word-break: break-all; }
  .palettes { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }
  .palette { border-radius: 14px; padding: 16px; border: 1px solid var(--line); }
  .palette .sample { font-size: 18px; font-weight: 700; line-height: 1.4; word-break: break-word; }
  .palette .desc { font-size: 12px; margin-top: 6px; opacity: .85; line-height: 1.5; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .chip { font-size: 12px; font-weight: 600; padding: 5px 10px; border-radius: 8px; }
  .chip.mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-weight: 500; }
  .words { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; align-items: center; }
  .word { font-size: 15px; font-weight: 700; padding: 4px 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line-soft); vertical-align: top; }
  th { color: var(--muted); font-weight: 500; }
  .mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
  .reason { font-size: 13px; line-height: 1.7; color: #e5e7eb; }
  .back { font-size: 12px; }
`;

export const page = (title: string, body: string, script = ''): string => `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<title>${escapeHtml(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${STYLES}</style>
</head>
<body>
<div class="wrap">${body}</div>
${script ? `<script>${script}</script>` : ''}
</body>
</html>`;

const renderModeBadge = (stage: StageSummary): string => (
  stage.modeName
    ? `<span class="badge">${escapeHtml(stage.modeName)}</span>`
    : '<span class="badge none">未定动画</span>'
);

const renderPalette = (
  label: string,
  theme: ThemeSummary | null,
  songTitle: string,
): string => {
  if (!theme) {
    return `<div class="card"><h2>${escapeHtml(label)}</h2><div class="empty">这一条里没有${escapeHtml(label)}主题。</div></div>`;
  }
  const textColor = pickTextColor(theme.backgroundColor);
  const chips: { label: string; color: string }[] = [
    { label: '主色', color: theme.primaryColor },
    { label: '强调色', color: theme.accentColor },
    { label: '次色', color: theme.secondaryColor },
  ];

  const words = theme.wordColors.length === 0
    ? `<span class="chip" style="color:${textColor};opacity:.6">没有高亮词</span>`
    : theme.wordColors
      .map((entry) => `<span class="word" style="color:${entry.color}">${escapeHtml(entry.word)}</span>`)
      .join('');

  return `
    <div class="palette" style="background:${theme.backgroundColor};color:${textColor}">
      <div style="font-size:11px;opacity:.65">${escapeHtml(label)}</div>
      <div class="sample">${escapeHtml(songTitle || 'Folia')}</div>
      ${theme.description ? `<div class="desc">${escapeHtml(theme.description)}</div>` : ''}
      <div class="chips">
        ${chips.map((chip) => `
          <span class="chip mono" style="background:${chip.color};color:${pickTextColor(chip.color)}">${escapeHtml(chip.label)} ${escapeHtml(chip.color)}</span>
        `).join('')}
      </div>
      <div style="font-size:11px;opacity:.65;margin-top:14px">AI 标出的高亮词</div>
      <div class="words">${words}</div>
      <div style="font-size:11px;opacity:.5;margin-top:10px">
        字体 ${escapeHtml(theme.fontStyle)} · 动感 ${escapeHtml(theme.animationIntensity)}
      </div>
    </div>`;
};

/*
 * 管理面板及历史副本页共用的详情正文。
 */
export const renderStageDetail = (entry: GalleryEntry): string => {
  const { stage } = entry;
  const paramRows = stage.params.length === 0
    ? '<div class="empty">这一条没有带动画参数。</div>'
    : `<table><thead><tr><th>参数</th><th>值</th></tr></thead><tbody>${
      stage.params
        .map((row) => `<tr><td class="mono">${escapeHtml(row.key)}</td><td class="mono">${escapeHtml(row.value)}</td></tr>`)
        .join('')
    }</tbody></table>`;

  return `
    <div class="card stage-head">
      <div>
        <div class="stage-title">${escapeHtml(entry.songTitle || '(未记歌名)')}</div>
        <div style="margin-top:8px">
          ${renderModeBadge(stage)}
          ${stage.modeHint ? `<span style="margin-left:8px;font-size:11px;color:var(--muted)">${escapeHtml(stage.modeHint)}</span>` : ''}
        </div>
      </div>
      <div class="mono" style="font-size:11px;color:var(--muted)">${escapeHtml(entry.key)}</div>
    </div>

    <div class="card">
      <h2>这首歌用了什么动画</h2>
      <div class="facts">
        <div class="fact"><span>动画模式</span><b>${escapeHtml(stage.modeName || '未定')}</b></div>
        <div class="fact"><span>模式 ID</span><b>${escapeHtml(stage.mode || '—')}</b></div>
        <div class="fact"><span>生成来源</span><b>${escapeHtml(entry.provider || '未知')}</b></div>
        <div class="fact"><span>模型</span><b>${escapeHtml(entry.model || '—')}</b></div>
        <div class="fact"><span>命中次数</span><b>${escapeHtml(entry.hits)}</b></div>
        <div class="fact"><span>更新时间</span><b>${escapeHtml(entry.updatedAt || '—')}</b></div>
      </div>
      ${stage.reason ? `<div style="margin-top:14px"><div style="font-size:11px;color:var(--muted);margin-bottom:6px">AI 的理由</div><div class="reason">${escapeHtml(stage.reason)}</div></div>` : ''}
    </div>

    <div class="card">
      <h2>主题颜色</h2>
      <div class="palettes">
        ${renderPalette('浅色', stage.light, entry.songTitle)}
        ${renderPalette('深色', stage.dark, entry.songTitle)}
      </div>
    </div>

    <div class="card">
      <h2>动画参数</h2>
      ${paramRows}
    </div>
  `;
};

export const clampGalleryLimit = (requested: number): number => (
  Number.isFinite(requested) ? Math.max(1, Math.min(MAX_LIMIT, requested)) : DEFAULT_LIMIT
);

/* Public, read-only gallery. The HTML endpoints also work without scripts.
 * One set of sanitized fragments is used for direct links and in-page visits. */
const nameOf = (entry: GalleryEntry) => escapeHtml(entry.songTitle || '未记歌名');
const urlOf = (e: GalleryEntry) => '/stage/entry/' + encodeURIComponent(e.key);

const publicPage = (title: string, content: string): string => `<!doctype html>
<html lang="zh-CN" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${escapeHtml(title)}</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script>
  (function(){
    const root=document.documentElement;
    root.classList.add('js');
    if (window.self !== window.top) {
      root.classList.add('embedded');
      root.dataset.theme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    } else {
      try { if(localStorage.getItem('folia-gallery-theme')==='light') root.dataset.theme='light'; } catch {}
    }
  })();
</script>
<style>${galleryStyles}
${sceneryStyles}
${typeStyles}
${detailStyles}</style>
</head>
<body>
<header class="mast">
  <a class="brand" href="/stage" aria-label="Folia 云缓存首页">${logo}Folia</a>
  <div class="mast-tools">
    <a class="round" aria-label="GitHub 源代码" href="https://github.com/furry-maimai-fork/folia-sync-server" target="_blank" rel="noopener noreferrer">${icon('github')}</a>
    <button type="button" class="round theme js-only" aria-label="切换深浅外观"><span>${icon('sun')}${icon('moon')}</span></button>
  </div>
</header>
${content}

<div role="status" class="notice"></div>
<script>${typeClient}</script>
<script>${detailClient}</script>
<script>${galleryClient}</script>
</body></html>`;


function wordScene(entry: GalleryEntry, both: boolean): string {
  const variants = (['dark','light'] as const).filter(k=>entry.stage[k]);
  if (!variants.length) return '<div class="scene unavailable">未保存主题配色</div>';
  const active = variants[0];
  const sides = (both ? variants : [active]).map(kind => {
    const theme = entry.stage[kind]!;
    const total = theme.wordColors.length;
    return `<div class="sample-side" data-side="${kind}" style="${stageInks(entry,kind)}">
      ${scenery(entry,kind)}
      <div class="legend">
        <span class="scheme-name">${icon(kind==='dark'?'moon':'sun')}<bdi>${escapeHtml(theme.name || (kind==='dark'?'深色主题':'浅色主题'))}</bdi></span>
        ${total ? `<span class="word-index"><span>高亮词</span><b>01</b> / ${String(total).padStart(2,'0')}</span>` : ''}
      </div>
    </div>`;
  }).join('');
  return `<div class="scene" data-active="${active}" style="${stageInks(entry,active)}" aria-label="高亮词配色">
    ${sides}${stageType(entry,active)}
    <div class="stepper js-only">
      <button class="round prev" type="button" aria-label="上一个高亮词" data-step="-1">${icon('back')}</button>
      <button class="round next" type="button" aria-label="下一个高亮词" data-step="1">${icon('next')}</button>
    </div>
  </div>`;
}

function activity(e: GalleryEntry, detail = false): string {
  const hits = Number.isFinite(e.hits) ? `<span>${e.hits.toLocaleString('zh-CN')} 次命中</span>` : '';
  const date = escapeHtml(e.updatedAt.slice(0, 10).replaceAll('-', '.'));
  const updated = date ? `<time datetime="${escapeHtml(e.updatedAt)}">${date}${detail ? ' 更新' : ''}</time>` : '';
  return hits + updated;
}

function caption(e: GalleryEntry): string {
  const descriptions = (['light', 'dark'] as const).map(kind => {
    const text = e.stage[kind]?.description;
    return text ? `<p class="caption-${kind}" dir="auto">${escapeHtml(text)}</p>` : '';
  }).join('');
  return `<div class="preview-caption">
    <div><a class="caption-title" data-entry="${escapeHtml(e.key)}" href="${urlOf(e)}" dir="auto">${nameOf(e)}</a>
      ${descriptions}
    </div>
    <a class="more" data-entry="${escapeHtml(e.key)}" href="${urlOf(e)}">查看详情 ${icon('forward')}</a>
  </div>`;
}

function sample(entry: GalleryEntry) {
  return `<div class="sample" data-sample="${escapeHtml(entry.key)}">${wordScene(entry,false)}${caption(entry)}</div>`;
}

export const renderEntryTiles = (entries: readonly GalleryEntry[]): string => {
  if (!entries.length) return `<div class="no-result">
    <h2>未找到歌曲</h2><p><a href="/stage" data-reset>查看最近更新</a></p>
  </div>`;
  return `<div class="song-list">${entries.map((e,i) => {
    const colors = (['light', 'dark'] as const).map(kind => {
      const theme = e.stage[kind];
      return theme ? `<i title="${escapeHtml(theme.name)}">${miniature(e,kind)}</i>` : '';
    }).join('');
    return `<div class="entry">
      <a class="song" data-entry="${escapeHtml(e.key)}" data-index="${i}"
          data-hits="${Number(e.hits) || 0}" href="${urlOf(e)}">
        <span class="ordinal" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>
        <span class="title"><b dir="auto">${nameOf(e)}</b><small>${activity(e)}</small></span>
        <span class="colors">${colors}</span>
        <span class="go">${icon('enter')}</span>
      </a>
      <template>${sample(e)}</template>
    </div>`;
  }).join('')}</div>`;
};

export const renderSearchPage = (query: string, entries: readonly GalleryEntry[]) => publicPage(
  '云缓存 - Folia',
  `<main id="library" class="viewport">
    <div class="shell">
      <header class="hero">
        <h1>云缓存</h1>
        <form role="search" id="search-form" method="get" action="/stage" data-limit="${DEFAULT_LIMIT}">
          ${icon('search')}
          <input type="text" id="q" aria-label="搜索歌曲" name="q" autocomplete="off" enterkeyhint="search"
            maxlength="${MAX_QUERY_CHARS}" placeholder="按歌名搜索" value="${escapeHtml(query)}">
          <button type="button" aria-label="清空搜索" class="clear round js-only">${icon('close')}</button>
          <button type="submit" class="submit round" aria-label="搜索">${icon('forward')}</button>
        </form>
      </header>
      <div class="spread">
        <section class="inspection" aria-label="当前歌曲"${entries.length ? '' : ' hidden'}>${entries.length ? sample(entries[0]) : ''}</section>
        <section class="catalog" aria-labelledby="list-title">
          <div class="toolbar">
            <h2 id="list-title" aria-live="polite"><span>${query ? '搜索结果' : '最近更新'}</span><sup>${entries.length}</sup></h2>
            <label class="order js-only">${icon('sort')}<span>最新优先</span>
              <select aria-label="排序方式">
                <option value="new">最新优先</option>
                <option value="hits">命中次数</option>
                <option value="az">按歌名</option>
              </select>
            </label>
          </div>
          <div id="results">${!query && !entries.length ? '<div class="no-result"><h2>暂无缓存</h2></div>' : renderEntryTiles(entries)}</div>
        </section>
      </div>
    </div>
  </main>
  <main id="reader" class="viewport" hidden></main>`,
);

export const renderDetailPage = (entry: GalleryEntry) => publicPage(
  (entry.songTitle || '未记歌名') + ' - Folia 云缓存',
  `<main class="viewport" id="reader">
    <article class="shell detail" data-key="${escapeHtml(entry.key)}">
      <div class="detail-nav">
        <a class="return" href="/stage">${icon('back')}返回检索</a>
        <button type="button" class="share js-only" data-copylink>${icon('link')}复制链接</button>
      </div>
      <div class="spread">
        <div class="inspection">${wordScene(entry,true)}
          <div class="detail-meta">${activity(entry,true)}</div>
        </div>
        <div class="notes">${detailNotes(entry)}</div>
      </div>
    </article>
  </main>`,
);

export const renderMissingPage = (message: string) => publicPage('未找到缓存 - Folia',
  `<main class="viewport"><div class="no-result"><h1>未找到缓存</h1><p>${escapeHtml(message)}</p><a href="/stage">返回检索</a></div></main>`,
);

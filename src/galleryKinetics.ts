import { escapeHtml, type GalleryEntry, type ThemeSummary } from './stageGalleryView.js';

type Kind = 'dark' | 'light';

// Keep the published spelling and colour. Size long words to fit two lines
// inside the area between the scene header and the colour selector.
function words(theme: ThemeSummary | null) {
  return (theme?.wordColors ?? []).map(({word, color}) => {
    const ems = Array.from(word).reduce((width, character) =>
      width + (/[ilI!., ']/.test(character) ? .34 : /[a-z0-9]/.test(character) ? .62 : 1), 0);
    const width = ems > 9 ? Math.ceil(ems / 2) : Math.max(ems, 1);
    const size = Math.min(ems > 9 ? 8.35 : 16.5, 79 / width);
    return [word, /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color) ? color : '', +size.toFixed(2)] as const;
  });
}

export function stageType(entry: GalleryEntry, kind: Kind = 'dark', index = 0): string {
  const { dark, light } = entry.stage;
  if (!entry.stage[kind]) kind = dark ? 'dark' : 'light';
  const sets = { dark: words(dark), light: words(light) };
  if (!sets[kind][index]) index = 0;
  const item = sets[kind][index];
  const [word,color,size] = item ?? ['没有高亮词', '', 4.25];
  return `<folia-kinetics data-sets="${escapeHtml(JSON.stringify(sets))}" data-kind="${kind}" data-index="${index}">
    <span class="kt-pane" style="--font-size:${size}cqi;--word-ink:${color || 'currentColor'}">
      <b dir="auto">${escapeHtml(word)}</b>
      <span class="kt-hex">${escapeHtml(color)}</span>
    </span>
  </folia-kinetics>`;
}

export const typeStyles = String.raw`
folia-kinetics {
  position:absolute; inset:22% 0 25%; display:block; z-index:1;
  pointer-events:none; color:var(--stage-ink,currentColor); isolation:isolate;
  container-type:inline-size; overflow:clip;
}
folia-kinetics .kt-pane {
  position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
  flex-direction:column; gap:clamp(5px,1.65cqi,15px); text-align:center;
}
folia-kinetics .kt-pane b {
  font-family:var(--sans,system-ui,sans-serif); font-size:var(--font-size);
  line-height:1.17; font-weight:650; letter-spacing:-.038em;
  color:var(--word-ink); max-width:90%; white-space:pre-wrap;
  overflow-wrap:anywhere; text-wrap:balance;
}
folia-kinetics .kt-hex {
  display:flex; align-items:center; gap:.72em; white-space:nowrap;
  font:500 clamp(10px,2.05cqi,16px)/1.3 ui-monospace,"SFMono-Regular",Menlo,monospace;
  letter-spacing:.042em;
}
folia-kinetics .kt-hex::before {
  content:""; width:.85em; height:.85em; border-radius:21%; background:var(--word-ink);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 14%,transparent);
}
folia-kinetics .kt-hex:empty {display:none}
`;

export const typeClient = String.raw`
(() => {
  if (customElements.get('folia-kinetics')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  class Kinetics extends HTMLElement {
    connectedCallback() {
      if (!this.sets) {
        this.sets = JSON.parse(this.dataset.sets);
        this.current = this.dataset.kind + '/' + this.dataset.index;
        this.pane = this.lastElementChild;
        // A scene copied during a reveal has no live animation to complete.
        if (this.children.length > 1) {
          this.replaceChildren(this.pane);
          const item = this.sets[this.dataset.kind][this.dataset.index];
          if (item) this.print(this.pane, item);
        }
      }
      this.hold(Boolean(this.held));
    }

    disconnectedCallback() {
      this.motion?.forEach(anim => anim.pause());
    }

    hold(value) {
      this.held = Boolean(value);
      if (this.held || !this.isConnected) {
        this.motion?.forEach(anim => anim.pause());
      } else {
        this.motion?.forEach(anim => anim.play());
        this.present();
      }
    }

    selectWord(index, kind = this.dataset.kind) {
      if (!this.sets || (kind !== 'dark' && kind !== 'light')) return;
      const list = this.sets[kind];
      const n = Number.isInteger(index) ? Math.max(0, Math.min(index, list.length - 1)) : 0;
      this.dataset.kind = kind;
      this.dataset.index = String(n);
      this.present();
    }

    print(pane, [word,color,size]) {
      pane.style.setProperty('--font-size',size + 'cqi');
      pane.style.setProperty('--word-ink',color || 'currentColor');
      pane.firstElementChild.textContent = word;
      pane.lastElementChild.textContent = color;
    }

    // One seam at a time. Repeated pointer or keyboard selections share the
    // same destination, so no stale word starts after the most recent input.
    present() {
      if (!this.sets || this.held || this.motion || !this.isConnected) return;
      const {kind,index} = this.dataset;
      const target = kind + '/' + index;
      if (this.current === target) return;
      const before = this.pane;
      const after = before.cloneNode(true);
      this.print(after, this.sets[kind][index] || ['没有高亮词','',4.25]);
      const finish = () => {
        this.replaceChildren(after);
        this.current = target;
        this.pane = after;
        this.motion = null;
        this.present();
      };
      if (reduced.matches || !this.getClientRects().length) return finish();

      const direction = Number(index) < Number(this.current.split('/')[1]) ? -1 : 1;
      const full = 'inset(0% 0% 0% 0%)';
      const up = 'inset(0% 0% 100% 0%)';
      const down = 'inset(100% 0% 0% 0%)';
      const timing = {duration:315, easing:'cubic-bezier(.2,.76,.17,1)'};
      before.setAttribute('aria-hidden','true');
      this.append(after);
      // Move only the type. The two masks share one coordinate system.
      this.motion = [
        before.animate({clipPath:[full, direction>0 ? up : down]},timing),
        after.animate({clipPath:[direction>0 ? down : up,full]},timing),
        before.firstElementChild.animate({transform:['translateY(0)','translateY('+(-14*direction)+'%)']},timing),
        after.firstElementChild.animate({transform:['translateY('+(14*direction)+'%)','translateY(0)']},timing),
      ];
      Promise.allSettled(this.motion.map(anim=>anim.finished)).then(finish);
    }
  }
  customElements.define('folia-kinetics', Kinetics);

})();
`;

// Browser code shipped inline by both public routes. No additional runtime.
export const galleryClient = String.raw`
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const reader = $('#reader');
  const clamp = x => Math.min(1, Math.max(0, x));
  const mix = (a,b,p) => a + (b-a)*p;
  const px = n => n + 'px';
  const translate = (x,y) => 'translate3d(' + px(x) + ',' + px(y) + ',0)';
  const ease = 'cubic-bezier(.18,.78,.18,1)';
  const regular = e => !e.defaultPrevented && !e.button && !(e.ctrlKey || e.shiftKey || e.metaKey || e.altKey);
  let library = $('#library');
  let source = null;
  let noticeTimer;
  function announce(message) {
    const box = $('.notice');
    clearTimeout(noticeTimer);
    box.textContent = message;
    box.classList.add('visible');
    noticeTimer = setTimeout(() => box.classList.remove('visible'), 1700);
  }

  // Same critically damped response as the download site's FoliaMotion.
  // Reversals never capture a composited frame or start a second trajectory.
  function track(start, paint, finish, duration) {
    let value = start, goal = start, v = 0, frame = 0, last = 0;
    const rate = 8 / duration;
    function settle() {
      cancelAnimationFrame(frame);
      frame = v = 0;
      paint(value = goal);
      finish?.(value);
    }
    function step(time) {
      const dt = Math.max(0, Math.min(48, time - last));
      last = time;
      const error = value - goal, a = v + rate * error, falloff = Math.exp(-rate*dt);
      value = goal + (error + a*dt)*falloff;
      v = (v-rate*a*dt)*falloff;
      if (reduced.matches || Math.abs(goal-value)<.0008 && Math.abs(v)<.00002) return settle();
      paint(clamp(value));
      frame = requestAnimationFrame(step);
    }
    return {
      get goal() { return goal; },
      get value() { return value; },
      settle,
      to(n) {
        if (goal===n && frame) return;
        goal=n;
        if (reduced.matches || goal===value) return settle();
        const speed = (goal-value)*rate, max = Math.abs(speed);
        v = frame ? Math.min(max,Math.max(-max,v*0.18)) : speed*.36;
        if (!frame) {last=performance.now();frame=requestAnimationFrame(step)}
      },
    };
  }

  // A theme reversal drives the same circular cut in reverse. Never take
  // another snapshot of an unfinished transition, including during navigation.
  let wantedTheme = root.dataset.theme, iris=null;
  function setTheme(theme) {
    root.dataset.theme=theme;
    try {localStorage.setItem('folia-gallery-theme',theme)} catch {}
  }
  function applyTheme() {
    if (iris) {
      const reverse=wantedTheme===iris.original;
      if (reverse && !(iris.anim?.currentTime>0)) {
        iris.view.skipTransition();
        setTheme(wantedTheme);
      } else if (iris.anim) iris.anim.updatePlaybackRate(reverse?-1:1);
      return;
    }
    if (root.dataset.theme===wantedTheme || travelling || swapping) return;
    if (!document.startViewTransition || reduced.matches) return setTheme(wantedTheme);
    const r=$('.theme').getBoundingClientRect();
    const x=r.left+r.width/2, y=r.top+r.height/2;
    const circle = radius => 'circle('+px(radius)+' at '+px(x)+' '+px(y)+')';
    const state={original:root.dataset.theme};
    iris=state;
    state.view=document.startViewTransition(()=>{if(iris===state) setTheme(wantedTheme)});
    function complete() {
      if (iris!==state) return;
      iris=null;
      if (root.dataset.theme!==wantedTheme) setTheme(wantedTheme);
    }
    state.view.ready.then(()=>{
      if (iris!==state) return;
      state.anim=root.animate({clipPath:[circle(0),circle(Math.hypot(innerWidth,innerHeight)+2)]},
        {duration:570,easing:'cubic-bezier(.21,.66,.12,1)',pseudoElement:'::view-transition-new(root)',fill:'both'});
      state.anim.onfinish=()=>{complete();state.view.skipTransition()};
    }).catch(()=>state.view.skipTransition());
    state.view.finished.then(complete,complete);
  }
  $('.theme').onclick=()=>{wantedTheme=wantedTheme==='light'?'dark':'light';applyTheme()};
  if (root.classList.contains('embedded')) {
    matchMedia('(prefers-color-scheme: light)').addEventListener('change',e=>{
      wantedTheme=root.dataset.theme=e.matches?'light':'dark';
    });
  }

  document.addEventListener('click',async e=>{
    const copy=e.target.closest('[data-copy],[data-copylink]');
    if (copy) {
      try {
        await navigator.clipboard.writeText(copy.dataset.copy||location.href);
        announce(copy.dataset.copy?'已复制 '+copy.dataset.copy.toUpperCase():'已复制详情链接');
      } catch { announce('浏览器未允许复制'); }
    }
  });
  let swapping=null, queuedResults=null;
  let form,input,results,inspection,rows=[],query='';
  let searchEpoch=0, timer, searching, composing=false;
  let request, ticket=0, pendingLink;
  let travelling=null, returnRequested=false;
  const indexUrl = q => '/stage' + (q ? '?q='+encodeURIComponent(q) : '');

  function showWord(scene,index=0,kind=scene.dataset.active) {
    const type=$('folia-kinetics',scene);
    if (!type) return;
    const sides=all('[data-side]',scene);
    const next=sides.find(side=>side.dataset.side===kind) || sides[0];
    if (!next) return;
    for (const side of sides) side.inert=side!==next;
    const active=next.dataset.side;
    scene.dataset.active=active;
    scene.style.setProperty('--stage-ink',next.style.getPropertyValue('--stage-ink'));
    const tones=all('[data-swatch-index]',next);
    const position=tones.length?(index+tones.length)%tones.length:0;
    scene.toggleAttribute('data-short',tones.length<2);
    tones.forEach((swatch,i)=>{
      swatch.classList.toggle('is-current',i===position);
      swatch.setAttribute('aria-pressed',String(i===position));
      swatch.tabIndex=i===position?0:-1;
    });
    const counter=$('.word-index b',next);
    if (counter) counter.textContent=String(position+1).padStart(2,'0');
    type.selectWord(position,active);
    scene.setAttribute('data-live','');
  }
  // During a shared transition the live scene is mounted outside the article.
  const detailScene=detail=>$('.scene',detail) || $('.scene-flight .scene');
  document.addEventListener('folia:word',event=>{
    const scene=detailScene(event.target.closest('.detail'));
    if (scene && event.detail.index>=0) showWord(scene,event.detail.index);
  });
  document.addEventListener('folia:palette',event=>{
    const scene=detailScene(event.target);
    if (!scene) return;
    const type=$('folia-kinetics',scene);
    showWord(scene,Number(type?.dataset.index||0),event.detail.kind);
  });
  function step(scene,amount) {
    const type=$('folia-kinetics',scene);
    if (type) showWord(scene,Number(type.dataset.index)+amount);
  }
  document.addEventListener('click',event=>{
    const btn=event.target.closest('[data-step],[data-swatch-index]');
    if (!btn) return;
    const scene=btn.closest('.scene');
    if(btn.dataset.step) step(scene,Number(btn.dataset.step));
    else showWord(scene,Number(btn.dataset.swatchIndex));
  });
  document.addEventListener('keydown',event=>{
    const btn=event.target.closest('[data-swatch-index]');
    if (!btn || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    step(btn.closest('.scene'),event.key==='ArrowLeft'?-1:1);
    $('.is-current',btn.parentElement).focus({preventScroll:true});
  });
  document.addEventListener('pointermove',event=>{
    const btn=event.target.closest('[data-swatch-index]');
    if(!btn || btn.matches('.is-current') || event.pointerType==='touch' || travelling) return;
    showWord(btn.closest('.scene'),Number(btn.dataset.swatchIndex));
  });

  // One preview in flight. While moving down the results only the last
  // selected key is retained. All compared data comes from the same response.
  let currentRow=null, reveal=null, waiting=null, hoverTimer;
  function mark(row) {
    currentRow?.removeAttribute('aria-current');
    currentRow=row;
    if (!row) return;
    row.setAttribute('aria-current','true');
    let rule=$('.indicator',results);
    const move=Boolean(rule);
    if (!rule) {
      rule=document.createElement('i');
      rule.className='indicator';
      rule.setAttribute('aria-hidden','true');
    }
    rule.style.transform=translate(0,row.parentElement.offsetTop+row.offsetHeight/2-12);
    if (!move) $('.song-list',results).append(rule);
  }
  function highlight(row, instant=false) {
    clearTimeout(hoverTimer);
    if (!row || !row.isConnected) return;
    if (reveal) {
      waiting=instant?null:row;
      if (!instant) return;
      reveal.settle();
    }
    const before=inspection.firstElementChild;
    const direction=(!currentRow || currentRow.parentElement.offsetTop<=row.parentElement.offsetTop)?1:-1;
    mark(row);
    if (before?.dataset.sample===row.dataset.entry && !instant) return;
    const fragment=$('template',row.parentElement).content.cloneNode(true);
    const next=fragment.firstElementChild;
    inspection.prepend(fragment);
    inspection.hidden=false;
    showWord($('.scene',next));
    if (!before || reduced.matches || instant) {before?.remove();return}
    const a=before.offsetHeight, b=next.offsetHeight;
    before.inert=true;
    before.classList.add('departing');
    const paint=p=>{
      const cut=direction===1?100*(1-p):100*p;
      next.style.clipPath=direction===1?'inset(0 0 '+cut+'% 0)':'inset('+(100-cut)+'% 0 0 0)';
      before.style.clipPath=direction===1?'inset('+(100-cut)+'% 0 0 0)':'inset(0 0 '+cut+'% 0)';
      inspection.style.height=px(mix(a,b,p));
    };
    const rest=()=>{
      before.remove();
      next.style.clipPath='';
      inspection.style.height='';
      reveal=null;
      const queued=waiting;
      waiting=null;
      if(queued && queued!==currentRow) highlight(queued);
    };
    paint(0);
    reveal=track(0,paint,rest,315);
    reveal.to(1);
  }
  const byName=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'});
  function orderSongs(list) {
    const order=$('.order select',library).value;
    rows.sort((a,b)=>{
      let diff=0;
      if (order==='hits') diff=Number(b.dataset.hits)-Number(a.dataset.hits);
      if (order==='az') diff=byName.compare($('.title b',a).textContent,$('.title b',b).textContent);
      return diff || Number(a.dataset.index)-Number(b.dataset.index);
    });
    rows.forEach((row,i)=>{
      $('.ordinal',row).textContent=String(i+1).padStart(2,'0');
      list.append(row.parentElement);
    });
  }
  function finishQueue() {
    if(!queuedResults || travelling || !reader.hidden) return;
    const pending=queuedResults;
    queuedResults=null;
    if(!pending.html || pending.turn===searchEpoch) refresh(pending);
  }
  function refresh(batch) {
    stopVisit();
    clearTimeout(hoverTimer);
    if (swapping || travelling) {
      queuedResults=batch || queuedResults || {};
      return;
    }
    const before=results.firstElementChild;
    const oldHeight=results.offsetHeight;
    // Move the old rendered rows, never clone the hidden preview templates.
    const departing=document.createElement('div');
    if (!reduced.matches && before) {
      departing.className='previous';
      departing.inert=true;
      const cutoff=innerHeight+100;
      for (const child of before.children) {
        if(child.getBoundingClientRect().top>cutoff) break;
        if(child.classList.contains('entry')) {
          const row=document.createElement('div');
          row.className='entry';
          row.append(child.firstElementChild.cloneNode(true));
          departing.append(row);
        }
      }
    }
    if (batch?.html) {
      query=batch.q;
      history.replaceState({gallery:true},'',indexUrl(query));
      results.innerHTML=batch.html;
      rows=all('.song',results);
    }
    if (!query && !rows.length) {
      const empty=$('.no-result',results);
      if(empty) {
        $('h2',empty).textContent='暂无缓存';
        $('p',empty)?.remove();
      }
    }
    const list=$('.song-list',results);
    if (list) orderSongs(list);
    $('#list-title span').textContent=query?'搜索结果':'最近更新';
    $('#list-title sup').textContent=String(rows.length);
    if(rows.length) highlight(rows[0]);
    else {
      waiting=null;reveal?.settle();
      inspection.hidden=true;
      inspection.replaceChildren();
      mark(null);
    }
    if (reduced.matches || !departing.childElementCount || !list) return;
    const extent=Math.max(1,Math.min(innerHeight-results.getBoundingClientRect().top,Math.max(results.offsetHeight,oldHeight)));
    results.append(departing);
    const paint=p=>{
      const seam=px(Math.ceil(extent*clamp(p*1.08)));
      list.style.clipPath='inset(0 -24px max(0px, 100% - '+seam+') -24px)';
      departing.style.clipPath='inset('+seam+' 0 0 0)';
    };
    swapping=track(0,paint,()=>{
      departing.remove();
      list.style.clipPath='';
      swapping=null;
      finishQueue();
      if (!iris) applyTheme();
    },400);
    paint(0);
    swapping.to(1);
  }
  function cancelSearch() {
    ++searchEpoch;
    clearTimeout(timer);
    searching?.abort();
    form?.removeAttribute('aria-busy');
  }
  function schedule(immediate=false) {
    cancelSearch();
    stopVisit();
    const q=input.value.trim(), turn=searchEpoch;
    if (q===query || composing) return;
    const run=async()=>{
      const controller=new AbortController();
      searching=controller;
      form.setAttribute('aria-busy','true');
      try {
        const response=await fetch('/api/stage-gallery/search?q='+encodeURIComponent(q)+'&limit='+form.dataset.limit,{signal:controller.signal});
        if (!response.ok) throw new Error();
        const {ok,html}=await response.json();
        if (!ok || !html) throw new Error();
        if (turn!==searchEpoch) return;
        pages.clear();
        refresh({html,q,turn});
      } catch {
        if (turn===searchEpoch) announce('搜索暂时不可用，请重试');
      } finally {
        if(turn===searchEpoch) form.removeAttribute('aria-busy');
      }
    };
    if (immediate || !q) run();
    else timer=setTimeout(run,230);
  }

  function bindLibrary() {
    form=$('#search-form',library); input=$('#q',form);
    results=$('#results',library); inspection=$('.inspection',library);
    rows=all('.song',results);
    query=input.value.trim();
    const order=$('.order select',library);
    order.onchange=()=>{
      $('.order span',library).textContent=order.selectedOptions[0].textContent;
      refresh();
    };
    if(rows.length) {
      mark(rows[0]);
      showWord($('.scene',inspection));
    }
    input.oncompositionstart=()=>{composing=true;cancelSearch()};
    input.oncompositionend=()=>{composing=false;schedule()};
    input.oninput=()=>schedule();
    form.onsubmit=e=>{e.preventDefault();schedule(true)};
    $('.clear',form).onclick=()=>{input.value='';input.focus({preventScroll:true});schedule(true)};
    let pointerRow=null;
    results.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch' || travelling || swapping || pendingLink) return;
      const row=e.target.closest('.song');
      if (row===pointerRow) return;
      pointerRow=row;
      clearTimeout(hoverTimer);
      if(row) hoverTimer=setTimeout(()=>highlight(row),72);
    });
    results.addEventListener('pointerleave',()=>{pointerRow=null;clearTimeout(hoverTimer)});
    results.addEventListener('focusin',e=>{
      const row=e.target.closest('.song');
      if (row && row!==currentRow && !travelling) highlight(row);
    });
  }

  function setupDetail() {
    document.dispatchEvent(new Event('folia:detail'));
    const detail=$('.detail',reader);
    if(!detail) return;
    const scene=$('.scene',detail);
    const previous=$('folia-kinetics',inspection||document.createDocumentFragment());
    const same=previous && previous.closest('[data-sample]')?.dataset.sample===detail.dataset.key;
    showWord(scene,same ? Number(previous.dataset.index):0,detail.dataset.palette);
  }

  const homeTitle='云缓存 - Folia';
  let sheetTitle=document.title;
  function travel(open) {
    const goal=open?1:0;
    document.title=open?sheetTitle:homeTitle;
    if(travelling) {
      library.inert=open;
      if(open) returnRequested=false;
      travelling.to(goal);
      return;
    }
    if(!library || !reader || !reader.firstElementChild || !open && reader.hidden) return;
    clearTimeout(hoverTimer);
    waiting=null;
    reveal?.settle();
    reader.hidden=false;
    if(open) reader.scrollTop=0;
    library.classList.add('moving');
    reader.classList.add('moving');
    const notes=$('.notes',reader), nav=$('.detail-nav',reader);
    const displayed=$('.sample',inspection), sample=$('.scene',inspection);
    const target=$('.scene',reader);
    const a=sample?.getBoundingClientRect(), b=target.getBoundingClientRect();
    const matches=displayed && displayed.dataset.sample===$('.detail',reader).dataset.key;
    const shared=matches && a?.width && b.width && a.top>=0 && b.top>=0
      && a.bottom<innerHeight+1 && b.bottom<innerHeight+1 && !reduced.matches;
    // The specimen moves as a single, live DOM node. The other column travels
    // independently. A rapid back/forward operation runs the same track.
    const holder=target.parentElement;
    if (shared) {
      const arena=document.createElement('div');
      arena.className='scene-flight';
      document.body.append(arena);
      holder.style.paddingTop=px(b.height);
      target.style.width=px(b.width);
      target.style.height=px(b.height);
      target.style.transformOrigin='0 0';
      arena.append(target);
      sample.style.visibility='hidden';
    }
    function paint(p) {
      if(shared) {
        target.style.transform=translate(mix(a.x,b.x,p),mix(a.y,b.y,p))+' scale('+mix(a.width/b.width,1,p)+')';
      }
      const cut=100*(1-p);
      reader.style.clipPath='inset(0 0 0 '+cut+'%)';
      library.style.transform=translate(-42*p,0);
      notes.style.transform=translate(58*(1-p),0);
      nav.style.transform=translate(0,-18*(1-p));
    }
    function rest(n) {
      if(shared) {
        const arena=target.parentElement;
        holder.style.paddingTop='';
        target.style.width=target.style.height=target.style.transformOrigin=target.style.transform='';
        if(n) {
          holder.prepend(target);
          sample.style.visibility='';
        } else {
          sample.style.visibility='';
          // Keep the exact theme and selected word on return, even after a
          // palette change. The next visit fetches its own detail document.
          sample.replaceWith(target);
          holder.prepend(sample);
        }
        arena.remove();
      }
      reader.hidden=!n;
      library.inert=Boolean(n);
      reader.inert=!n;
      library.classList.remove('moving');
      reader.classList.remove('moving');
      library.style.transform=reader.style.clipPath='';
      notes.style.transform=nav.style.transform='';
      travelling=null;
      returnRequested=false;
      if(n) $('h1',reader)?.focus({preventScroll:true});
      else {
        if(source?.isConnected) source.focus({preventScroll:true});
        source=null;
        finishQueue();
        if (input.value.trim()!==query) schedule();
      }
      const proceed=nextVisit;
      nextVisit=null;
      proceed?.();
      if (!iris) applyTheme();
    }
    reader.inert=false;
    library.inert=open;
    travelling=track(1-goal,paint,rest,530);
    paint(1-goal);
    travelling.to(goal);
  }


  function stopVisit() {
    ++ticket;
    request?.abort();
    pendingLink?.removeAttribute('aria-busy');
    pendingLink=null;
    nextVisit=null;
  }
  let nextVisit=null;
  const pages = new Map();
  async function getPage(href, signal) {
    let page=pages.get(href);
    if (page) return page;
    const response=await fetch(href,{signal,headers:{Accept:'text/html'}});
    if(!response.ok && response.status!==404) throw new Error();
    page=new DOMParser().parseFromString(await response.text(),'text/html');
    if (!signal.aborted) {
      if (pages.size>=8) pages.delete(pages.keys().next().value);
      pages.set(href,page);
    }
    return page;
  }
  async function visit(link, push) {
    if (travelling) {
      if (source===link && travelling.goal===0) {
        if (push) history.pushState({entry:link.dataset.entry},'',link.href);
        return travel(true);
      }
      nextVisit=()=>visit(link,push);
      return;
    }
    clearTimeout(hoverTimer);
    stopVisit();
    cancelSearch();
    const deferred=queuedResults;
    queuedResults=null;
    swapping?.settle();
    queuedResults=deferred;
    const mine=ticket;
    request=new AbortController();
    pendingLink=link;
    link.setAttribute('aria-busy','true');
    try {
      const page=await getPage(link.href,request.signal);
      if (ticket!==mine || !link.isConnected) return;
      const article=$('#reader .detail',page);
      if (!article) {location.assign(link.href);return}
      const row=rows.find(item=>item.dataset.entry===link.dataset.entry);
      if (row && row!==currentRow) highlight(row,true);
      source=link.isConnected ? link : row;
      sheetTitle=page.title;
      reader.replaceChildren(document.importNode(article,true));
      const selected=$('.sample:not(.departing)',inspection);
      if (selected?.dataset.sample===link.dataset.entry && $('.scene',selected).dataset.active) {
        $('.detail',reader).dataset.palette=$('.scene',selected).dataset.active;
      }
      setupDetail();
      $('.return',reader).href=indexUrl(query);
      if (push) history.pushState({entry:link.dataset.entry},'',link.href);
      travel(true);
    } catch {
      if (ticket===mine) {
        if (!push) location.reload();
        else announce('详情加载失败，请重试');
      }
    } finally {
      if(ticket===mine){link.removeAttribute('aria-busy');pendingLink=null}
    }
  }

  // Directly opened links have no underlying list. Obtain the same SSR page
  // once, then use the usual return path even when no matching row remains.
  async function loadIndex() {
    stopVisit();
    request=new AbortController();
    const mine=ticket;
    try {
      const home=await getPage('/stage',request.signal);
      if (mine!==ticket) return;
      const index=$('#library',home);
      if(!index) throw new Error();
      library=document.importNode(index,true);
      reader.before(library);
      bindLibrary();
      const key=$('.detail',reader)?.dataset.key;
      source=rows.find(row=>row.dataset.entry===key);
      if (source && source.getBoundingClientRect().top>innerHeight-30) source=null;
      history.replaceState({gallery:true},'','/stage');
      travel(false);
    } catch {
      if(mine===ticket) location.assign('/stage');
    }
  }
  function back() {
    if (returnRequested) return;
    if (pendingLink) {stopVisit();return}
    if (!reader || reader.hidden) return;
    returnRequested=true;
    if (!library) {loadIndex();return}
    if (history.state?.entry) history.back();
    else travel(false);
  }

  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if (!a || !regular(e)) return;
    if ((a.matches('.return,.brand') && reader && !reader.hidden)) {
      e.preventDefault(); back();
    } else if (a.matches('[data-reset],.brand') && library) {
      e.preventDefault();
      input.value='';
      library.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
      schedule(true);
    } else if (a.matches('a[data-entry]') && library) {
      e.preventDefault();
      visit(a,true);
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.isComposing || composing) return;
    if(e.key==='Escape') {
      if(pendingLink || reader && !reader.hidden) {e.preventDefault();back()}
      else if(input && document.activeElement===input) {
        if(input.value) {input.value='';schedule(true)} else input.blur();
      }
    }
    if(input && reader.hidden && (e.key==='/' || (e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='k') && document.activeElement!==input){
      e.preventDefault();input.focus();input.select();
    }
  });
  window.addEventListener('popstate',e=>{
    if(!library) return location.reload();
    stopVisit();
    if (e.state?.entry) {
      const link=rows.find(a=>a.dataset.entry===e.state.entry);
      if (travelling && source?.dataset.entry===e.state.entry) return travel(true);
      if(!link) return location.reload();
      visit(link,false);
    } else travel(false);
  });

  window.addEventListener('resize',()=>{
    travelling?.settle();swapping?.settle();
    if(currentRow) mark(currentRow);
  });
  if (library) {
    bindLibrary();
    history.replaceState({gallery:true},'',location.href);
  }
  if(reader && !reader.hidden) setupDetail();
})();
`;

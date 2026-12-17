/* Studio bibita — pro motion layer (vanilla JS, no libraries) */
(function(){
'use strict';
var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var finePointer = window.matchMedia('(pointer: fine)').matches;
var $ = function(s,c){return (c||document).querySelector(s);};
var $$ = function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));};

/* ---------- preloader ---------- */
var pre = $('.preloader');
function finishIntro(){
  document.body.classList.add('loaded');
  if(pre){
    pre.classList.add('done');
    setTimeout(function(){ if(pre.parentNode) pre.parentNode.removeChild(pre); }, 1150);
  }
}
if(reduced || document.documentElement.classList.contains('intro-seen')){
  if(pre && pre.parentNode) pre.parentNode.removeChild(pre);
  document.body.classList.add('loaded');
} else if(pre){
  try{ sessionStorage.setItem('sb-intro','1'); }catch(e){}
  var introDone=false;
  var go=function(){ if(!introDone){ introDone=true; finishIntro(); } };
  setTimeout(go, 1150);
  pre.addEventListener('click', go);
  window.addEventListener('keydown', go, {once:true});
} else {
  document.body.classList.add('loaded');
}

/* ---------- char split (hero / page hero) ---------- */
function splitChars(el, base){
  if(!el || el.dataset.split) return;
  el.dataset.split='1';
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g,' ').trim());
  var idx=0;
  function walk(node){
    Array.prototype.slice.call(node.childNodes).forEach(function(child){
      if(child.nodeType===3){
        var frag=document.createDocumentFragment();
        child.textContent.split('').forEach(function(c){
          if(c===' '||c==='\n'||c==='\t'){ frag.appendChild(document.createTextNode(' ')); return; }
          var w=document.createElement('span'); w.className='ch-wrap'; w.setAttribute('aria-hidden','true');
          var s=document.createElement('span'); s.className='ch'; s.textContent=c;
          s.style.setProperty('--i', idx++); s.style.setProperty('--base', base);
          w.appendChild(s); frag.appendChild(w);
        });
        node.replaceChild(frag, child);
      } else if(child.nodeType===1 && child.tagName!=='BR'){
        walk(child);
      }
    });
  }
  walk(el);
}
if(!reduced){
  $$('.hero h1 .hero-line').forEach(function(line,i){
    splitChars(line, (0.15 + i*0.28) + 's');
  });
  splitChars($('.page-hero h1'), '0s');
}

/* ---------- scroll engine (single rAF, lerp smoothing) ---------- */
var header=$('header.site');
var hero=$('.hero'), heroVideos=$$('.bg-video'), heroIn=$('.hero-in');
var shade=null;
if(hero && !reduced){ shade=document.createElement('div'); shade.className='hero-shade'; hero.appendChild(shade); }
var progress=null;
if(!reduced){ progress=document.createElement('div'); progress.className='scroll-progress'; document.body.appendChild(progress); }
var parallaxImgs = reduced ? [] : $$('.svc-visual img, .reel-facade img, .biz figure img');
var lastY=window.scrollY, curY=window.scrollY, rafId=null;

function frame(){
  rafId=null;
  var targetY=window.scrollY;
  curY += (targetY-curY)*0.14;
  if(Math.abs(targetY-curY)<0.4) curY=targetY;
  var y=curY, vh=window.innerHeight;

  if(header){
    header.classList.toggle('scrolled', targetY>24);
    if(targetY>340 && targetY>lastY+4) header.classList.add('hide');
    else if(targetY<lastY-4 || targetY<=340) header.classList.remove('hide');
  }
  lastY=targetY;

  if(progress){
    var max=document.documentElement.scrollHeight-vh;
    progress.style.transform='scaleX('+(max>0?Math.min(targetY/max,1):0)+')';
  }
  if(hero && !reduced && y<vh*1.15){
    var p=Math.min(y/vh,1);
    heroVideos.forEach(function(v){v.style.transform='translateY('+(y*0.24)+'px) scale('+(1.04+p*0.03)+')';});
    if(heroIn){
      heroIn.style.transform='translateY('+(-y*0.14)+'px)';
      heroIn.style.opacity=String(1-p*0.85);
    }
    if(shade) shade.style.opacity=String(p*0.72);
  }
  for(var i=0;i<parallaxImgs.length;i++){
    var img=parallaxImgs[i], r=img.parentElement.getBoundingClientRect();
    if(r.bottom<-60||r.top>vh+60) continue;
    var rel=((r.top+r.height/2)-vh/2)/vh; /* -0.5..0.5 */
    img.style.setProperty('--py', (rel*-26).toFixed(1)+'px');
  }
  if(Math.abs(targetY-curY)>=0.4) requestFrame();
}
function requestFrame(){ if(!rafId) rafId=requestAnimationFrame(frame); }
window.addEventListener('scroll', requestFrame, {passive:true});
window.addEventListener('resize', requestFrame, {passive:true});
requestFrame();

/* ---------- count up (easeOutExpo) ---------- */
function countUp(el){
  if(el.dataset.counted) return; el.dataset.counted='1';
  var target=parseFloat(el.getAttribute('data-count'));
  var dec=parseInt(el.getAttribute('data-decimals')||'0',10);
  function fmt(v){ return v.toLocaleString('ja-JP',{minimumFractionDigits:dec,maximumFractionDigits:dec}); }
  if(reduced){ el.textContent=fmt(target); return; }
  var dur=1900,start=null;
  function step(t){
    if(!start)start=t;
    var p=Math.min((t-start)/dur,1);
    var eased = p===1?1:1-Math.pow(2,-10*p);
    el.textContent=fmt(target*eased);
    if(p<1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- scroll reveal (stagger by sibling position) ---------- */
var groups=[
  ['.sec-head',''],['.reel-card','reveal-clip'],['.svc-card','reveal-clip'],
  ['.biz','reveal-left'],['.stats-bar','reveal-zoom'],['.group-head','reveal-left'],
  ['.work',''],['.plan-card',''],['#price table.price',''],['.step',''],
  ['.faq details','reveal-left'],['.contact-box','reveal-zoom'],
  ['.link-card',''],['.point-card',''],['.check-grid li',''],['.steps li','reveal-left'],
  ['.faq-list details','reveal-left'],['.table-wrap','reveal-clip'],['.lead-box','reveal-zoom'],
  ['.cta-box','reveal-zoom'],['.article h2',''],['.related','']
];
var targets=[];
groups.forEach(function(g){
  $$(g[0]).forEach(function(el){
    if(el.classList.contains('reveal')) return;
    el.classList.add('reveal');
    if(g[1]) el.classList.add(g[1]);
    /* 同じ親の中での順番でスタッガー */
    var sibs=el.parentElement?Array.prototype.slice.call(el.parentElement.children).filter(function(n){return n.classList&&n.classList.contains('reveal');}):[];
    var i=Math.max(sibs.indexOf(el),0);
    el.style.setProperty('--d', ((i%6)*0.085)+'s');
    targets.push(el);
  });
});
/* clip-pathで全面を隠した要素はIntersectionObserverの交差面積が0になり発火しないため、
   getBoundingClientRect（clip-pathの影響を受けない）による手動判定を主方式にする */
var pending=targets.slice();
function revealEl(el){
  if(el.classList.contains('in')) return;
  el.classList.add('in');
  $$('[data-count]',el).forEach(countUp);
  var i=pending.indexOf(el); if(i>=0) pending.splice(i,1);
}
function sweepReveal(){
  if(!pending.length) return;
  var vh=window.innerHeight;
  pending.slice().forEach(function(el){
    var r=el.getBoundingClientRect();
    if(r.top<vh*0.94 && r.bottom>0) revealEl(el);
  });
}
if(reduced){
  targets.forEach(revealEl);
  $$('[data-count]').forEach(countUp);
} else {
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(e.isIntersecting){ revealEl(e.target); io.unobserve(e.target); } });
    },{threshold:0,rootMargin:'0px 0px -5% 0px'});
    targets.forEach(function(el){ io.observe(el); });
  }
  /* フェイルセーフ：通常スクロール／アンカー直リンク／IO不発のいずれでも表示する */
  window.addEventListener('scroll',sweepReveal,{passive:true});
  window.addEventListener('resize',sweepReveal,{passive:true});
  window.addEventListener('hashchange',function(){ setTimeout(sweepReveal,60); });
  window.addEventListener('load',sweepReveal);
  sweepReveal();
  requestAnimationFrame(sweepReveal);
  [300,900,1800,2500].forEach(function(ms){ setTimeout(sweepReveal,ms); });
}

/* ---------- FAQ smooth open/close ---------- */
if(!reduced){
  $$('.faq details, .faq-list details').forEach(function(d){
    var summary=$('summary',d); if(!summary) return;
    var body=document.createElement('div'); body.className='faq-body';
    Array.prototype.slice.call(d.childNodes).forEach(function(n){ if(n!==summary) body.appendChild(n); });
    d.appendChild(body);
    summary.addEventListener('click',function(ev){
      ev.preventDefault();
      if(d.open){
        var h=body.scrollHeight;
        body.style.height=h+'px';
        requestAnimationFrame(function(){
          body.style.transition='height .45s cubic-bezier(.65,.05,.36,1),opacity .35s ease';
          body.style.height='0px'; body.style.opacity='0';
        });
        setTimeout(function(){ d.open=false; body.style.cssText=''; },470);
      } else {
        d.open=true;
        var h2=body.scrollHeight;
        body.style.height='0px'; body.style.opacity='0';
        requestAnimationFrame(function(){
          body.style.transition='height .55s cubic-bezier(.22,1,.36,1),opacity .4s ease';
          body.style.height=h2+'px'; body.style.opacity='1';
        });
        setTimeout(function(){ body.style.cssText=''; },580);
      }
    });
  });
}

/* ---------- PC micro-interactions: magnetic / tilt / cursor ---------- */
if(finePointer && !reduced){
  /* magnetic buttons */
  $$('.btn').forEach(function(btn){
    btn.addEventListener('mousemove',function(e){
      var r=btn.getBoundingClientRect();
      var dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2);
      btn.classList.add('magnetic');
      btn.style.transform='translate('+(dx*0.22)+'px,'+(dy*0.32-2)+'px)';
    });
    btn.addEventListener('mouseleave',function(){
      btn.style.transform='';
      setTimeout(function(){ btn.classList.remove('magnetic'); },260);
    });
  });
  /* 3D tilt cards (弱め) */
  $$('.svc-card, .reel-card, .plan-card, .work, .link-card').forEach(function(card){
    card.addEventListener('mousemove',function(e){
      var r=card.getBoundingClientRect();
      var px=(e.clientX-r.left)/r.width-0.5, py=(e.clientY-r.top)/r.height-0.5;
      card.classList.add('tilting');
      card.style.transform='perspective(900px) rotateX('+(-py*5)+'deg) rotateY('+(px*6)+'deg) translateY(-6px)';
    });
    card.addEventListener('mouseleave',function(){
      card.style.transform='';
      setTimeout(function(){ card.classList.remove('tilting'); },220);
    });
  });
  /* cursor glow + ring with lerp */
  var glow=document.createElement('div'); glow.className='cursor-glow';
  var ring=document.createElement('div'); ring.className='cursor-ring';
  document.body.appendChild(glow); document.body.appendChild(ring);
  var mx=innerWidth/2,my=innerHeight/2,gx=mx,gy=my,rx=mx,ry=my,cursorRaf=null;
  function cursorFrame(){
    gx+=(mx-gx)*0.06; gy+=(my-gy)*0.06;
    rx+=(mx-rx)*0.22; ry+=(my-ry)*0.22;
    glow.style.transform='translate('+gx+'px,'+gy+'px)';
    ring.style.transform='translate('+rx+'px,'+ry+'px)';
    if(Math.abs(mx-gx)>0.5||Math.abs(my-gy)>0.5) cursorRaf=requestAnimationFrame(cursorFrame);
    else cursorRaf=null;
  }
  window.addEventListener('mousemove',function(e){
    mx=e.clientX; my=e.clientY;
    if(!cursorRaf) cursorRaf=requestAnimationFrame(cursorFrame);
  },{passive:true});
  document.addEventListener('mouseover',function(e){
    ring.classList.toggle('on', !!e.target.closest('a,button,summary,.svc-card,.reel-card'));
  },{passive:true});
}
})();

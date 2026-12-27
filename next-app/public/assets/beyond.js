'use strict';
(()=>{const root=document.documentElement,theme=document.getElementById('theme-switch');let chosen='dark';try{chosen=localStorage.getItem('bliss-theme')||'dark';}catch{}function setTheme(v){root.dataset.theme=v==='light'?'light':'dark';if(theme){theme.textContent=v==='light'?'Tema scuro':'Tema chiaro';theme.setAttribute('aria-pressed',String(v==='light'));}}setTheme(chosen);if(theme){theme.hidden=false;theme.addEventListener('click',()=>{const v=root.dataset.theme==='light'?'dark':'light';setTheme(v);try{localStorage.setItem('bliss-theme',v);}catch{}});}
const desc=document.getElementById('orbit-description');document.querySelectorAll('.orbit-node').forEach(n=>{const show=()=>{if(desc)desc.textContent=n.dataset.desc;};n.addEventListener('focus',show);n.addEventListener('pointerenter',show);});
const wordmark=document.querySelector('.wordmark'),source=document.querySelector('.brand-copy source');if(source)source.remove();const syncWord=()=>{if(wordmark)wordmark.src=root.dataset.theme==='light'?'/assets/wordmark-dark.svg':'/assets/wordmark-light.svg';};syncWord();new MutationObserver(syncWord).observe(root,{attributes:true,attributeFilter:['data-theme']});
const dialog=document.getElementById('quick-dialog'),open=document.getElementById('quick-open'),close=document.getElementById('quick-close'),query=document.getElementById('quick-query');if(dialog&&open&&close&&query&&typeof dialog.showModal==='function'){const links=[...dialog.querySelectorAll('#quick-results a')],status=document.getElementById('quick-count');const normalize=s=>s.toLocaleLowerCase('it').normalize('NFD').replace(/[\u0300-\u036f]/g,'');const filter=()=>{let n=0;links.forEach(a=>{a.hidden=!normalize(a.textContent+' '+a.dataset.keywords).includes(normalize(query.value.trim()));if(!a.hidden)n++;});status.textContent=n+' risultati';};const show=()=>{if(dialog.open)return;dialog.showModal();query.value='';filter();query.focus();};open.hidden=false;open.addEventListener('click',show);close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>open.focus());query.addEventListener('input',filter);query.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){const a=links.find(a=>!a.hidden);if(a){e.preventDefault();a.focus();}}});document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.body.classList.contains('focus-active')){e.preventDefault();show();}});}
const canvas=document.getElementById('cosmos');if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;const reduced=matchMedia('(prefers-reduced-motion: reduce)'),motion=document.getElementById('motion-toggle');let paused=false,visible=true,w=0,h=0,frame=0,elapsed=0,last=null,pointer=0,target=0;function draw(){
 ctx.clearRect(0,0,w,h);
 if(w<=0||h<=0)return;
 const t=elapsed*.00045,wide=matchMedia('(min-width:761px)').matches;
 const span=w*(wide?.96:.92),left=-span/2,right=span/2,vertical=Math.min(h*.43,wide?190:130);
 ctx.save();ctx.translate(w*.5,h*.47);
 const glow=ctx.createRadialGradient(w*(wide?.27:.08),0,0,w*(wide?.27:.08),0,Math.min(w*.38,h*.65));
 glow.addColorStop(0,'rgba(82,203,181,.18)');glow.addColorStop(1,'rgba(82,203,181,0)');
 ctx.fillStyle=glow;ctx.fillRect(-w/2,-h/2,w,h);
 for(let i=0;i<36;i++){
  const f=i/35;ctx.beginPath();
  for(let k=0;k<=180;k++){
   const u=k/180,xx=left+span*u;
   const wave=(f-.5)*.8*Math.sin(Math.PI*u)+Math.sin(u*Math.PI*2+t+f*1.6)*.33+Math.sin(u*Math.PI*3-t*.7)*.10+pointer*.11*Math.sin(Math.PI*u);
   const envelope=wide?.37+.63*Math.pow(u,.85):.85;
   const yy=wave*vertical*envelope;
   if(k===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
  }
  const rgb=i%4===0?'181,162,255':'112,229,208',alpha=i%4===0?.22+f*.42:.18+f*.5;
  const fade=ctx.createLinearGradient(left,0,right,0);
  const stops=wide?[[0,0],[.12,.025],[.28,.07],[.42,.12],[.52,.23],[.62,.65],[.72,1],[.81,.94],[.9,.45],[.96,.08],[1,0]]:[[0,0],[.08,.06],[.20,.55],[.33,1],[.67,1],[.82,.55],[.94,.08],[1,0]];
  for(const [stop,opacity] of stops)fade.addColorStop(stop,'rgba('+rgb+','+(alpha*opacity)+')');
  ctx.strokeStyle=fade;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=(i%9===0?1.8:.85)*Math.max(.7,Math.min(1.2,h/400));ctx.stroke();
 }
 ctx.restore();
}function resize(){const d=Math.min(devicePixelRatio||1,2),rect=canvas.getBoundingClientRect();w=rect.width;h=rect.height;canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));ctx.setTransform(d,0,0,d,0,0);draw();}function loop(ms){frame=0;if(last!==null)elapsed+=Math.min(ms-last,50);last=ms;pointer+=(target-pointer)*.04;draw();if(!paused&&!reduced.matches&&visible&&!document.hidden)frame=requestAnimationFrame(loop);}function sync(){if(frame)cancelAnimationFrame(frame);frame=0;last=null;if(!paused&&!reduced.matches&&visible&&!document.hidden)frame=requestAnimationFrame(loop);else draw();}if(motion){motion.hidden=reduced.matches;motion.addEventListener('click',()=>{paused=!paused;motion.textContent=paused?'Riprendi animazione':'Ferma animazione';motion.setAttribute('aria-pressed',String(paused));sync();});}const hero=canvas.closest('.cosmos-hero')||canvas;hero.addEventListener('pointermove',e=>{if(!reduced.matches&&!paused)target=(e.clientY-canvas.getBoundingClientRect().top)/Math.max(h,1)-.5;});hero.addEventListener('pointerleave',()=>target=0);new ResizeObserver(resize).observe(canvas);new IntersectionObserver(es=>{visible=es[0].isIntersecting;sync();}).observe(canvas);reduced.addEventListener('change',()=>{if(motion)motion.hidden=reduced.matches;sync();});document.addEventListener('visibilitychange',sync);resize();sync();})();

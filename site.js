const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const manila=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Manila'});

// Hero video: pause button, and no autoplay for people who prefer less motion
(()=>{
  const v=$('.hero video');if(!v)return;
  const b=$('.hero .pause'),path=$('path',b);
  const sync=()=>{path.setAttribute('d',v.paused?'M6 3l15 9-15 9z':'M5 3h5v18H5zM14 3h5v18h-5z');b.setAttribute('aria-label',v.paused?'Play video':'Pause video')};
  v.addEventListener('play',sync);v.addEventListener('pause',sync);
  b.onclick=()=>v.paused?v.play():v.pause();
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){v.autoplay=false;v.pause()}
  // Phones set to save data: keep the still picture, don't download the video
  if(navigator.connection&&navigator.connection.saveData){v.autoplay=false;v.preload='none';v.pause()}
  sync();
})();

// Where the website lives on GitHub (owner/repository), worked out from its address
window.kyRepo=()=>{const h=location.hostname.match(/^([\w-]+)\.github\.io$/i);if(!h)return null;const first=location.pathname.split('/')[1];return h[1]+'/'+(first&&!first.includes('.')?first:h[1]+'.github.io')};
// Reads the numbers out of today.js without running it
window.kyParseToday=t=>{t=t.replace(/\/\/.*$/gm,'');const n=k=>{const m=t.match(new RegExp('\\b'+k+'\\s*:\\s*(\\d+)'));return m?+m[1]:0};const d=t.match(/date\s*:\s*"([^"]*)"/);if(!d)return null;return{sample:/sample\s*:\s*true/.test(t),date:d[1],left:{egg:n('egg'),cassava:n('cassava'),buko:n('buko')}}};

// Fresh today board: numbers come from today.js, always the newest copy (never an old saved one)
(()=>{
  const box=$('.fresh');if(!box)return;
  const show=()=>{
    const d=window.KY_TODAY;
    if(!d||(!d.sample&&String(d.date).trim()!==manila)){$('ul',box).remove();return}
    const names={egg:'Egg Pie',cassava:'Cassava Cake',buko:'Buko Pie'};
    $('.when',box).textContent="What's out of the oven, and how many are left.";
    if(d.sample){const s=document.createElement('span');s.className='tag';s.textContent='Sample numbers';$('div',box).append(s)}
    $('ul',box).innerHTML=Object.keys(names).map(k=>{const n=Math.max(0,parseInt((d.left||{})[k])||0);return `<li class="${n?'':'out'}"><b>${n||'Sold out'}</b>${names[k]}${n?' left':''}</li>`}).join('');
  };
  // On the live site, read the saved numbers straight from GitHub (shows within seconds of pressing Update);
  // if GitHub doesn't answer, use the published copy of today.js instead
  const fallback=()=>{const s=document.createElement('script');s.src='today.js?t='+Date.now();s.onload=s.onerror=show;document.head.append(s)};
  const repo=window.kyRepo();
  if(!repo)return fallback();
  const ctl=new AbortController();setTimeout(()=>ctl.abort(),4000);
  fetch(`https://api.github.com/repos/${repo}/contents/today.js?ref=main&t=${Date.now()}`,{headers:{Accept:'application/vnd.github.raw'},cache:'no-store',signal:ctl.signal})
    .then(r=>r.ok?r.text():Promise.reject())
    .then(t=>{window.KY_TODAY=window.kyParseToday(t);if(!window.KY_TODAY)throw 0;show()})
    .catch(fallback);
})();

// KY logos open the home page. Already there? Just go back to the top.
if($('.hero'))$$('a[href="index.html"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();scrollTo({top:0});history.replaceState(null,'',location.pathname)}));

// Order builder
(()=>{
  const f=$('.builder');if(!f)return;
  const lines=$$('.line',f),say=$('[role=status]',f),peso=n=>'₱'+n.toLocaleString('en-PH');
  // Pies already picked are remembered while the customer looks at other pages
  let saved={};try{saved=JSON.parse(sessionStorage.kyOrder||'{}')}catch{}
  const qty=Object.fromEntries(lines.map(l=>[l.dataset.item,Math.min(50,Math.max(0,parseInt(saved[l.dataset.item])||0))]));
  f.day.min=manila;
  const chosen=()=>lines.filter(l=>qty[l.dataset.item]).map(l=>({name:l.dataset.name,n:qty[l.dataset.item],sum:qty[l.dataset.item]*l.dataset.price}));
  const draw=()=>{
    const c=chosen();
    lines.forEach(l=>{const n=qty[l.dataset.item];$('output',l).textContent=n;$('.less',l).disabled=!n});
    $('.ticket ul').innerHTML=c.length?c.map(i=>`<li><span>${i.n} × ${i.name}</span><span>${peso(i.sum)}</span></li>`).join(''):'<li>No pies yet. Tap + to add one.</li>';
    $('.sum',f).textContent=peso(c.reduce((a,i)=>a+i.sum,0));
    $('.fee',f).textContent=(f.way.value==='Pickup'?'Pick up at Lot 4310, Zone 10, Impantao, Bulua.':'A delivery fee may be added. We will confirm it with you.')+(c.reduce((a,i)=>a+i.n,0)>=10?' Your order gets our bulk discount for 10 or more. We will confirm the price.':'');
  };
  const add=(k,by)=>{qty[k]=Math.min(50,Math.max(0,qty[k]+by));say.textContent='';try{sessionStorage.kyOrder=JSON.stringify(qty)}catch{}draw()};
  lines.forEach(l=>{$('.less',l).onclick=()=>add(l.dataset.item,-1);$('.more',l).onclick=()=>add(l.dataset.item,1)});
  $$('[data-add]').forEach(a=>a.addEventListener('click',()=>add(a.dataset.add,1)));
  f.addEventListener('change',()=>{
    draw();say.textContent='';
    const wd=f.day.value&&new Date(f.day.value+'T00:00').getDay();
    if(f.day.value&&(wd===0||wd===6))say.textContent="We're open Monday to Friday, so please ask us first about weekend orders.";
  });
  const message=()=>{
    const c=chosen();
    if(!c.length){say.textContent='Add at least one pie or cake first.';return}
    if(!f.day.value){say.textContent='Choose the day you need it.';f.day.focus();return}
    if(f.day.value<manila){say.textContent='That day has passed. Please choose another.';f.day.focus();return}
    if(f.day.value===manila&&+new Date().toLocaleString('en-US',{timeZone:'Asia/Manila',hour:'numeric',hourCycle:'h23'})>=12){say.textContent='Same-day orders close at 12 noon. Please choose tomorrow, or message us to ask.';f.day.focus();return}
    const day=new Date(f.day.value+'T00:00').toLocaleDateString('en-PH',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
    return ["Hi Kimmy's Yummerienda! I'd like to order:",...c.map(i=>`${i.n} x ${i.name} - ${peso(i.sum)}`),
      'Total: '+peso(c.reduce((a,i)=>a+i.sum,0))+(f.way.value==='Pickup'?'':' + delivery fee, if any')+(c.reduce((a,i)=>a+i.n,0)>=10?' (before bulk discount)':''),'','Day needed: '+day,'How: '+f.way.value,'Payment: '+f.pay.value,
      f.who.value.trim()&&'Name: '+f.who.value.trim(),f.note.value.trim()&&'Note: '+f.note.value.trim()].filter(x=>x||x==='').join('\n').trim();
  };
  // Copies straight away (not after a wait) so phones still allow Messenger to open
  const copy=s=>{const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;top:0;opacity:0';f.append(a);a.select();const ok=document.execCommand('copy');a.remove();return ok};
  const go=open=>{
    const m=message();if(!m)return;
    const done=open?'Order copied. In Messenger, tap the message box, choose Paste, then Send.':'Order copied.';
    let ok=false;try{ok=copy(m)}catch{}
    if(ok)say.textContent=done;
    else if(navigator.clipboard)navigator.clipboard.writeText(m).then(()=>say.textContent=done,()=>say.textContent='Copying was blocked. Please type your order in the chat instead.');
    else say.textContent='Copying was blocked. Please type your order in the chat instead.';
    if(open)window.open('https://m.me/kimmysyummerienda','_blank','noopener');
  };
  f.addEventListener('submit',e=>{e.preventDefault();go(true)});
  $('.plain',f).onclick=()=>go(false);
  // Phones: the texting app opens with the order already written in
  const sms=$('.sms',f);
  if(matchMedia('(pointer:coarse)').matches)sms.hidden=false;
  sms.onclick=()=>{const m=message();if(m)location.href='sms:+639058341018?&body='+encodeURIComponent(m)};
  draw();
  // "Add" on the home page arrives here as menu.html?add=egg#order
  const k=new URLSearchParams(location.search).get('add');
  if(k){if(Object.hasOwn(qty,k))add(k,1);history.replaceState(null,'',location.pathname+location.hash)}
})();

// Order form pop-up: every "Order now", "Build your order" and "Add" opens it over a blurred page
(()=>{
  const pop=$('.order-pop');if(!pop)return;
  const open=()=>{if(!pop.open)pop.showModal()};
  $$('a[href="#order"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();open()}));
  $('.close-order',pop).onclick=()=>pop.close();
  pop.addEventListener('click',e=>{const r=pop.getBoundingClientRect();if(e.clientX&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))pop.close()});
  if(location.hash==='#order'){open();history.replaceState(null,'',location.pathname)}
})();

// Gallery viewer: click a photo to enlarge, arrow keys or swipe to move, Esc to close
(()=>{
  const items=$$('.gallery button');if(!items.length)return;
  const v=document.querySelector('.viewer'),img=v.querySelector('img'),cap=v.querySelector('p');
  let n=0,x0=null;
  const show=i=>{n=(i+items.length)%items.length;const s=items[n].querySelector('img');img.src=items[n].dataset.full||s.src;img.alt=s.alt;cap.textContent=(n+1)+' of '+items.length};
  items.forEach((b,i)=>b.addEventListener('click',()=>{show(i);v.showModal()}));
  v.querySelector('.prev').onclick=()=>show(n-1);
  v.querySelector('.next').onclick=()=>show(n+1);
  v.querySelector('.x').onclick=()=>v.close();
  v.addEventListener('click',e=>{if(e.target===v)v.close()});
  v.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(n-1);if(e.key==='ArrowRight')show(n+1)});
  v.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});
  v.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)show(n+(d<0?1:-1))});
})();

// Holiday banner: hide it after its last day (Manila time)
(()=>{const b=document.querySelector('.holiday[data-until]');if(!b)return;
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Manila'});
  if(today>=b.dataset.until)b.remove()})();

// Christmas look: parol, Santa hat, lights and falling stars, until Jan 2, 2027 (Manila time)
(()=>{
  const until='2027-01-02',today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Manila'});
  if(today>=until)return;
  document.documentElement.classList.add('xmas');
  const brand=document.querySelector('header .brand');
  if(brand)brand.insertAdjacentHTML('afterbegin','<svg class="santa-hat" viewBox="0 0 40 36" aria-hidden="true"><path d="M5 27 C9 13 17 4 30 6 C35 7 37 13 35 20 C31 14 26 13 22 15 C26 18 29 23 30 27 Z" fill="#C8502B"/><rect x="2" y="25" width="31" height="8" rx="4" fill="#FFF4E0"/><circle cx="35" cy="21" r="4.5" fill="#FFF4E0"/></svg>');
  const p=document.querySelector('.holiday p');
  if(p)p.insertAdjacentHTML('afterbegin','<svg class="parol" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2 L24.5 14 L37 14.5 L27 22.5 L31 35 L20 27.5 L9 35 L13 22.5 L3 14.5 L15.5 14 Z" fill="#FFD58A" stroke="#FFF4E0" stroke-width="1.5"/><circle cx="20" cy="19" r="4" fill="#E9A23B"/></svg>');
  // String of lights hanging along the bottom edge of the Christmas banner (under the menu bar if there's no banner)
  const hang=document.querySelector('.holiday')||document.querySelector('header');
  if(hang){const colors=['#FFD58A','#E9A23B','#FFF4E0','#5A3420'];let h='';
    const nb=Math.max(12,Math.min(44,Math.round(innerWidth/30)));
    for(let i=0;i<nb;i++)h+=`<i style="--b:${colors[i%4]};--d:${(i%5)*.35}s"></i>`;
    hang.insertAdjacentHTML('beforeend',`<div class="lights" aria-hidden="true">${h}</div>`);}
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
    const n=innerWidth<620?10:18,c=['#E9A23B','#C8502B','#FFD58A'];let s='';
    for(let i=0;i<n;i++)s+=`<span style="left:${Math.random()*100}%;--c:${c[i%3]};--s:${10+Math.random()*10}px;--t:${12+Math.random()*10}s;--d:-${Math.random()*20}s;--x:${(Math.random()*80-40)|0}px">${i%2?'✦':'❄'}</span>`;
    document.body.insertAdjacentHTML('beforeend',`<div class="snowfall" aria-hidden="true">${s}</div>`);}
})();

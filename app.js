'use strict';
(()=>{
 const $=s=>document.querySelector(s);
 const stage=$('#stage'),sheet=$('#sheet'),reader=$('#reader'),content=$('#content'),toggle=$('#toggle'),nav=$('#nav');
 // Keep the eight wall positions. Expand grouped films into individual index entries and routes.
 const worksList=PORTFOLIO.flatMap(item=>item.films?item.films.map(film=>({...item,...film})):[item]);
 const pages=new Map([...worksList,SHOWREEL].map(item=>[item.id,item]));
 const pageIds=['work','about','contact',...pages.keys()];
 let menu=false,filter='精選',active='wall',savedFocus=null,trail=[],closing;
 const wall=buildWall(id=>navigate(id));
 function setMenu(state){
    menu=state;stage.classList.toggle('menu',menu);
    nav.inert=!menu;wall.menu(menu);
    for(const sel of ['.top','.bottom'])$(sel).inert=state;
    toggle.setAttribute('aria-expanded',String(menu));toggle.setAttribute('aria-label',menu?'關閉選單':'開啟選單');
    if(!menu&&nav.contains(document.activeElement))toggle.focus({preventScroll:true});
 }
 toggle.addEventListener('click',()=>setMenu(!menu));
 $('#dimmer').addEventListener('click',()=>setMenu(false));
 const icon=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
 const link=(url,name,cl='chip')=>`<a class="${cl}" href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`;
 const btn=(id,name,cl='chip')=>`<button class="${cl}" data-page="${id}">${name}</button>`;
 const image=(filename,alt)=>`<img src="assets/${filename}" alt="${alt}" decoding="async">`;
 const onYouTube=w=>w.external||location.protocol==='file:';

 const number=n=>String(n).padStart(2,'0');
 const groups=['精選','全部作品','影像創作','接案','3D'];
 const category=w=>['短片','MV'].includes(w.category)?'影像創作':w.category;
 function selection(group){
    if(group==='精選')return FEATURED.map(id=>pages.get(id));
    return group==='全部作品'?worksList:worksList.filter(w=>category(w)===group);
 }
 function tiles(){
   const items=selection(filter);
   return items.map((w,i)=>`<button class="entry" data-page="${w.id}" aria-label="${w.title}">
      <span class="cover">${image(w.cover,'')}<span class="go">${icon(w.external?'out':w.video?'play':'plus')}</span></span>
      <span class="caption"><small>${number(i+1)}</small><strong>${w.title}</strong><span>${w.category}</span></span>
   </button>`).join('');
 }
 function works(){
   const chosen=filter==='精選';
   return `<section class="indexPage">
    <header class="section-head">
      <h2 id="sheetTitle" aria-live="polite">${chosen?'精選作品':filter}<sup>${number(selection(filter).length)}</sup></h2>
      <nav class="filters" aria-label="作品分類">${groups.map(cat=>`<button data-filter="${cat}" aria-pressed="${filter===cat}">${cat}</button>`).join('')}</nav>
    </header>
    <div class="catalogue ${chosen?'featured':''}">${tiles()}</div>
    <div class="indexFoot">
      <button class="browseAll" data-filter="全部作品" ${chosen?'':'hidden'}>瀏覽全部作品 <span>${number(worksList.length)}</span>${icon('forward')}</button>
      ${btn('reel',icon('play')+'Showreel 24–26','reelLink')}
    </div>
   </section>${projectCTA()}`;
 }
 function filterIndex(group){
    filter=group;
    const chosen=group==='精選',list=$('.catalogue');
    for(const el of content.querySelectorAll('.filters button'))el.setAttribute('aria-pressed',String(el.dataset.filter===group));
    $('#sheetTitle').innerHTML=`${chosen?'精選作品':group}<sup>${number(selection(group).length)}</sup>`;
    list.classList.toggle('featured',chosen);
    list.innerHTML=tiles();
    $('.browseAll').hidden=!chosen;
    reader.scrollTop=0;
    $('.filters [aria-pressed="true"]').focus({preventScroll:true});
    fade(list);
    remember();
 }
 function projectCTA(){
    return `<footer class="projectCTA"><span>有拍攝或製作計畫嗎？</span>${btn('contact','聯絡合作'+icon('out'),'contactLink')}</footer>`;
 }
 function processSection(){
   return `<section class="process"><p class="kicker">Breakdown</p><h3>從概念到合成</h3>
   <div class="steps"><div><b>概念素材</b><p>用 Higgsfield 生成巨手的概念圖，確認手勢、光線和人物位置。</p></div>
   <div><b>動態生成</b><p>將概念圖交給 Seedance 2.0，製作巨手移動的影像素材。</p></div>
   <div><b>後期合成</b><p>在 After Effects 裡用 Roto Brush 將實拍人物去背，合成到巨手之間。</p></div></div>
   <div class="compare">${image('project9.jpg','加入人物後的合成成片')}<img class="before" src="assets/project10.png" alt="巨手概念圖"><span>概念素材</span><span>合成成片</span><i class="handle" aria-hidden="true"></i>
   <input type="range" aria-label="拖曳比較合成前後" min="0" max="100" value="50"></div>
   <details><summary>查看動態生成紀錄</summary>${image('project11.png','動態生成平台操作紀錄')}</details></section>`;
 }

 function lineup(w){
    return `<section class="lineup" aria-label="接案影像" tabindex="-1">
      <h3>接案影像 <sup>${number(w.films.length)}</sup></h3>
      <div class="tracks">${w.films.map((film,i)=>`<button class="track" data-cue="${film.id}" aria-current="${film.id===w.id}" aria-label="選播 ${film.title}">
        <span class="still">${image(film.cover,'')}${icon('play')}</span>
        <span class="trackText"><small>${number(i+1)}</small>${film.title}${onYouTube(film)?'<span class="destination">YouTube ↗</span>':''}</span>
      </button>`).join('')}</div>
    </section>`;
 }
 function neighbours(w){
    const from=trail.at(-1);
    let pool=from?.id==='work'?selection(from.filter):worksList;
    if(!pool.includes(w))pool=worksList;
    const n=pool.indexOf(w);
    if(n<0)return null;
    return [-1,1].map(step=>pool[(n+step+pool.length)%pool.length]);
 }
 function project(w){
   const pair=neighbours(w);
   const external=onYouTube(w);
   const play=w.video?`<button class="player" data-play="${w.id}" aria-label="${external?'在 YouTube 播放':'播放'} ${w.title}">
     <span>${icon('play')}</span><b>${external?'YouTube ↗':'播放影片'}</b>
   </button>`:'';
   const title=w.full||w.title;
   const heading=w.lines?w.lines.map(line=>`<span>${line}</span>`).join(''):title;
   const tools=w.tools?.split('、').map(tool=>`<span>${tool}</span>`).join('、');
   return `<article class="project" data-id="${w.id}">
     <div class="viewer">${image(w.cover,w.title)}${play}</div>
     <header class="credits">
       <div class="titleBlock">
         ${pair?`<nav class="quickNav" aria-label="快速切換作品">
           ${pair.map((item,i)=>`<button data-page="${item.id}" aria-label="${i?'下一件':'上一件'}作品，${item.title}">${icon('forward')}</button>`).join('')}
         </nav>`:''}
         <p class="kicker">${w.kind}</p>
         <h2 id="sheetTitle" class="${w.full?.length>13?'long':''}">${heading}</h2>
         <p class="role">${w.role}</p>
       </div>
       <div class="notes">
         ${w.copy?`<p>${w.copy}</p>`:''}
         ${tools?`<details class="tools"><summary>製作工具${icon('plus')}</summary><p>${tools}</p></details>`:''}
         <div class="sources">
           ${w.art?link('https://www.artstation.com/artwork/'+w.art,'ArtStation 製作紀錄 '+icon('out'),'outbound'):''}
           ${w.video?link('https://www.youtube.com/watch?v='+w.video,'在 YouTube 觀看 '+icon('out'),'outbound'):link('assets/'+w.cover,'開啟原圖 '+icon('out'),'outbound')}
         </div>
       </div>
     </header>
     ${w.films?lineup(w):''}
     ${w.id==='wait'?processSection():''}
     ${pair?`<nav class="more" aria-label="切換作品">
       ${btn(pair[0].id,icon('forward')+`<span><small>上一件</small>${pair[0].title}</span>`,'')}
       ${btn(pair[1].id,`<span><small>下一件</small>${pair[1].title}</span>`+icon('forward'),'')}
     </nav>`:`<div class="more">${btn('work','瀏覽作品索引'+icon('forward'),'')}</div>`}
     ${projectCTA()}
   </article>`;
 }
 function about(){
   return `<div class="about">${image('my-photo.jpg','陳冠廷手持攝影機拍攝')}
   <div><p class="kicker">About / Tim Chen</p><h2 id="sheetTitle">陳冠廷</h2>
   <p>我是 Tim，國立虎尾科技大學多媒體設計系大四學生。我拍攝和剪輯敘事短片與接案影像，也把實拍人物放進 AI 輔助生成的場景裡。</p>
   <p>除了拍片，我也用 Blender 和 Unreal Engine 製作 3D 道具與場景，從一台磨損的隨身聽，到只剩幾盞燈的廢棄走廊。</p>
   <h3>使用工具</h3><p>DaVinci Resolve、After Effects、Blender、Unreal Engine 5、Substance 3D Painter、Marmoset Toolbag 5</p>
   <div class="channel"><div><h3>攝影帳號合作</h3><p>我和朋友一起拍攝節目、短篇故事和日常紀錄。</p>
   <div class="social">${link('https://www.youtube.com/@Momo-vw4lf','YouTube 頻道','')}${link('https://www.instagram.com/in_progr.ess/','Instagram 短片','')}</div></div>${image('project12.png','正在進行中，合作攝影帳號')}</div>
   <div class="links">${btn('reel',icon('play')+'Showreel','chip primary')}${btn('contact','聯絡合作')}</div></div></div>`;
 }

 function contact(){
   const address='tim1117889@gmail.com';
   const compose='mailto:'+address+'?subject='+encodeURIComponent('作品合作洽詢');
   return `<section class="contact">
     <p class="kicker">Contact / Yunlin, Taiwan</p>
     <h2 id="sheetTitle">聯絡合作</h2>
     <p>想拍一支片，或需要剪輯、3D 美術？歡迎告訴我你的想法和預計時程。</p>
     <div class="contactActions">
       <a class="chip primary" href="${compose}">${icon('mailIcon')}寄送 Email</a>
       ${link('https://ig.me/m/liontim888',icon('insta')+'Instagram 私訊'+icon('out'),'chip dm')}
     </div>
     <div class="address"><a class="mail" href="${compose}">${address}</a>
       <button id="copy" aria-live="polite">複製信箱</button>
     </div>
     <div class="social">${link('https://www.instagram.com/liontim888/','@liontim888','')}${link('https://www.artstation.com/liontim8884','ArtStation','')}${link('https://www.linkedin.com/in/冠廷-陳-3a1b5a427','LinkedIn','')}</div>
   </section>`;
 }
 function play(id){
    const w=pages.get(id);
    if(onYouTube(w)){
      window.open('https://www.youtube.com/watch?v='+w.video,'_blank','noopener,noreferrer');return;
    }
    const iframe=document.createElement('iframe');
    iframe.title=w.title;
    iframe.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';
    iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
    iframe.src='https://www.youtube.com/embed/'+w.video+'?autoplay=1&playsinline=1&rel=0&origin='+encodeURIComponent(location.origin);
    stopPlayback();
    $('.viewer .player').hidden=true;
    $('.viewer').append(iframe);
 }

 // A history entry describes the page as the visitor left it, including the index filter.
 const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const curve='cubic-bezier(.2,.78,.22,1)';
 const locationId=()=>pageIds.includes(location.hash.slice(1))?location.hash.slice(1):'wall';
 const wallTile=id=>stage.querySelector(`[data-project="${pages.get(id)?.films?'client':id}"]`);
 const indexTile=id=>content.querySelector(`.entry[data-page="${id}"]`);
 function viewState(){
   return {id:active,filter,y:reader.scrollTop,tools:!!$('.tools[open]'),breakdown:!!$('.process details[open]'),split:$('.compare input')?.value};
 }
 function save(view,method='replaceState'){
   const url=view.id==='wall'?location.href.split('#')[0]:'#'+view.id;
   try{history[method]({view,trail},'',url)}catch{/* Some local-file viewers restrict history. */}
 }
 function remember(){save(viewState())}
 function fade(node){
    if(!reduce())node.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:340,easing:curve});
 }
 function rectOf(node){
    if(!node)return;
    const r=node.getBoundingClientRect();
    if(r.width<10||r.bottom<20||r.top>innerHeight-20)return;
    return r;
 }
 // Animate only the photographic area. The orange caption stays in the ring.
 function wallRect(id){
    const tile=wallTile(id),r=rectOf(tile);
    if(!r)return;
    return {left:r.left,top:r.top,width:r.width,height:r.height-tile.querySelector('.tag').getBoundingClientRect().height};
 }
 function fly(node,other,reverse=false){
    const here=rectOf(node);
    if(!here||!other||reduce())return false;
    const transform=`translate(${other.left-here.left}px,${other.top-here.top}px) scale(${other.width/here.width},${other.height/here.height})`;
    node.animate([{transform,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],
      {duration:reverse?365:540,direction:reverse?'reverse':'normal',easing:reverse?'cubic-bezier(.72,0,.6,1)':curve,fill:'both'})
      .finished.then(anim=>anim.cancel()).catch(()=>{});
    return true;
 }
 function dismiss(was){
    if(!sheet.open){wall.reset();return}
    const viewer=$('.viewer');
    if(viewer)stopPlayback();
    sheet.classList.add('exiting');
    const moved=fly(viewer,wallRect(was),true);
    const done=()=>{
       sheet.close();sheet.classList.remove('exiting');content.replaceChildren();
       wall.block(false);
       if(savedFocus?.isConnected)savedFocus.focus({preventScroll:true});
       savedFocus=null;
    };
    if(reduce())done();
    else closing=setTimeout(done,moved?355:260);
 }
 function bindPage(view){
    const viewer=$('.viewer'),quick=$('.quickNav');
    if(viewer&&quick){
       let start;
       viewer.addEventListener('touchstart',e=>{
          start=e.touches.length===1&&quick.offsetWidth?e.touches[0]:null;
       },{passive:true});
       viewer.addEventListener('touchend',e=>{
          if(!start||e.touches.length)return;
          const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
          start=null;
          if(Math.abs(dx)<58||Math.abs(dx)<1.6*Math.abs(dy))return;
          if(e.cancelable)e.preventDefault();
          navigate(quick.children[dx<0?1:0].dataset.page);
       },{passive:false});
    }
    const input=$('.compare input');
    if(input){
       input.value=view.split??50;
       const update=()=>$('.compare').style.setProperty('--split',input.value+'%');
       input.addEventListener('input',update);update();
    }
    if(view.tools&&$('.tools'))$('.tools').open=true;
    if(view.breakdown&&$('.process details'))$('.process details').open=true;
    const copy=$('#copy');
    if(copy)copy.onclick=async()=>{
      const address=$('.mail').textContent;
      try{
        await navigator.clipboard.writeText(address);copy.textContent='已複製';
      }catch{
        const range=document.createRange();range.selectNodeContents($('.mail'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
        copy.textContent=document.execCommand('copy')?'已複製':'已選取信箱';
      }
    };
 }
 function render(view,mode='open'){
    clearTimeout(closing);sheet.classList.remove('exiting','arriving');
    const was=active,id=view.id,w=pages.get(id),previous=trail.at(-1)?.id;
    const fromWall=was==='wall';
    const source=fromWall&&w?wallRect(id):was==='work'?rectOf(indexTile(id)?.querySelector('.cover')):null;
    const returning=id==='work'&&pages.has(was)?rectOf($('.viewer')):null;
    if(menu)setMenu(false);
    active=id;
    if(id==='wall'){filter='精選';dismiss(was);return}
    if(!sheet.open){
       savedFocus=wallTile(id)||document.activeElement;wall.block(true);
    }
    filter=view.filter||'精選';
    const backNames={work:'回作品索引',about:'回關於我',reel:'回 Showreel'};
    $('#back span').textContent=backNames[previous]||(pages.has(previous)?'回作品':'回作品牆');
    $('#back use').setAttribute('href',!previous||previous==='wall'?'#orbit':previous==='work'?'#grid':'#forward');
    const section=id==='about'?'ABOUT':id==='contact'?'CONTACT':id==='work'?'WORK INDEX':id==='reel'?'SHOWREEL':w?.films?'CLIENT WORK':w?.category==='3D'?'3D ART':'FILM';
    $('#sectionName').innerHTML=`<span>${section}</span>`;
    $('#sectionName').dataset.title=w?.title||'';
    $('.barContact').hidden=id==='contact';
    $('#pickFilm').hidden=!w?.films;
    if(w?.films)$('#pickFilm').textContent=`接案選片 ${number(w.films.findIndex(f=>f.id===id)+1)} / ${number(w.films.length)}`;
    content.innerHTML=w?project(w):id==='about'?about():id==='work'?works():contact();
    bindPage(view);
    if(!sheet.open)sheet.showModal();
    reader.scrollTop=view.y||0;
    const target=returning&&indexTile(was);
    (target||reader).focus({preventScroll:true});
    if(mode!=='cue'&&!reduce()){
       if(fromWall)sheet.classList.add('arriving');
       if(!fly($('.viewer'),source)&&!fly(target?.querySelector('.cover'),returning,true))fade(content);
    }
 }
 matchMedia('(max-width:710px),(max-height:550px) and (orientation:landscape)').addEventListener('change',()=>{
    if(menu)setMenu(false);
 });
 function navigate(id,mode='open'){
    if(id!=='wall'&&!pageIds.includes(id))return;
    if(id==='wall'){goBack(true);return}
    if(id===active)return;
    const replace=pages.has(active)&&pages.has(id);
    if(!replace){
      remember();
      trail.push(viewState());
    }
    const view={id,filter,y:0};
    save(view,replace?'replaceState':'pushState');
    render(view,mode);
 }
 function goBack(all=false){
    const count=all?trail.length:Math.min(trail.length,1);
    if(count&&history.state?.view?.id===active&&(!all||trail[0].id==='wall')){
       history.go(-count);return;
    }
    const view=(!all&&trail.pop())||{id:'wall'};
    if(all)trail=[];
    save(view);
    render(view,'back');
 }
 function restore(){
    const id=locationId(),state=history.state?.view?.id===id?history.state:null;
    trail=state?.trail||[];
    const view=state?.view||{id,filter:'精選'};
    if(!state)save(view);
    render(view,'back');
 }
 function stopPlayback(){
    $('.viewer iframe')?.remove();
    const poster=$('.viewer .player');
    if(poster)poster.hidden=false;
 }
 function cue(id){
    const w=pages.get(id);
    if(id!==active)navigate(id,'cue');
    reader.scrollTop=0;
    // Selecting a film never sends visitors off-site. Only the labelled play control can do that.
    if(onYouTube(w))$('.player').focus({preventScroll:true});
    else if(!$('.viewer iframe'))play(id);
 }
 window.addEventListener('popstate',restore);
 document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const d=b.dataset;
    if(d.page)navigate(d.page);
    if(d.cue)cue(d.cue);
    if(d.play)play(d.play);
    if(d.filter)filterIndex(d.filter);
 });
 $('#pickFilm').onclick=()=>{
    const list=$('.lineup');
    list.focus({preventScroll:true});list.scrollIntoView({behavior:reduce()?'instant':'smooth',block:'start'});
 };
 $('#close').onclick=()=>goBack(true);
 $('#back').onclick=()=>goBack();
 sheet.addEventListener('cancel',e=>{e.preventDefault();goBack(true)});
 window.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&menu){setMenu(false);toggle.focus()}
   if(!sheet.open||e.target.matches('input,iframe')||!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.metaKey)return;
   const w=pages.get(active),pair=w&&neighbours(w);
   if(pair){e.preventDefault();navigate(pair[e.key==='ArrowRight'?1:0].id)}
 });
 restore();
})();


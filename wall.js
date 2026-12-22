'use strict';
function buildWall(onSelect){
 const $=s=>document.querySelector(s), wall=$('#wall'), hit=$('#hit'), cursor=$('#cursor'), sign=createSignature();
 const PI=Math.PI, TAU=2*PI, STEP=TAU/PORTFOLIO.length;
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 let width=1,height=1,dist,phoneLayout,cardW,cardH,tagH,ratio,scene,camera,renderer,force=true;
 let paused=matchMedia('(prefers-reduced-motion: reduce)').matches, blocked=false,inMenu=false;
 let lastTime=0,clock=0,spin=0,target=0,drift=0,over=null,drag=null,scrollEnd=0,first=performance.now();
 const pointer={x:-1000,y:-1000,live:false}, parallax={x:0,y:0};
 let lastPoint=0,scrollBase=0,swirl=0,touchTimer=0,settle=0,focusSince=0,touchFocus=false;
 const sky=$('#dust');
 const identity=$('#identity'),position=$('#orbitPosition');
 let slots=[],leadIndex=-1;
 const compactPhone=matchMedia('(max-width:710px), (max-height:550px) and (orientation:landscape)');
 try{
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(45,1,1,6000);
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);renderer.domElement.setAttribute('aria-hidden','true');wall.prepend(renderer.domElement);
 }catch(e){renderer=null}
 const geo=renderer?new THREE.PlaneGeometry(1,1,32,12):null;
 const anisotropy=renderer?Math.min(8,renderer.capabilities.getMaxAnisotropy()):1;
 const vertex=`
 varying vec2 vUv;
 uniform float bend;
 void main(){
   vUv=uv;
   vec3 p=position;
   p.z+=bend*(p.x*p.x-.125);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`;
 const frag=`
 varying vec2 vUv;
 uniform sampler2D photo;
 uniform float crop;
 uniform float frameAspect;
 uniform vec2 focus;
 uniform vec2 resolution;
 uniform float strip;
 uniform float light;
 uniform float alpha;
 uniform float amount;
 uniform float jitter;
 void main(){
   vec2 uv=vUv;
   if(uv.y<strip)discard;
   uv.y=(uv.y-strip)/(1.-strip);
   float r=length((uv-focus)*vec2(1.,.59));
   float f=1.-smoothstep(-.02+amount*1.45,.20+amount*1.45,r+.036*sin(uv.y*35.)+.025*cos(uv.x*28.));
   float reveal=f*smoothstep(0.,.18,amount);
   vec2 p=(uv-.5)*(1.-.012*amount-jitter*(1.-amount)-crop)+.5;
      p=(p-.5)*vec2(min(1.,frameAspect),min(1.,1./frameAspect))+.5;
   // Leave the physical screen on the print, independent of motion in the source image.
   vec2 grid=uv*resolution/3.45;
   float feather=clamp(.57*length(fwidth(grid)),.065,.34);
   grid.x+=.5*mod(floor(grid.y),2.);
   float radius=length(fract(grid)-.5);
   vec3 rgb=texture2D(photo,p).rgb;
   float lum=dot(rgb,vec3(.241,.65,.109));
   float L=pow(lum,.72);
   float dotSize=sqrt(L)*.655;
   float ink=1.-smoothstep(dotSize-feather,dotSize+feather,radius);
   vec3 tone=mix(vec3(L),pow(rgb,vec3(.76)),light);
   vec3 printed=mix(tone,vec3(ink)*(.63+.39*tone),.155)+.008;
   vec3 col=mix(printed,rgb,reveal);
   gl_FragColor=vec4(col,alpha);
 }`;
 // Live text keeps captions sharp and independent of texture resolution.
 function makeCard(item,index){
   const media=WALL_MEDIA[item.id]||[],img=new Image(),el=document.createElement('button');
   const label=document.createElement('span');label.className='tag';label.setAttribute('aria-hidden','true');
   const title=document.createElement('span');title.textContent=item.title;
   const symbol=document.createElement('i');symbol.className=item.video?'filmMark':'objectMark';
   label.append(title,symbol);el.append(label);
   el.className='tile';el.setAttribute('aria-label',item.full||item.title);el.dataset.project=item.id;
   el.style.transformOrigin='50% 50%';hit.append(el);
   const poster=renderer?new THREE.Texture(img):null;
   if(poster){
     poster.minFilter=THREE.LinearMipmapLinearFilter;
     poster.magFilter=THREE.LinearFilter;
     poster.generateMipmaps=true;
     poster.anisotropy=anisotropy;
   }
   img.alt='';img.onload=()=>{if(poster)poster.needsUpdate=true;force=true};
   // File URLs cannot reliably be sampled in a WebGL context. Keep the embedded poster for that case.
   const localFile=location.protocol==='file:';
   const original=!localFile&&item.id!=='roulette';
   img.onerror=()=>{img.onerror=null;if(media[0])img.src=media[0]};
   img.src=original?'assets/'+item.cover:media[0]||'assets/'+item.cover;
   let vid=null,vt=null;
   if(item.preview||media[1]){
     vid=document.createElement('video');vid.muted=true;vid.loop=true;vid.playsInline=true;vid.preload='none';vid.setAttribute('muted','');vid.setAttribute('playsinline','');
     vid.src=item.preview||media[1];vid.setAttribute('aria-hidden','true');
     if(renderer){vt=new THREE.VideoTexture(vid);vt.minFilter=THREE.LinearFilter;vt.magFilter=THREE.LinearFilter}
   }
   const card={el,item,vid,vt,poster,label,img,index,original,focus:0,dim:1,fu:.5,fv:.5,playing:false};
   if(renderer){
     const mat=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:frag,extensions:{derivatives:true},transparent:true,depthWrite:false,
       uniforms:{photo:{value:poster},frameAspect:{value:1},crop:{value:item.id==='cassette'?.07:0},resolution:{value:new THREE.Vector2()},focus:{value:new THREE.Vector2(.5,.5)},strip:{value:.13},light:{value:.42},alpha:{value:0},amount:{value:0},bend:{value:0},jitter:{value:0}}});
     card.mesh=new THREE.Mesh(geo,mat);scene.add(card.mesh);
   }else fallback(card);
   el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))setOver(card)});
   el.addEventListener('blur',()=>{if(card===over)setOver(null)});
   el.addEventListener('click',e=>{if(e.detail===0&&!blocked&&!inMenu)onSelect(item.id)});
   return card;
 }
 function fallback(card){
   const pic=document.createElement('div');pic.className='fb-pic';pic.append(card.img);
   if(card.vid){card.vid.style.opacity=0;pic.append(card.vid)}
   card.el.prepend(pic);card.pic=pic;
 }
 const cards=PORTFOLIO.map(makeCard);
 // Pair the featured short with the high-resolution 3D scene on phones.
 const phoneOrder=cards.slice();
 const sceneIndex=cards.findIndex(c=>c.item.id==='office');
 const opposite=cards.length/2;
 if(sceneIndex>=0)[phoneOrder[opposite],phoneOrder[sceneIndex]]=[cards[sceneIndex],cards[opposite]];
 let ring=cards;
 if(renderer)renderer.domElement.addEventListener('webglcontextlost',()=>{
    renderer.domElement.remove();renderer=null;
    for(const card of cards){card.mesh=null;fallback(card)}resize()
 },{once:true});
 function resize(){
   width=wall.clientWidth;height=wall.clientHeight;ratio=width/height;
   phoneLayout=compactPhone.matches||ratio<=.64;
   ring=phoneLayout?phoneOrder:cards;
   dist=Math.max(width*.81,height*1.08);
   if(renderer){
     renderer.setPixelRatio(Math.min(devicePixelRatio,phoneLayout?2.25:2,Math.sqrt(4900000/(width*height))));
     renderer.setSize(width,height,false);
     camera.aspect=ratio;camera.fov=2*Math.atan(height*.5/dist)*180/PI;camera.position.z=dist;camera.far=dist*4;camera.updateProjectionMatrix();
   }
   hit.style.perspective=dist+'px';
   cardW=Math.round(Math.min(width*(ratio<1.1?.246:ratio<1.34?.218:.196),height*.315));
   tagH=clamp(Math.round(cardW*.094),20,28);
   cardH=Math.round(cardW*.546)+tagH;
   wall.classList.toggle('compact',phoneLayout);
   wall.style.setProperty('--bar',tagH+'px');
   if(phoneLayout)slots=ratio>1?wideRing():mobileRing();
   else {identity.style.removeProperty('top');identity.style.removeProperty('width')}
   paintSky(width,height);sign.measure();force=true;
 }
 function setOver(c){
   if(over===c)return;
   if(over)over.el.classList.remove('hot');
   over=c;focusSince=performance.now();if(over)over.el.classList.add('hot');
   document.body.classList.toggle('over',!!c);force=true;
 }
 function track(e){
   pointer.x=e.clientX;pointer.y=e.clientY;pointer.live=true;
   cursor.style.transform='translate3d('+pointer.x+'px,'+pointer.y+'px,0) translate(-50%,-50%)';
   if(e.pointerType!=='touch')document.body.classList.add('tracking');
   lastPoint=performance.now();
 }
 function pick(el){
   const btn=el&&el.closest('.tile');return btn?cards.find(c=>c.el===btn):null;
 }
 function hover(card){
   setOver(card);
   if(card){
     const r=card.el.getBoundingClientRect();
     card.fu=clamp((pointer.x-r.x)/r.width);card.fv=clamp(1-(pointer.y-r.y)/(r.height-card.bar));
   }
 }
 function releasePointer(){pointer.live=false;setOver(null);document.body.classList.remove('tracking')}
 wall.addEventListener('pointerleave',()=>{if(!drag)releasePointer()});
 wall.addEventListener('pointerdown',e=>{
   if(e.button!==0||drag||inMenu||blocked)return;
   clearTimeout(touchTimer);scrollEnd=0;touchFocus=false;
   track(e);const card=pick(e.target);hover(card);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,s:spin,last:performance.now(),dx:0,v:0,card,
     side:e.clientX>width/2?1:-1,upper:e.clientY>height/2?-1:1};
   target=spin;drift=0;wall.setPointerCapture(e.pointerId)
 });
 wall.addEventListener('pointermove',e=>{
   if(blocked||inMenu)return;
   track(e);
   if(!drag){hover(pick(e.target));return}
   if(drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<(e.pointerType==='touch'?10:6))return;
   if(!drag.moved){drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';drag.moved=true;setOver(null);wall.classList.add('dragging')}
   const verticalPhone=phoneLayout&&ratio<=1;
   const diff=drag.axis==='x'?dx*drag.upper/(width*(verticalPhone ? .4 : .31)):dy*drag.side/(height*(verticalPhone ? .145 : .265));
   const now=performance.now();
   target=drag.s+diff*STEP;
   drag.v=.52*drag.v+.48*(diff-drag.dx)*STEP/Math.max(10,now-drag.last);
   drag.last=now;drag.dx=diff;
 });
 function endDrag(e){
   if(!drag||drag.id!==e.pointerId)return;
   const d=drag;drag=null;
   if(wall.hasPointerCapture(e.pointerId))wall.releasePointerCapture(e.pointerId);
   wall.classList.remove('dragging');
   if(e.type==='pointerup'&&!d.moved&&d.card){
     if(e.pointerType==='touch'&&!paused){
       setOver(d.card);
       touchTimer=setTimeout(()=>{if(!blocked&&!inMenu&&!drag)onSelect(d.card.item.id);releasePointer()},165);
       return;
     }
     else onSelect(d.card.item.id);
   }else{
     if(d.moved&&!paused&&performance.now()-d.last<95){
       const limit=phoneLayout?.62:1.8;
       target+=clamp(d.v*(phoneLayout?85:145),-STEP*limit,STEP*limit);
     }
     target=Math.round(target/STEP)*STEP;
     touchFocus=phoneLayout&&e.pointerType==='touch'&&d.moved&&e.type==='pointerup';
   }
   if(e.pointerType==='touch'||e.type!=='pointerup')releasePointer();
 }
 wall.addEventListener('pointerup',endDrag);wall.addEventListener('pointercancel',endDrag);
 for(const button of identity.querySelectorAll('[data-step]')){
   button.addEventListener('click',()=>{
     if(blocked||inMenu||drag)return;
     clearTimeout(touchTimer);scrollEnd=0;releasePointer();
     target=(Math.round(target/STEP)-Number(button.dataset.step))*STEP;
     touchFocus=!paused;
   });
 }
 wall.addEventListener('wheel',e=>{
   if(e.ctrlKey||blocked||inMenu||drag)return;
   e.preventDefault();touchFocus=false;setOver(null);
   if(!scrollEnd)scrollBase=Math.round(target/STEP);
   const value=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
   const dy=value*(e.deltaMode===1?24:e.deltaMode===2?height:1);
   target+=clamp(dy/Math.min(300,height*.33),-.84,.84)*STEP;
   target=clamp(target,spin-STEP*3,spin+STEP*3);scrollEnd=performance.now()+180;
 },{passive:false});
 window.addEventListener('keydown',e=>{
   if(blocked||inMenu)return;
   if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();target=(Math.round(target/STEP)+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1))*STEP;setOver(null);
   }
   if(e.key==='Home'){target=0;setOver(null)}
 });
 function play(card,want){
   if(!card.vid||want===card.playing)return;
   card.playing=want;
   if(want)card.vid.play().catch(()=>{card.failed=true;force=true});
   else card.vid.pause();
 }
 // Fit two wide stills and six smaller stops between the actual safe-area bars.
 function mobileRing(){
   const margin=clamp(height*.017,8,20);
   const navTop=$('.top').getBoundingClientRect().bottom+margin;
   const navBottom=$('.bottom').getBoundingClientRect().top-margin;
   const available=navBottom-navTop,mid=(navBottom+navTop)/2;
   const gap=clamp(available*.02,7,18), bar=clamp(height*.04,27,38);
   const band=clamp(available*.31,154,width*.63);
   const mainH=Math.min((available-band)/2-gap,width*.52+bar);
   const mainW=Math.min(width*.9,(mainH-bar)*2.55);
   const lane=Math.min(band,(available-2*mainH)-2*gap);
   const thumbH=(lane-gap*1.25)/3, offset=(lane-thumbH)/2;
   const thumbW=Math.min(width*.202,thumbH*1.72);
   const edge=width*.05+thumbW/2;
   const top=mid-lane/2-gap-mainH/2;
   identity.style.top=mid+'px';
   identity.style.width=Math.min(width*.419,(lane-67)*1.8)+'px';
   return [
    [width/2,top,mainW,mainH,bar],[width-edge,mid-offset,thumbW,thumbH,0],
    [width-edge,mid,thumbW,thumbH,0],[width-edge,mid+offset,thumbW,thumbH,0],
    [width/2,2*mid-top,mainW,mainH,bar],[edge,mid+offset,thumbW,thumbH,0],
    [edge,mid,thumbW,thumbH,0],[edge,mid-offset,thumbW,thumbH,0]
   ];
 }
 function wideRing(){
   const bounds=$('.top').getBoundingClientRect();
   const room=$('.bottom').getBoundingClientRect().top-bounds.bottom;
   const mid=bounds.bottom+room/2, gap=clamp(width*.016,8,16);
   const band=clamp(bounds.width*.34,190,370);
   const thumbW=(band-2*gap)/3,thumbH=Math.min(room*.19,thumbW*.7);
   const mainW=Math.min((bounds.width-band)/2-gap,room*1.25);
   const bar=clamp(height*.075,24,34),mainH=mainW*.5625+bar;
   const side=(band+mainW)/2+gap,dy=(room-thumbH)/2-6;
   identity.style.top=mid+'px';
   identity.style.width=clamp((room-2*thumbH-75)*1.7,76,band*.72)+'px';
   const small=(i,s)=>[width/2+i*(thumbW+gap),mid+s*dy,thumbW,thumbH,0];
   return [
     [width/2-side,mid,mainW,mainH,bar],small(-1,-1),small(0,-1),small(1,-1),
     [width/2+side,mid,mainW,mainH,bar],small(1,1),small(0,1),small(-1,1)
   ];
 }
 function compact(a){
   const u=((a/STEP)%8+8)%8,idx=Math.floor(u),k=u-idx,p=slots[idx],q=slots[(idx+1)%8];
   const h=k*k*(3-2*k);
   return p.map((v,j)=>v+(q[j]-v)*h);
 }
 function frame(t){
   requestAnimationFrame(frame);
   // Redraw a frozen wall once after a resize, so the return animation has a valid target.
   if(document.hidden||(blocked&&!force))return;
   const delta=Math.min(48,t-lastTime);
   if(paused&&!force&&!scrollEnd&&spin===target&&!drag&&t>settle)return;
   if(!force&&delta<(paused?28:phoneLayout?21:13))return;
   if(force)settle=t+650;
   lastTime=t;
   if(!paused&&!inMenu)clock+=delta*.001;
   const entry=paused||blocked?1:clamp((t-first)/1020), intro=1-(1-entry)**3;
   if(scrollEnd&&t>=scrollEnd){
     const diff=target/STEP-scrollBase;
     target=(scrollBase+(Math.abs(diff)>.20&&Math.abs(diff)<.5?Math.sign(diff):Math.round(diff)))*STEP;
     scrollEnd=0
   }
   const k=paused?1:1-Math.exp(-delta/(drag?50:160));
   drift=(target-spin)*k;spin+=drift;
   if(Math.abs(target-spin)<.00015)spin=target;
   if(!drag&&pointer.live&&t-lastPoint>2000&&matchMedia('(pointer:coarse)').matches)releasePointer();
   const moving=Math.abs(target-spin)>.04||drag?.moved;
   const leadSlot=((-Math.round(spin/STEP)%cards.length)+cards.length)%cards.length;
   if(position&&phoneLayout&&!moving&&leadIndex!==leadSlot){
     leadIndex=leadSlot;
     position.textContent=String(leadIndex+1).padStart(2,'0')+' / '+String(cards.length).padStart(2,'0');
     position.setAttribute('aria-label',position.textContent+' '+ring[leadIndex].item.title);
   }
   if(touchFocus&&!moving&&!drag&&!inMenu&&!blocked){
     touchFocus=false;
     const lead=ring[leadSlot];
     lead.fu=lead.fv=.5;setOver(lead);
   }
   if(phoneLayout&&over&&!pointer.live&&t-focusSince>3800&&!over.el.matches(':focus-visible'))setOver(null);
   swirl+=((paused?0:clamp(drift*1.5,-.18,.18))-swirl)*.11;
   sky.style.transform='scale(1.09) rotate('+(swirl+.019*Math.sin(spin*2))+ 'rad)';
   if(!moving&&pointer.live&&!drag&&!inMenu&&t-lastPoint<1600&&!over)hover(pick(document.elementFromPoint(pointer.x,pointer.y)));
   const canPan=!inMenu&&!paused&&pointer.live&&!phoneLayout;
   parallax.x+=((canPan?pointer.x/width-.5:0)-parallax.x)*.075;
   parallax.y+=((canPan?pointer.y/height-.5:0)-parallax.y)*.075;
   for(let i=0;i<ring.length;i++){
     const card=ring[i];
     const on=over===card&&!inMenu&&!moving;
     card.focus+=((on?1:0)-card.focus)*(paused?1:1-Math.exp(-delta/(on?115:190)));
     const f=card.focus, a=i*STEP+spin, sx=Math.sin(a),sy=-Math.cos(a);
     // The physical frame stays at a stable apparent size along the orbit.
     let x,y,rx,ry,rz,z,scale,fw=cardW,fh=cardH,bar=tagH;
     const float=paused?0:Math.sin(clock*.58+i*2.71)*height*.005;
     if(phoneLayout){
       [x,y,fw,fh,bar]=compact(a);
       y+=float*.18;
       rx=ry=rz=0;scale=1+f*.018;
     }else{
       const tight=ratio<1.1;
       const hRadius=tight?.345:ratio<1.34?.355:.369;
       const vRadius=clamp(.5-(cardH*.5+Math.max(height<510?58:86,height*.134))/height,.249,.34);
       const stretch=1+(tight?.17:.079)*(1-sx*sx);
       // At 45 degrees the diagonals share the side cards' horizontal space.
       const arc=clamp(2*((cardH*1.14+6)/(height*vRadius*Math.SQRT1_2)-1),.19,.49);
       x=width*(.5+hRadius*sx*stretch);y=height*(.5+sy*vRadius*(1+arc*(1-sy*sy)))+float;
       rx=-sy*.155;ry=-sx*.245;rz=sx*sy*-.105;
       scale=.96+.096*Math.pow(sy,6)+.042*sx*sx+f*.075;
       x+=parallax.x*width*.021*(1-.44*sx*sx);y+=parallax.y*height*.019;
     }
     z=dist*(1-1/scale);
     const incoming=1-intro;
     x+=(x-width/2)*incoming*.37;y+=(y-height/2)*incoming*.44;
     const zoom=1-z/dist;
     const tx=(x-width*.5)*zoom,ty=(height*.5-y)*zoom;
     const e=card.el;
     // Keep the same readable strip height as cards move through depth.
     const strip=bar/scale;
     card.bar=bar;
     if(card.w!==fw||card.h!==fh||card.strip!==strip){
       card.w=fw;card.h=fh;card.strip=strip;
       e.style.width=fw+'px';e.style.height=fh+'px';
       card.label.style.height=(strip+.65)+'px';
       if(card.pic)card.pic.style.height=(fh-strip)+'px';
       card.label.hidden=phoneLayout&&strip<1;
       card.label.style.opacity=phoneLayout?clamp((strip-16)/9):1;
     }
     const dim=over&&over!==card&&!moving?(phoneLayout?.88:.66):1;
     card.dim+=(dim-card.dim)*(paused?1:1-Math.exp(-delta/115));
     const opacity=intro*card.dim;
     e.style.opacity=opacity;
     e.style.transform='translate3d('+(width/2+tx-fw/2)+'px,'+(height/2-ty-fh/2)+'px,'+z+'px) rotateX('+(-rx)+'rad) rotateY('+ry+'rad) rotateZ('+(-rz)+'rad)';
     e.style.zIndex=String(Math.round(1000+z+f*500));
     // Cycle two motion studies at a time, plus the pointed-at film.
     const turn=Math.floor(clock/6.9)%5;
     const playingIds=[['wait','shibuya'],['office','music'],['roulette','client'],['shibuya','music'],['wait','office']][turn];
     const shouldPlay=!blocked&&!paused&&!inMenu&&!moving&&!document.hidden&&entry>.5&&
       (over?on&&t-focusSince>500:!phoneLayout&&playingIds.includes(card.item.id));
     play(card,shouldPlay);
     const useVideo=card.playing&&!card.failed&&card.vid.readyState>=2;
     if(card.mesh){
       const m=card.mesh,u=m.material.uniforms;
       m.position.set(tx,ty,z);m.rotation.set(rx,ry,rz);m.scale.set(fw,fh,1);
       u.strip.value=strip/fh;u.resolution.value.set(fw,fh-strip);
       const aspect=useVideo?card.vid.videoWidth/card.vid.videoHeight:card.img.naturalWidth/card.img.naturalHeight;
       u.frameAspect.value=fw/(fh-strip)/(aspect||16/9);
       u.crop.value=card.item.id==='cassette'?.07:!useVideo&&card.original&&['wait','music','shibuya'].includes(card.item.id)?.14:0;
       m.renderOrder=Math.round(1000+z+f*500);
       u.amount.value=phoneLayout&&bar>0?Math.max(f,.09*clamp(bar/25)):f;u.alpha.value=opacity;u.focus.value.set(card.fu,card.fv);
       u.photo.value=useVideo?card.vt:card.poster;
       u.light.value=(phoneLayout&&bar>0?.93:over?.12:.59)+(.045*Math.cos(a*3));
       u.bend.value=phoneLayout?0:fw*.021;
       u.jitter.value=paused?0:.005*(1+Math.sin(clock*.49+i));
     }else{
       if(card.vid)card.vid.style.opacity=useVideo?'1':'0';
     }
   }
   sign.draw(pointer,t,entry,inMenu||paused||!!drag?.moved,force,swirl);
   if(renderer)renderer.render(scene,camera);force=false;
 }
 function pauseMotion(value){
    paused=value;
    $('#motion use').setAttribute('href',paused?'#play':'#pause');
    $('#motion').title=paused?'繼續動態':'暫停動態';$('#motion').setAttribute('aria-label',$('#motion').title);
    force=true;
 }
 $('#motion').addEventListener('click',()=>pauseMotion(!paused));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cards.forEach(c=>play(c,false));force=true});
 window.addEventListener('resize',resize);resize();pauseMotion(paused);requestAnimationFrame(frame);
 return {
   block(value){blocked=value;clearTimeout(touchTimer);releasePointer();if(value)cards.forEach(c=>play(c,false));else{sign.measure();force=true}},
   menu(value){inMenu=value;releasePointer();wall.inert=value;force=true},
   reset(){target=Math.round(spin/TAU)*TAU}
 }
}


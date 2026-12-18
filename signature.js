'use strict';
// The lettering is drawn once as a vector silhouette. Each particle retains its own home coordinate.
function createSignature() {
  const canvas=document.querySelector('#signature'), c=canvas.getContext('2d');
  const layer=document.createElement('canvas');
  const S=2.5, W=702, H=411, padX=81,padY=75, ivory='#f7f6f1',accent='#ff552b';
  canvas.width=layer.width=Math.round(W*S); canvas.height=layer.height=Math.round(H*S);
  const ctx=layer.getContext('2d',{willReadFrequently:true});
  ctx.setTransform(S,0,0,S,padX*S,padY*S);
  const paths=[
   // Sweeping cap and stem of the T.
   'M9 81 C13 48 77 27 160 17 C224 9 272 15 324 4 C308 27 285 39 257 46 C198 61 121 56 63 74 C43 80 29 86 30 92 C31 99 53 99 62 100 C37 114 6 110 9 81Z',
   'M150 42 C175 28 213 28 223 37 C203 58 175 103 151 147 C131 183 112 220 110 241 C93 245 68 235 67 217 C66 192 110 101 150 42Z',
   // Connected forward-leaning i and two rounded m shoulders.
   'M232 95 C247 89 269 98 268 108 C267 119 213 184 220 190 C225 197 261 157 284 124 L304 95 C316 80 348 86 347 100 C345 108 335 121 324 138 C353 105 390 73 408 80 C433 88 421 111 396 146 C439 104 462 72 484 72 C500 72 516 85 508 101 C495 126 448 180 467 183 C479 185 507 167 535 137 C527 161 480 214 442 213 C399 211 402 179 432 138 C443 123 454 110 461 99 C437 113 397 159 363 205 C346 211 320 201 324 191 C337 159 374 118 376 106 C353 121 309 170 279 214 C267 221 234 207 242 194 L258 167 C237 192 204 226 182 216 C156 205 162 180 178 155 C198 121 218 100 232 95Z',
   // Low rising brush stroke.
   'M125 249 C205 217 353 205 487 220 C431 223 380 225 325 231 C251 238 193 251 160 259 C146 262 132 258 125 249Z'
  ];
  ctx.fillStyle=ivory;
  paths.forEach(path=>ctx.fill(new Path2D(path)));
  ctx.save();ctx.translate(282,68);ctx.rotate(.18);
  ctx.fillStyle=accent;
  for(let i=0;i<4;i++){ctx.rotate(Math.PI/4);ctx.fillRect(-5.7,-23.5,11.4,47)}
  ctx.restore();
  const pixels=ctx.getImageData(0,0,layer.width,layer.height).data;
  let seed=391; function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
  const mobile=matchMedia('(max-width:710px), (pointer:coarse)').matches;
  const dots=[[],[]], step=mobile?4.6:3.45;
  ctx.globalCompositeOperation='destination-out';
  for(let j=0;j<296/step;j++)for(let i=0;i<562/step;i++){
    const x=i*step-5+(j%2)*step*.5,y=j*step-14;
    const a=4*(Math.floor((y+padY)*S)*layer.width+Math.floor((x+padX)*S));
    if(pixels[a+3]<120)continue;
    const red=pixels[a+1]<150;
    const p={x,y,dx:rand()-.5,dy:rand()-.5,t:rand(),vx:0,vy:0,ox:0,oy:0};
    dots[red?1:0].push(p);
    const fade=Math.max(0,Math.min(1,(y-147+Math.sin(x*.026)*16)/95));
    if(!red&&fade>0){ctx.beginPath();ctx.arc(x,y,fade*1.36,0,Math.PI*2);ctx.fill()}
  }
  ctx.globalCompositeOperation='source-over';
  c.setTransform(S,0,0,S,padX*S,padY*S);
  const paint=()=>{c.clearRect(-padX,-padY,W,H);c.drawImage(layer,-padX,-padY,W,H)};
  let last=true,active=false,coords=null;
  function measure(){coords=canvas.getBoundingClientRect()}
  function draw(pointer,t,intro,mute,force,swirl){
    if(force||!coords)measure();
    let px=(pointer.x-coords.left)*W/coords.width-padX,py=(pointer.y-coords.top)*H/coords.height-padY;
    if(mute||!pointer.live){px=-500;py=-500}
    const inside=px>-65&&px<605&&py>-60&&py<320;
    const stream=!mute&&Math.abs(swirl)>.004;
    if(!inside&&!active&&intro>=1&&!last&&!force&&!stream)return;
    paint();last=intro<1;active=false;
    if(intro<1){c.clearRect(-padX,-padY,W,H);c.globalAlpha=Math.max(0,(intro-.75)*4);c.drawImage(layer,-padX,-padY,W,H);c.globalAlpha=1}
    if(inside){
      c.save();c.globalCompositeOperation='destination-out';
      const g=c.createRadialGradient(px,py,0,px,py,78);g.addColorStop(0,'black');g.addColorStop(.52,'black');g.addColorStop(1,'transparent');
      c.fillStyle=g;c.fillRect(px-80,py-80,160,160);c.restore();
    }
    for(let k=0;k<2;k++){
      c.fillStyle=k?accent:ivory;c.beginPath();
      for(const p of dots[k]){
        const dx=p.x-px,dy=p.y-py,r2=dx*dx+dy*dy;
        const dist=Math.sqrt(r2)+.01, f=Math.max(0,1-dist/78);
        const flow=stream&&p.y>155&&p.t>.56?swirl*(p.y-155)*2.3:0;
        if(!f&&!flow&&Math.abs(p.ox)+Math.abs(p.oy)<.15&&intro>=1)continue;
        const a=f*f*86;
        p.vx=(p.vx+((dx/dist+p.dx*1.6)*a-p.ox+flow*(1+p.t))*.15)*.74;
        p.vy=(p.vy+((dy/dist+p.dy*1.6)*a-p.oy+flow*p.dy*2)*.15)*.74;
        p.ox+=p.vx;p.oy+=p.vy;
        const launch=Math.pow(1-Math.min(1,intro*(1.05+p.t*.35)),2);
        const x=p.x+p.ox+launch*p.dx*270, y=p.y+p.oy+launch*p.dy*215;
        active=true;
        const radius=(1.82-p.t*.5)*(1-.62*launch)*(mobile?1.26:1);
        c.moveTo(x+radius,y);c.arc(x,y,radius,0,Math.PI*2);
      }
      c.fill();
    }
  }
  paint();return {draw,measure};
}
function paintSky(w,h){
  const canvas=document.querySelector('#dust'),ctx=canvas.getContext('2d'),scale=Math.min(devicePixelRatio,2);
  canvas.width=w*scale; canvas.height=h*scale;ctx.scale(scale,scale);
  let seed=7542;function rand(){seed=(seed*48271)%2147483647;return seed/2147483647}
  for(let i=0;i<w*h/680;i++){
    let x=rand()*w,y=rand()*h;
    ctx.fillStyle='rgba(230,230,225,'+(.04+.36*rand()**3)+')';
    let r=rand()**3*1.25+.38;ctx.fillRect(x,y,r,r);
  }
  // Small printed dots trace two curved bands around the composition.
  const small=w/h<.8;
  for(const side of [-1,1]){
    const count=small?156:225;
    for(let i=0;i<count;i++){
      let u=i/count,t=(u-.5)*2.9+(side<0?Math.PI:0)+.3;
      for(let j=-19;j<=19;j++){
        const v=j/19,sway=Math.sin(t*4+.45)*.032;
        const x=w*(.5+Math.cos(t)*(.47+sway+v*.075));
        const y=h*(.5+Math.sin(t)*(.38+sway+v*.077)+.125*Math.cos(t));
        let d=(1-v*v)*Math.sin(u*Math.PI)**.75*(.56+.44*Math.sin(7*t+v));
        if(rand()<.06||d<.07)continue;
        ctx.beginPath();ctx.arc(x,y,(small?.67:1)*(.3+1.05*d),0,Math.PI*2);ctx.fillStyle='rgba(204,198,186,'+(.042+d*.23)+')';ctx.fill();
      }
    }
  }
}


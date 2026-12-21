/* Scale cover: redraw the original noise-to-signal artwork at up to 4K
   from its source film, keeping the existing MP4 for the globe hand-off. */
(() => {
  const hero=document.getElementById('hero'), page=document.getElementById('cs');
  if(!hero||!page||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const C=['','#5323F6','#ED5423','#EB40F7','#76FBE7','#D7FC4F','#FFFA50','#F5F5F5'];
  const BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(n=>n/16);
  const W=1920,H=1080,P=8,cols=W/P,rows=H/P,N=cols*rows,MS=4;
  const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
  const canvas=document.createElement('canvas');canvas.className='scale-cover-hd';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return;
  const sample=document.createElement('canvas'),larger=document.createElement('canvas');sample.width=cols;sample.height=rows;larger.width=cols*MS;larger.height=rows*MS;
  const sx=sample.getContext('2d',{willReadFrequently:true}),lx=larger.getContext('2d',{willReadFrequently:true});
  const source=document.createElement('video');source.muted=true;source.loop=true;source.playsInline=true;source.preload='none';
  const nk=()=>{let r=Math.random();for(const [i,n] of [.38,.24,.14,.1,.06,.04,.025,.015].entries()){r-=n;if(r<=0)return i}return 0};
  const noise=Uint8Array.from({length:N},nk),threshold=Float32Array.from({length:N},()=>Math.random()),K=new Uint8Array(N),marks=new Uint8Array(N),lum=new Float32Array(N);
  let lo=0,hi=1,seen=0,frame=0,last=-1,lastTime=-1,failed=false,fontReady=false,visible=true,scale=0;
  let fontPromise=null;
  function readyFont(){return fontPromise||(fontPromise=new FontFace('Scale Cover','url(img/scale/02-agrandir.otf)').load().then(f=>{document.fonts.add(f);fontReady=true}).catch(()=>{failed=true}))}
  function cover(){return hero.querySelector('video[src$="02-settle.mp4"]')}
  function sync(){
    if(page.hidden||!cover()||!visible||document.hidden||failed){cancelAnimationFrame(frame);frame=0;canvas.hidden=true;source.pause();return}
    if(!canvas.isConnected)hero.appendChild(canvas);
    if(!source.getAttribute('src')){source.src='img/scale/02-hands-source.mp4';source.load();readyFont()}
    if(!frame)frame=requestAnimationFrame(tick);
  }
  function sampleFilm(){
    const iw=source.videoWidth,ih=source.videoHeight,s=Math.max(cols/iw,rows/ih),ox=(cols-iw*s)*.5,oy=(rows-ih*s)*.5;
    sx.drawImage(source,ox,oy,iw*s,ih*s);lx.drawImage(source,ox*MS,oy*MS,iw*s*MS,ih*s*MS);
    const d=sx.getImageData(0,0,cols,rows).data,d2=lx.getImageData(0,0,cols*MS,rows*MS).data;
    for(let i=0;i<N;i++)lum[i]=(.2126*d[i*4]+.7152*d[i*4+1]+.0722*d[i*4+2])/255;
    if(seen++%12===0){const sorted=Float32Array.from(lum).sort(),m=seen===1?1:.5;lo+=(sorted[Math.floor(N*.04)]-lo)*m;hi+=(Math.max(lo+.2,sorted[Math.floor(N*.985)])-hi)*m}
    marks.fill(0);
    const sw=cols*MS;
    for(let y=0;y<rows*MS;y++){const r0=(y/MS|0)*cols;for(let x=0;x<sw;x++){const i=(y*sw+x)*4;if(d2[i]>196&&d2[i+1]>196&&d2[i+2]>196)marks[r0+(x/MS|0)]=1}}
    for(let y=0,i=0;y<rows;y++)for(let x=0;x<cols;x++,i++){const b=BY[(y&3)*4+(x&3)];if(marks[i]){K[i]=b>.45?6:5;continue}const v=Math.max(0,Math.min(1,(lum[i]-lo)/(hi-lo||1)));K[i]=Math.max(0,Math.min(7,(v*.43+(b-.47)*.17)*8|0))}
  }
  function title(t,loop){
    const e=t>=1.6?t-1.6:-1,end=loop-t,lines=['The data powering','the world’s most advanced AI.'];
    ctx.save();ctx.font='118px "Scale Cover"';ctx.textBaseline='alphabetic';ctx.fillStyle='#F5F5F5';ctx.letterSpacing='-1.416px';let q=0;
    const gap=118*.24,step=118*1.02+11.8;
    for(let row=0;row<lines.length;row++){
      const words=lines[row].split(' '),widths=words.map(w=>ctx.measureText(w).width),total=widths.reduce((a,b)=>a+b,0)+words.length*gap;
      let x=(W-total)/2;const y=H/2+27+(row-.5)*step;
      ctx.save();ctx.beginPath();ctx.rect(0,y-118,W,140);ctx.clip();
      for(let i=0;i<words.length;i++,q++){
        const a=1-Math.pow(1-Math.max(0,Math.min(1,(e-.5-q*.07)/.9)),4),o=smooth((end-.1-(7-q)*.03)/.5),v=Math.min(a,o);
        if(v>0){ctx.save();ctx.translate(x,y+(1-v)*130);ctx.rotate((1-v)*4*Math.PI/180);ctx.globalAlpha=Math.min(1,v*1.6);ctx.fillText(words[i],0,0);ctx.restore()}x+=widths[i]+gap;
      }ctx.restore();
    }ctx.restore();
  }
  function draw(t,duration){
    const desired=Math.min(2,Math.max(1,Math.ceil(Math.max(hero.clientWidth/W,hero.clientHeight/H)*devicePixelRatio*2)/2));
    if(scale!==desired){scale=desired;canvas.width=W*scale;canvas.height=H*scale}
    const loop=duration+1.6,e=t-1.6,vt=(2.04+Math.max(0,e))%duration,wrap=2.04+e>=duration,
      p=e<0?0:e<1?smooth(e):wrap&&vt>=2.04-.6?1-smooth((vt-(2.04-.6))/.5):1;
    if(source.readyState>=2)sampleFilm();
    ctx.setTransform(scale,0,0,scale,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
    const paths=Array.from({length:8},()=>new Path2D());
    for(let y=0,i=0;y<rows;y++)for(let x=0;x<cols;x++,i++){
      if(Math.random()<.2)noise[i]=nk();
      const k=seen&&threshold[i]<p?K[i]:noise[i];if(!k)continue;
      const px=x*P+P/2,py=y*P+P/2,r=P*.42;paths[k].moveTo(px+r,py);paths[k].arc(px,py,r,0,2*Math.PI);
    }
    for(let k=1;k<8;k++){ctx.fillStyle=C[k];ctx.fill(paths[k])}
    title(t,loop);canvas.hidden=false;
  }
  function tick(now){
    frame=0;const v=cover();if(!v||page.hidden||!visible||document.hidden||failed){sync();return}
    frame=requestAnimationFrame(tick);if(now-last<33||!fontReady||source.readyState<2||!Number.isFinite(source.duration)||v.readyState<2)return;
    const duration=source.duration,t=v.currentTime%(duration+1.6),target=(2.04+Math.max(0,t-1.6))%duration;
    if(t<1.6){source.pause();if(!source.seeking&&Math.abs(source.currentTime-target)>.05)source.currentTime=target}
    else{if(source.paused)source.play().catch(()=>{});if(!source.seeking&&Math.abs(source.currentTime-target)>.15)source.currentTime=target}
    if(source.seeking||Math.abs(source.currentTime-target)>.22)return;
    if(Math.abs(t-lastTime)<.008)return;last=now;lastTime=t;
    try{draw(t,duration)}catch(e){failed=true;sync()}
  }
  source.addEventListener('error',()=>{failed=true;sync()});
  new MutationObserver(sync).observe(hero,{childList:true});
  new MutationObserver(sync).observe(page,{attributes:true,attributeFilter:['hidden','data-p']});
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{root:page,rootMargin:'100px'}).observe(hero);
  document.addEventListener('visibilitychange',sync);sync();
})();

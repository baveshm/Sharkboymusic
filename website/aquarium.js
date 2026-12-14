(() => {
  const gate=document.getElementById('introSoundGate');
  const canvas=document.getElementById('introAquarium'),ctx=canvas.getContext('2d');
  const button=document.getElementById('aquariumEnable'),hint=document.getElementById('aquariumHint');
  if(!ctx)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const coarse=matchMedia('(pointer: coarse)');
  const clamp=(v,n)=>Math.min(n,Math.max(-n,v));
  const surface=Array.from({length:62},()=>({y:0,v:0}));
  const fish=Array.from({length:13},(_,i)=>({x:(i*37%101)/101,y:.27+(i*19%57)/100,vx:0,vy:0,dir:i%2?1:-1,phase:i*1.37,z:.35+(i*11%63)/100}));
  const bubbles=Array.from({length:33},(_,i)=>({x:(i*17%101)/101,y:(i*23%97)/97,vx:0,vy:0,r:1+i%5}));
  let w=1,h=1,dpr=1,frame=0,last=0,time=0,tiltX=0,tiltY=0,driftX=0,driftY=0;
  let windowX=window.screenX,windowY=window.screenY,windowDriftX=0,windowDriftY=0;
  let pending=false,motion=false,seen=false,firstBeta=null,lastShake=-Infinity,drag=null,lastPointer=null;
  let gravity=null,lastMotion=-Infinity,previousTilt=null,sensorTimer=0;
  function splash(x,amount){
    if(reduce.matches)return;
    const center=Math.round(Math.max(0,Math.min(1,x))* (surface.length-1));
    for(let i=Math.max(0,center-4);i<=Math.min(surface.length-1,center+4);i++)surface[i].v+=amount*(1-Math.abs(i-center)/5);
  }
  function screenVector(x,y){
    const a=(screen.orientation?.angle??window.orientation??0)*Math.PI/180;
    return [x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a)];
  }
  function sensorReady(){seen=true;hint.textContent='Motion on. Tilt or gently shake the phone.';}
  function orient(e){
    if(!motion||!isOpen()||!Number.isFinite(e.gamma)||!Number.isFinite(e.beta))return;
    if(firstBeta===null)firstBeta=e.beta;
    const [x,y]=screenVector(clamp(e.gamma/38,1),clamp((e.beta-firstBeta)/34,1));
    const now=performance.now();
    if(previousTilt && now-lastMotion>350){
      const elapsed=now-previousTilt.now;
      if(elapsed>0&&elapsed<250) {
        const dx=x-previousTilt.x,dy=y-previousTilt.y;
        if(Math.hypot(dx,dy)>.12) slosh(dx*20,dy*20,0,now,2.4);
      }
    }
    previousTilt={x,y,now};
    tiltX=x;tiltY=y;if(!seen)sensorReady();
  }
  function readAxes(value){
    const axes=[value?.x,value?.y,value?.z];
    return axes.some(Number.isFinite)?axes.map(v=>Number.isFinite(v)?v:0):null;
  }
  function shake(e){
    if(!motion||!isOpen())return;
    const now=performance.now();
    let axes=readAxes(e.acceleration);
    const raw=readAxes(e.accelerationIncludingGravity);
    if(raw){
      if(!gravity||now-lastMotion>350) gravity=raw.slice();
      const linear=raw.map((v,i)=>v-gravity[i]);
      gravity=gravity.map((v,i)=>v+linear[i]*.14);
      if(!axes||Math.hypot(...linear)>Math.hypot(...axes))axes=linear;
    }
    if(!axes)return;
    lastMotion=now;
    if(!seen)sensorReady();
    slosh(axes[0],-axes[1],axes[2],now,2.5);
  }
  function slosh(x,y,z,now,threshold){
    const strength=Math.hypot(x,y,z);
    if(strength<threshold||now-lastShake<130)return;
    lastShake=now;
    const [sx,sy]=screenVector(x,y);
    const side=Math.abs(sx)>.6?Math.sign(sx):(Math.sin(now*.01)>0?1:-1);
    windowDriftX=clamp(windowDriftX+side*Math.min(.85,strength/10),1);
    windowDriftY=clamp(windowDriftY+sy/12,1);
    impulse(side>0?.74:.26,clamp(sx/10,1)*.28,clamp(sy/10,1)*.23,Math.min(720,190+strength*55));
  }
  function impulse(at,dx,dy,wave){
    splash(at,wave);
    for(const item of [...fish,...bubbles]){const weight=1/(1+Math.abs(item.x-at)*3);item.vx+=dx*weight;item.vy+=dy*weight;}
  }
  function setMotion(on){
    clearTimeout(sensorTimer);
    motion=on;seen=false;firstBeta=null;tiltX=tiltY=0;
    gravity=previousTilt=null;lastMotion=lastShake=-Infinity;
    if(on){window.addEventListener('deviceorientation',orient);window.addEventListener('devicemotion',shake);}
    else{window.removeEventListener('deviceorientation',orient);window.removeEventListener('devicemotion',shake);}
    button.textContent=on?'Turn off phone motion':'Enable phone motion'; button.setAttribute('aria-pressed',String(on));
  }
  button.addEventListener('click',async()=>{
    if(pending)return;
    if(motion){setMotion(false);hint.textContent='Drag the water to stir it.';return;}
    pending=true;
    try {
      if(!isSecureContext)throw Error('HTTPS required');
      const permission=[window.DeviceMotionEvent,window.DeviceOrientationEvent]
        .find(type=>typeof type?.requestPermission==='function');
      if(permission&&await permission.requestPermission()!=='granted')throw Error('Motion unavailable');
      if(reduce.matches||gate.classList.contains('dismissed'))return;
      setMotion(true);hint.textContent='Waiting for phone motion. Try tilting gently.';
      sensorTimer=setTimeout(()=>{if(motion&&!seen){setMotion(false);hint.textContent='No motion detected. Try Safari or Chrome, or drag the water.';}},3500);
    }catch{hint.textContent='Motion access is unavailable here. Try Safari or Chrome, or drag the water.';}
    finally{pending=false;}
  });
  function supportsTilt(){
    button.hidden=reduce.matches||!(coarse.matches||navigator.maxTouchPoints>0)||!(window.DeviceOrientationEvent||window.DeviceMotionEvent);
    if(!motion&&!button.hidden)hint.textContent='Enable phone motion to tilt or shake the water.';
  }
  function isOpen(){return !gate.classList.contains('dismissed')&&!document.getElementById('fishGame').open&&!document.hidden;}
  gate.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||reduce.matches)return;
    drag=e.pointerId;lastPointer={x:e.clientX,y:e.clientY};gate.setPointerCapture(e.pointerId);splash(e.clientX/w,260);
  });
  gate.addEventListener('pointermove',e=>{
    if(reduce.matches||!isOpen())return;
    if(drag===e.pointerId&&lastPointer){
      const dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y;
      impulse(e.clientX/w,clamp(dx/420,.09),clamp(dy/420,.09),clamp(dy*8+Math.abs(dx)*2,210));
      lastPointer={x:e.clientX,y:e.clientY};
    } else if(e.pointerType==='mouse'&&!motion){tiltX=clamp((e.clientX/w-.5)*1.4,1);tiltY=clamp((e.clientY/h-.5),1);}
  });
  gate.addEventListener('pointerleave',()=>{if(!motion)tiltX=tiltY=0;});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])gate.addEventListener(event,e=>{if(drag===e.pointerId){drag=null;lastPointer=null;}});
  function resize(){const rect=gate.getBoundingClientRect();w=Math.max(1,rect.width);h=Math.max(1,rect.height);dpr=Math.min(1.6,devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);paint();}
  function paint(){
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const sky=ctx.createLinearGradient(0,0,w,h*.35);sky.addColorStop(0,'#040b20');sky.addColorStop(.52,'#0a214b');sky.addColorStop(1,'#020615');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    ctx.save();
    ctx.translate(w*.5-driftX*w*.035,h*.5-driftY*h*.04);
    ctx.scale(1.1,1.1);ctx.translate(-w*.5,-h*.5);
    const base=h*.2, slope=driftX*h*.11;
    const level=i=>base+(i/(surface.length-1)-.5)*slope+surface[i].y;
    const path=new Path2D();path.moveTo(0,level(0));surface.forEach((_,i)=>path.lineTo(i/(surface.length-1)*w,level(i)));
    path.lineTo(w,h);path.lineTo(0,h);path.closePath();
    const water=ctx.createLinearGradient(w*.18,base,w*.63,h);water.addColorStop(0,'#104b96');water.addColorStop(.24,'#0a2a65');water.addColorStop(.65,'#071634');water.addColorStop(1,'#020713');
    ctx.fillStyle=water;ctx.fill(path);ctx.save();ctx.clip(path);
    for(let i=0;i<4;i++){
      const offset=driftX*w*.12+Math.sin(time*.47+i)*w*.028;
      const x=w*(-.24+i*.38)+offset, end=w*(.12+i*.38)+offset;
      const shine=ctx.createLinearGradient(x,base,end,h*.96);
      shine.addColorStop(0,'#479aff00');shine.addColorStop(.2,'#418bff16');shine.addColorStop(.45,'#7ed3ff21');shine.addColorStop(.68,'#2369e220');shine.addColorStop(1,'#215dff00');
      ctx.beginPath();ctx.moveTo(x,h*.03);ctx.bezierCurveTo(x+w*.56,h*.32,x-w*.13,h*.63,end,h*1.04);
      ctx.bezierCurveTo(x-w*.25,h*.68,x+w*.43,h*.36,x-w*.12,h*.04);ctx.closePath();ctx.fillStyle=shine;ctx.fill();
    }
    for(const b of bubbles){ctx.beginPath();ctx.arc(b.x*w,b.y*h,b.r,0,Math.PI*2);ctx.strokeStyle='#b3efff58';ctx.lineWidth=1;ctx.stroke();}
    for(const f of fish){
      const size=(Math.min(w,h)*.105+20)*f.z;
      ctx.save();ctx.translate(f.x*w,f.y*h);ctx.scale(f.dir*size,size);ctx.globalAlpha=.26+f.z*.56;
      const skin=ctx.createLinearGradient(0,-.24,0,.19);skin.addColorStop(0,'#91d3ff');skin.addColorStop(.21,'#377bc1');skin.addColorStop(.55,'#123c74');skin.addColorStop(.89,'#2c78aa');skin.addColorStop(1,'#0a2448');ctx.fillStyle=skin;
      const tail=Math.sin(f.phase+time*5)*.045;
      ctx.beginPath();ctx.moveTo(-.34,-.013);ctx.bezierCurveTo(-.19,-.12,-.02,-.19,.12,-.15);ctx.quadraticCurveTo(.36,-.13,.5,-.015);ctx.bezierCurveTo(.35,.095,.01,.16,-.34,.04);ctx.quadraticCurveTo(-.5,.06,-.65,.21+tail);ctx.quadraticCurveTo(-.57,0,-.65,-.19+tail);ctx.quadraticCurveTo(-.49,-.085,-.34,-.013);ctx.fill();
      ctx.beginPath();ctx.moveTo(-.25,-.036);ctx.quadraticCurveTo(.06,-.16,.41,-.04);ctx.lineWidth=.008;ctx.strokeStyle='#9ed8ff7a';ctx.stroke();
      ctx.beginPath();ctx.arc(.34,-.035,.016,0,Math.PI*2);ctx.fillStyle='#071323';ctx.fill();ctx.restore();
    }
    ctx.restore();
    const edge=ctx.createLinearGradient(0,0,w,0);edge.addColorStop(0,'#235f9d44');edge.addColorStop(.29,'#70caff8f');edge.addColorStop(.57,'#b2e5ffc4');edge.addColorStop(.73,'#6f9dff78');edge.addColorStop(1,'#3667a043');
    for(const [dy,width,alpha] of [[4,13,.16],[2,5,.35],[0,1.5,1]]){ctx.beginPath();surface.forEach((_,i)=>ctx.lineTo(i/(surface.length-1)*w,level(i)+dy));ctx.globalAlpha=alpha;ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke();}ctx.globalAlpha=1;
    const shade=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.max(w,h)*.63);shade.addColorStop(0,'#020b24a6');shade.addColorStop(1,'#02132621');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);ctx.restore();
  }
  function tick(now){
    frame=0;if(!isOpen()||reduce.matches)return;
    const dt=last?Math.min((now-last)/1000,.03):.016;last=now;time+=dt;
    const nextX=window.screenX,nextY=window.screenY;
    const dx=nextX-windowX,dy=nextY-windowY;windowX=nextX;windowY=nextY;
    if(Number.isFinite(dx)&&Number.isFinite(dy)&&(Math.abs(dx)+Math.abs(dy)>0)){
      windowDriftX=clamp(windowDriftX+dx/52,1);
      windowDriftY=clamp(windowDriftY+dy/52,1);
      impulse(dx>=0?.72:.28,clamp(-dx/360,.18),clamp(-dy/390,.15),clamp(dy*4+Math.abs(dx)*3,270));
    }
    windowDriftX*=Math.exp(-2.4*dt);windowDriftY*=Math.exp(-2.4*dt);
    driftX+=(clamp(tiltX+windowDriftX,1)-driftX)*Math.min(1,dt*6);
    driftY+=(clamp(tiltY+windowDriftY,1)-driftY)*Math.min(1,dt*6);
    for(let i=0;i<surface.length;i++){
      const p=surface[i];const neighbors=(surface[i-1]?.y??p.y)+(surface[i+1]?.y??p.y)-2*p.y;
      p.v+=(neighbors*400-p.y*28+Math.sin(time*1.4+i*.38)*17)*dt;p.v*=Math.exp(-2.9*dt);
    }
    for(const p of surface)p.y=clamp(p.y+p.v*dt,h*.14);
    const dragFactor=Math.exp(-1.9*dt);
    for(const f of fish){
      f.vx=(f.vx+(driftX*.14+f.dir*.045)*dt)*dragFactor;f.vy=(f.vy+(driftY*.18+Math.sin(time+f.phase)*.02)*dt)*dragFactor;
      f.x+=f.vx*dt;f.y+=f.vy*dt;
      if(f.x<-.08||f.x>1.08){f.x=f.x<0?-.08:1.08;f.vx*=-.45;f.dir=f.x<0?1:-1;}
      if(f.y<.27||f.y>.97){f.y=Math.max(.27,Math.min(.97,f.y));f.vy*=-.52;}
    }
    for(const b of bubbles){
      b.vx=(b.vx+driftX*.12*dt)*dragFactor;b.vy=(b.vy+(driftY*.075-.12)*dt)*dragFactor;
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(b.y<.2){b.y=1.02;b.vy=0;}else if(b.y>1.08){b.y=1.08;b.vy=-Math.abs(b.vy);}
      if(b.x<-.01||b.x>1.01){b.x=Math.max(0,Math.min(1,b.x));b.vx*=-.48;}
    }
    paint();frame=requestAnimationFrame(tick);
  }
  function sync(){
    if(isOpen()&&!reduce.matches){if(!frame){last=0;windowX=window.screenX;windowY=window.screenY;windowDriftX=windowDriftY=0;frame=requestAnimationFrame(tick);}}
    else{cancelAnimationFrame(frame);frame=0;if(reduce.matches){tiltX=tiltY=driftX=driftY=0;surface.forEach(p=>{p.y=p.v=0;});paint();}}
  }
  resize();supportsTilt();sync();
  new ResizeObserver(resize).observe(gate);
  const observation=new MutationObserver(sync);observation.observe(gate,{attributes:true,attributeFilter:['class']});observation.observe(document.getElementById('fishGame'),{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',()=>{if(reduce.matches){setMotion(false);hint.textContent='Aquarium motion is off.';}else hint.textContent='Drag the water to stir it.';supportsTilt();sync();});
  coarse.addEventListener('change',supportsTilt);
  if(reduce.matches)hint.textContent='Aquarium motion is off.';
})();

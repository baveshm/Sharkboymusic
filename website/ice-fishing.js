(() => {
  const $ = id => document.getElementById(id);
  const dialog = $('fishGame'), canvas = $('fishCanvas'), launch = $('fishLaunch');
  const cover = $('fishCover'), start = $('fishStart'), status = $('fishStatus'), score = $('fishScore');
  const ctx = canvas.getContext('2d');
  if (!ctx || !dialog.showModal) { launch.hidden = true; return; }
  const playerX = 350, ice = 104, lakeBottom = 417;
  const roundSeconds = 90, bossLane = 267;
  const timer = $('fishTimer');
  const instructions = $('fishSummary').textContent;
  let frame = 0, last = 0, age = 0, spawnIn = 0, wave = 0, depth = 180, desired = 180;
  let fish = 0, bait = 3, hooked = '', entities = [], active = false, finale = false, landedShark = false;
  const keys = new Set();
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  function oval(x,y,rx,ry,color,outline) {
    ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fillStyle=color; ctx.fill();
    if(outline){ ctx.strokeStyle=outline; ctx.lineWidth=2; ctx.stroke(); }
  }
  function polygon(color,...p) {
    ctx.beginPath(); ctx.moveTo(...p[0]); p.slice(1).forEach(point=>ctx.lineTo(...point)); ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  }
  function sprite(kind,x,y,dir=1,t=0) {
    ctx.save(); ctx.translate(x,y); ctx.scale(dir,1);
    if(kind==='jelly') {
      for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*6,4);ctx.quadraticCurveTo(i*6+Math.sin(t*4+i)*6,17,i*6,25);ctx.strokeStyle='#ffc3f1';ctx.lineWidth=2;ctx.stroke();}
      const bell=ctx.createLinearGradient(0,-14,0,12);bell.addColorStop(0,'#dccfff');bell.addColorStop(.4,'#a493d2');bell.addColorStop(1,'#4a518f');oval(0,-2,19,11,bell);
    } else if(kind==='crab') {
      for(const side of [-1,1]){oval(side*19,-5,9,7,'#fa844c');polygon('#ab423a',[side*20,-4],[side*25,-11],[side*28,-7]);for(let j=0;j<3;j++)oval(side*(11+j*4),6+j*3,5,2,'#a93d3b');}
      oval(0,2,16,10,'#b46468');oval(-6,-6,2,2,'#f1b8ab');oval(6,-6,2,2,'#f1b8ab');
    } else if(kind==='boot') {
      polygon('#473c50',[-13,-19],[4,-19],[4,1],[18,5],[21,14],[-16,14],[-17,5]);polygon('#e09a52',[-16,10],[21,10],[20,16],[-16,16]);
    } else {
      const big=kind==='boss', shark=big||kind==='shark', size=big?3.4:shark?1.65:1;
      ctx.scale(size,size); const color=big?'#385b8b':shark?'#527fa9':'#c7954c';
      const skin=ctx.createLinearGradient(0,-13,0,13);skin.addColorStop(0,shark?'#96c4e8':'#f8d692');skin.addColorStop(.32,color);skin.addColorStop(.73,shark?'#345c8b':'#7c5127');skin.addColorStop(1,color);
      ctx.beginPath();ctx.moveTo(-18,-2);ctx.quadraticCurveTo(1,-23,23,-2);ctx.bezierCurveTo(24,7,5,17,-18,4);ctx.lineTo(-36,11);ctx.quadraticCurveTo(-28,0,-36,-13+Math.sin(t*7)*3);ctx.closePath();ctx.fillStyle=skin;ctx.fill();
      polygon(shark?'#6f9bbb':'#b1874e',[-9,-7],[0,shark?-23:-15],[7,-9]);
      ctx.beginPath();ctx.moveTo(-11,2);ctx.quadraticCurveTo(4,8,20,2);ctx.strokeStyle=shark?'#a5cff17a':'#ffe4af92';ctx.lineWidth=1;ctx.stroke();
      oval(15,-3,2.2,2.2,'#101e31');oval(15.6,-3.7,.7,.7,'#d5eaff');
    }
    ctx.restore();
  }
  function draw() {
    ctx.setTransform(canvas.width/700,0,0,canvas.height/440,0,0);
    const sky=ctx.createLinearGradient(0,0,0,110);sky.addColorStop(0,'#030919');sky.addColorStop(1,'#122b53');ctx.fillStyle=sky;ctx.fillRect(0,0,700,110);
    const water=ctx.createLinearGradient(80,ice,530,440);water.addColorStop(0,'#164579');water.addColorStop(.43,'#0c2b55');water.addColorStop(1,'#040e24');ctx.fillStyle=water;ctx.fillRect(0,ice,700,440-ice);
    const light=ctx.createRadialGradient(350,106,12,350,138,290);light.addColorStop(0,'#6ecbff38');light.addColorStop(1,'#5799eb00');ctx.fillStyle=light;ctx.fillRect(0,ice,700,440-ice);
    polygon('#182e50',[0,75],[111,32],[177,55],[290,86],[0,99]);polygon('#152d56',[434,96],[565,33],[700,69],[700,108]);
    for(let i=0;i<23;i++)oval((i*127+41)%700,128+(i*47)%278,.6+i%3*.42,.6+i%3*.42,'#addef649');
    const shelf=ctx.createLinearGradient(0,78,0,125);shelf.addColorStop(0,'#779fc4');shelf.addColorStop(.38,'#42658a');shelf.addColorStop(1,'#1a3a62');
    polygon(shelf,[0,81],[310,76],[331,101],[319,117],[0,121]);polygon(shelf,[374,86],[700,76],[700,119],[386,117],[369,104]);
    ctx.beginPath();ctx.moveTo(0,83);ctx.lineTo(309,78);ctx.lineTo(330,100);ctx.moveTo(375,88);ctx.lineTo(700,77);ctx.lineWidth=1.3;ctx.strokeStyle='#b9e5ff9e';ctx.stroke();
    // A rim-lit angler silhouette keeps the rod readable without a cartoon face.
    const coat=ctx.createLinearGradient(232,56,270,56);coat.addColorStop(0,'#071228');coat.addColorStop(1,'#29486b');
    oval(254,52,19,30,coat);oval(256,27,15,15,coat);polygon(coat,[250,45],[270,42],[284,58],[282,63],[269,59],[257,63]);
    ctx.beginPath();ctx.moveTo(248,16);ctx.quadraticCurveTo(268,10,271,30);ctx.strokeStyle='#83adde77';ctx.lineWidth=1.1;ctx.stroke();
    ctx.fillStyle='#263b59';ctx.fillRect(218,67,20,15);oval(228,67,10,3,'#617f9a');
    if(active&&finale&&hooked!=='boss'){
      ctx.setLineDash([4,7]);ctx.beginPath();ctx.moveTo(0,bossLane);ctx.lineTo(700,bossLane);ctx.strokeStyle='#a6dafa65';ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);
    }
    ctx.beginPath();ctx.moveTo(275,58);ctx.quadraticCurveTo(308,21,playerX,44);ctx.strokeStyle='#9cb9d3';ctx.lineWidth=2;ctx.stroke();
    if (bait>0) {
      ctx.beginPath();ctx.moveTo(playerX,44);ctx.lineTo(playerX,depth);ctx.strokeStyle='#f5fcff';ctx.lineWidth=1.5;ctx.stroke();
      if(hooked) sprite(hooked,playerX+13,depth,1,age);
      else {ctx.beginPath();ctx.moveTo(playerX,depth-6);ctx.bezierCurveTo(playerX-4,depth+10,playerX+12,depth+9,playerX+9,depth+1);ctx.strokeStyle='#172e47';ctx.lineWidth=2;ctx.stroke();oval(playerX+3,depth+3,5,3,'#f28787');}
    }
    entities.forEach(e=>sprite(e.kind,e.x,e.y,e.dir,age));
  }
  function updateScore(){score.textContent=`Fish: ${fish} · Bait: ${bait}`;}
  function updateTimer(){
    const remaining=Math.max(0,Math.ceil(roundSeconds-age));
    const next=finale?'Shark round':`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;
    if(timer.textContent!==next)timer.textContent=next;
  }
  function bank() {
    if (!active || !hooked || depth>=ice) return;
    if(hooked==='boss') {landedShark=true;hooked='';return finish('You caught the shark!');}
    fish++; hooked=''; updateScore();
    status.textContent=finale?'Fish banked. Hook another one to bait the shark.':'Fish in the bucket. Cast again.';
  }
  function finish(message) {
    active=false; stopFrame(); cover.hidden=false; $('fishSummary').textContent=`${message} Fish caught: ${fish}.${landedShark?' Shark bonus: 100 points.':''}`;
    timer.textContent='Round over';
    start.textContent='Fish again'; status.textContent='Round complete.'; start.focus({preventScroll:true});
  }
  function lose(kind){
    bait--;hooked='';updateScore();
    status.textContent=({jelly:'A jellyfish shocked the line.',crab:'A crab snipped the line.',shark:'A shark took the bait.',boot:'Your line snagged a boot.'})[kind];
    depth=desired=82;
    if(!bait){bait=1;updateScore();status.textContent+=' Spare bait loaded.';}
  }
  function spawn(kind, dir) {
    const lanes=[167,221,276,329,373];
    entities.push({kind,dir,x:dir>0?-58:830,y:kind==='boss'?bossLane:finale?221:lanes[(wave*7+4)%lanes.length],speed:kind==='boss'?62:kind==='yellow'?106+Math.min(fish,35):135});
  }
  function loop(now) {
    frame=0;
    if(!dialog.open || !active || document.hidden)return;
    // Keep input responsive: no animation callback while idle and cap the
    // canvas rendering work at roughly 30fps without changing the timer.
    if(last && now-last<30){frame=requestAnimationFrame(loop);return;}
    const elapsed=last?Math.max(0,(now-last)/1000):0;
    const dt=Math.min(.035,elapsed); last=now;
    if(active){
      if(!document.hidden)age+=elapsed;
      if(!finale&&age>=roundSeconds){
        finale=true;
        entities=entities.filter(e=>e.kind==='yellow');
        spawn('boss',-1);
        spawnIn=0;
        status.textContent='Shark incoming! Hold a yellow fish in the marked depth.';
      }
      updateTimer();
      if(keys.has('ArrowUp')) desired-=310*dt;
      if(keys.has('ArrowDown')) desired+=310*dt;
      desired=clamp(desired,63,lakeBottom);
      depth+=(desired-depth)*Math.min(1,25*dt);
      spawnIn-=dt;
      if(spawnIn<=0 && hooked!=='boss'){
        wave++;
        const hazard=finale||fish<3?null:['jelly','boot','crab','shark'][Math.floor(wave/4)%4];
        spawn(hazard&&wave%4===0?hazard:'yellow',finale?1:wave%3===0?-1:1);
        spawnIn=finale?1.9:Math.max(.86,1.55-fish*.009);
      }
      for(const e of entities){
        e.x+=e.dir*e.speed*dt;
        if(e.kind==='boss'){
          if(e.x < -130){e.done=true;finish('The shark got away.');break;}
          if(hooked==='yellow'&&depth>=ice&&Math.abs(e.x+e.dir*68-playerX)<50&&Math.abs(e.y-depth)<33){hooked='boss';e.done=true;status.textContent='Shark on! Reel above the ice and bank it to win.';}
          continue;
        }
        if(e.done || Math.abs(e.x-playerX)>25 || depth<ice)continue;
        if(e.kind==='yellow' && !hooked && Math.abs(e.y-depth)<16){hooked='yellow';e.done=true;status.textContent=finale?'Fish on! Keep it underwater at the marked depth.':'Fish on! Lift above the ice and bank it.';}
        if(e.kind!=='yellow' && e.y>=ice && e.y<depth+(e.kind==='jelly'?13:7) && (e.kind!=='boot'||Math.abs(e.y-depth)<16)){e.done=true;lose(e.kind);}
      }
      entities=entities.filter(e=>!e.done&&(e.kind==='boss'||(e.x>=-70&&e.x<=840)));
    }
    draw();
    if(active && dialog.open && !document.hidden) frame=requestAnimationFrame(loop);
  }
  function stopFrame(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
  function startFrame(){if(!frame && active && dialog.open && !document.hidden){last=0;frame=requestAnimationFrame(loop);}}
  function resize(){
    if(!dialog.open)return;
    const r=canvas.getBoundingClientRect();
    if(!r.width || !r.height)return;
    const d=Math.min(devicePixelRatio||1,1.25,1000/r.width,640/r.height);
    const width=Math.round(r.width*d), height=Math.round(r.height*d);
    if(canvas.width===width && canvas.height===height)return;
    canvas.width=width;canvas.height=height;draw();
  }
  function reset(){stopFrame();fish=0;bait=3;hooked='';entities=[];active=true;finale=landedShark=false;age=0;last=0;wave=0;spawnIn=.15;depth=desired=221;keys.clear();updateScore();updateTimer();cover.hidden=true;status.textContent='Line in the water.';canvas.focus({preventScroll:true});draw();startFrame();}
  let pointer=null;
  function aim(e){const r=canvas.getBoundingClientRect();desired=clamp((e.clientY-r.top)/r.height*440,63,lakeBottom);}
  canvas.addEventListener('pointerdown',e=>{ if(!active)return;pointer=e.pointerId;canvas.setPointerCapture(pointer);aim(e); });
  canvas.addEventListener('pointermove',e=>{if(active&&(e.pointerType==='mouse'||pointer===e.pointerId))aim(e);});
  canvas.addEventListener('pointerup',e=>{ if(pointer!==e.pointerId)return;pointer=null;if(desired<ice&&depth<ice)bank(); });
  canvas.addEventListener('pointercancel',()=>{pointer=null;});
  canvas.addEventListener('keydown',e=>{if(!active)return;if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();keys.add(e.key);}else if(e.code==='Space'){e.preventDefault();bank();}});
  window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',()=>keys.clear());
  document.addEventListener('visibilitychange',()=>{keys.clear();if(document.hidden)stopFrame();else startFrame();});
  function cleanupGame(){
    stopFrame();active=false;keys.clear();
    if(pointer!==null && canvas.hasPointerCapture?.(pointer))canvas.releasePointerCapture(pointer);
    pointer=null;
  }
  function closeGame(){
    cleanupGame();
    if(dialog.open)dialog.close();
  }
  launch.addEventListener('click',()=>{
    if(dialog.open)return;
    cleanupGame();dialog.showModal();entities=[];depth=desired=180;bait=3;fish=0;hooked='';age=0;finale=landedShark=false;updateScore();updateTimer();cover.hidden=false;start.textContent='Cast your line';$('fishSummary').textContent=instructions;status.textContent='The lake is ready.';resize();draw();
  });
  start.addEventListener('click',reset);$('fishBank').addEventListener('click',bank);
  $('fishExit').addEventListener('click',closeGame);
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeGame();});
  dialog.addEventListener('close',()=>{if(dialog.open)return;cleanupGame();launch.focus({preventScroll:true});});
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize',resize,{passive:true});
})();

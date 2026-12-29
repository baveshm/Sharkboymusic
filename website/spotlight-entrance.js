(() => {
  const gate = document.getElementById('introSoundGate');
  const canvas = document.getElementById('introAquarium');
  const enter = document.getElementById('introEnterSound');
  const game = document.getElementById('fishGame');
  if (!gate || !canvas || !enter) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(pointer: fine)');
  const rings = [];
  let w = 0, h = 0, raf = 0, moveRaf = 0, lastX = 0, lastY = 0, lastRing = -Infinity, pending = null;
  const open = () => !gate.classList.contains('dismissed') && !document.hidden && !game?.open;
  const set = (key, value) => gate.style.setProperty(key, value);
  const reset = () => {
    set('--sx','72%'); set('--sy','34%'); set('--px','0px'); set('--py','0px'); set('--glow','.65');
  };
  function size() {
    const r = gate.getBoundingClientRect(); w = r.width; h = r.height;
    if (!ctx || !w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.round(w*dpr), height = Math.round(h*dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width; canvas.height = height;
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    if (moveRaf) cancelAnimationFrame(moveRaf);
    raf = moveRaf = 0; pending = null; rings.length = 0;
    ctx?.clearRect(0,0,w,h);
    reset();
  }
  function addRing(x,y,now,strength=.8) {
    if (!ctx || reduce.matches || !open()) return;
    if (rings.length >= 9) rings.shift();
    rings.push({x,y,birth:now,strength});
    lastRing=now; lastX=x; lastY=y;
    if (!raf) raf=requestAnimationFrame(draw);
  }
  function draw(now) {
    raf=0;
    if (!ctx || !open() || reduce.matches) {stop();return;}
    ctx.clearRect(0,0,w,h);
    for (let i=rings.length-1;i>=0;i--) {
      const r=rings[i], p=Math.max(0,(now-r.birth)/1050);
      if (p>=1) {rings.splice(i,1);continue;}
      const radius=7+p*75, alpha=Math.sin(Math.PI*p)*.13*r.strength;
      ctx.beginPath();ctx.ellipse(r.x,r.y,radius,radius*.56,-.15,0,Math.PI*2);
      ctx.lineWidth=1.15;ctx.strokeStyle='rgba(141,194,255,'+alpha+')';ctx.stroke();
      ctx.beginPath();ctx.ellipse(r.x,r.y,radius*.81,radius*.455,-.15,0,Math.PI*2);
      ctx.lineWidth=.75;ctx.strokeStyle='rgba(214,236,255,'+(alpha*.48)+')';ctx.stroke();
    }
    if(rings.length) raf=requestAnimationFrame(draw);
  }
  function move(event) {
    if (!open() || reduce.matches || !w || !h) return;
    if (event.pointerType==='touch' && event.buttons===0) return;
    pending=event;
    if (moveRaf) return;
    moveRaf=requestAnimationFrame(now=>{
      moveRaf=0;
      if (!pending || !open() || reduce.matches) return;
      const rect=gate.getBoundingClientRect(), x=pending.clientX-rect.left, y=pending.clientY-rect.top;
      set('--sx',Math.max(0,Math.min(w,x))+'px');set('--sy',Math.max(0,Math.min(h,y))+'px');set('--glow','.95');
      if (fine.matches) {
        set('--px',((x/w)-.5)*32+'px');set('--py',((y/h)-.5)*25+'px');
      }
      if(now-lastRing>95&&Math.hypot(x-lastX,y-lastY)>22) addRing(x,y,now);
    });
  }
  gate.addEventListener('pointermove',move,{passive:true});
  gate.addEventListener('pointerdown',event=>{
    if (!open() || reduce.matches || event.target.closest('button')) return;
    const r=gate.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;
    set('--sx',x+'px');set('--sy',y+'px');addRing(x,y,performance.now(),1.4);
  },{passive:true});
  gate.addEventListener('pointerleave',reset,{passive:true});
  gate.addEventListener('pointerup',event=>{if(event.pointerType==='touch')reset()},{passive:true});
  gate.addEventListener('pointercancel',reset,{passive:true});
  enter.addEventListener('click',()=>{if(!reduce.matches) gate.classList.add('spotlight-entering')});
  const sync=()=>{
    if (!open() || reduce.matches) stop();
    else {
      // Avoid writing the class attribute when it is already absent:
      // the observer watches this very attribute, so an unconditional remove
      // can feed an endless mutation loop when the fishing dialog closes.
      if (gate.classList.contains('spotlight-entering')) gate.classList.remove('spotlight-entering');
      size();
    }
  };
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(gate);
  else window.addEventListener('resize',size,{passive:true});
  if ('MutationObserver' in window) {
    const observer=new MutationObserver(sync);
    observer.observe(gate,{attributes:true,attributeFilter:['class']});
    if(game)observer.observe(game,{attributes:true,attributeFilter:['open']});
  }
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener?.('change',sync);
  size();
})();

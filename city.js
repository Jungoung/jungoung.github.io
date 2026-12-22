// UI and camera state stay on the main thread. The worker builds and
// draws the city, with a synchronous fallback for local files and older browsers.
(() => {
  let canvas=$("canvas"),worker,draw,busy=false,localMobile,loadFailed=false;
  const art=$(".art"),opening=$(".opening"),papers=$("#papers");
  const {min,max,abs}=Math;
  const clamp=x=>min(1,max(0,x));
  let w,h,compact,ratio,progress=0;
  let dock=0,skylineHeight=0,shownTrim=0,rise=0,zoom=1;
  let paperEntry=0;
  const smooth=t=>t*t*(3-2*t);
  let mx=0,my=0,tx=0,ty=0,sec=0,prev=0,dirty=true,inView=false;
  let pending=0;
  // Count the complete round trip, including the worker queue. A slow device
  // stays on the lower rate until there is headroom for several frames.
  let frameStart=null,cost=0,ceiling=30,activeUntil=0;
  function finishMobileFrame(){
    if(frameStart===null)return;
    const ms=performance.now()-frameStart;
    frameStart=null;
    if(!compact || document.hidden || !inView)return;
    cost=cost ? cost*.88+min(ms,50)*.12 : min(ms,30);
    if(cost>22)ceiling=20;
    else if(cost<9)ceiling=60;
    else if((cost<16 && ceiling===20) || (cost>12 && ceiling===60))ceiling=30;
  }
  function schedule(){
    if(inView && !document.hidden && !busy && !pending)pending=requestAnimationFrame(loop);
  }
  function refresh(){dirty=true;schedule();}
  function visibility(){
    if(document.hidden || !inView){
      cancelAnimationFrame(pending);
      pending=0;
      frameStart=null;
    }else refresh();
  }
  // Travel with the introduction, then settle behind the paper at full size.
  // Only the next section reduces the skyline to its reading height.
  function updateDock(resized=false){
    let next=0,entry=0,offset=0,scale=1;
    if(compact){
      const {top,bottom}=papers.getBoundingClientRect();
      const viewport=innerHeight;
      const artHeight=h/ratio;
      const travel=clamp(1-top/viewport);
      // Research begins where it meets the full skyline, below the paper.
      const available=max(1,viewport-artHeight);
      const start=min(available,bottom-top);
      next=smooth(clamp((start-bottom)/(start*.92)));
      if(!reduced.matches){
        // Pitch is eased by the renderer. Arrive overhead at the Papers anchor.
        entry=clamp((travel-.26)/.74);
        const approach=smooth(clamp((travel-.20)/.60));
        const settle=smooth(clamp((travel-.64)/.36));
        offset=viewport*travel*(1-approach);
        scale+=min(1,available/artHeight)*(.36*approach-.24*settle)*(1-next);
      }
    }
    if(offset!==rise){
      rise=offset;
      art.style.setProperty('--rise',rise+'px');
    }
    if(scale!==zoom){
      zoom=scale;
      art.style.setProperty('--zoom',zoom);
    }
    if(next===dock && entry===paperEntry && !resized)return;
    paperEntry=entry;
    dock=next;
    // Don't bypass the frame budget on every touch event. Paused scenes
    // still need a single fresh frame when the user changes viewpoint.
    if(resized || !playing)refresh();
    else activeUntil=performance.now()+160;
  }
  // Apply the clip for the finished frame, even if scrolling has moved on.
  function showFrame(trim){
    if(trim===shownTrim || trim==null)return;
    shownTrim=trim;
    if(trim)art.style.setProperty('--trim',trim+'px');
    else art.style.removeProperty('--trim');
  }
  function resize(){
    const bounds=art.getBoundingClientRect();
    if(!bounds.width || !bounds.height)return;
    compact=matchMedia('(max-width:760px)').matches;
    ratio=min(1.65,1850/bounds.width,max(devicePixelRatio,1.25));
    w=Math.round(bounds.width*ratio);
    h=Math.round(bounds.height*ratio);
    if(compact){
      skylineHeight=Math.round(parseFloat(getComputedStyle(root).scrollPaddingBottom)*ratio);
    }else showFrame(0);
    updateDock(true);
  }
  function fallback(){
    if(worker)worker.terminate();
    worker=null;busy=false;frameStart=null;
    const replacement=canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    canvas=replacement;
    refresh();
  }
  if(location.protocol!=="file:" && canvas.transferControlToOffscreen && window.Worker){
    try{
      worker=new Worker("city-render.js?v=skyline8");
      worker.onerror=fallback;
      worker.onmessage=({data})=>{
        finishMobileFrame();
        if(compact)showFrame(data);
        busy=false;
        if(playing || dirty)schedule();
      };
      const surface=canvas.transferControlToOffscreen();
      worker.postMessage({canvas:surface},[surface]);
    }catch{fallback();}
  }
  // Local files and browsers without OffscreenCanvas use the same two scenes.
  function localDraw(state){
    const mobile=state.small && !loadFailed;
    if(mobile && typeof mobileRenderer==="undefined"){
      const script=document.createElement("script");
      busy=true;
      script.src="mobile-city.js?v=skyline8";
      script.onload=()=>{busy=false;refresh();};
      script.onerror=()=>{busy=false;loadFailed=true;refresh();};
      document.head.append(script);
      return;
    }
    if(localMobile!==mobile){
      localMobile=mobile;
      draw=mobile?mobileRenderer(canvas):cityRenderer(canvas);
    }
    if(state.small)frameStart=performance.now();
    draw(state);
    finishMobileFrame();
    if(state.small)showFrame(state.crop/state.ratio);
  }
  resize();
  new ResizeObserver(resize).observe(art);
  // The pinned height can change even if the full canvas stays the same size.
  addEventListener('resize',()=>{if(compact)resize();});
  new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;visibility();}).observe(art);
  document.addEventListener('visibilitychange',visibility);
  $('#motion').addEventListener('click',refresh);
  $('#theme').addEventListener('click',refresh);
  reduced.addEventListener('change',()=>updateDock(true));
  // Keep the drawing free of labels. The interests in the biography
  // briefly change the camera; normal scrolling takes over again.
  const topics=[...document.querySelectorAll('[data-view]')];
  let preview='', chosen='', selectedAt=0;
  function choose(view){
    chosen=view;
    if(!playing)progress=view==='overhead'?1:0;
    selectedAt=scrollY;
    topics.forEach(item=>item.setAttribute('aria-pressed',item.dataset.view===chosen));
    refresh();
  }
  for(const topic of topics){
    topic.onpointerenter=e=>{
      if(e.pointerType==='mouse' && !chosen)preview=topic.dataset.view;
    };
    topic.onpointerleave=()=>{preview='';};
    topic.onclick=()=>{
      preview='';
      choose(chosen===topic.dataset.view?'':topic.dataset.view);
    };
  }
  addEventListener('scroll',()=>{
    preview='';
    if(compact)updateDock();
    if(chosen && Math.abs(scrollY-selectedAt)>60)choose('');
  },{passive:true});
  addEventListener('keydown',e=>{if(e.key==='Escape'){preview='';choose('');}});
  window.addEventListener("pointermove", e=>{
    tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2;
  },{passive:true});
  function loop(now){
    pending=0;
    if(!inView || document.hidden)return;
    const rate=compact?min(ceiling,now<activeUntil?60:30):30;
    const interval=1000/rate;
    if(!dirty && now-prev<interval-.8){schedule();return;}
    const focus=chosen || preview;
    if(playing){
      const dt=min(.08,(now-prev)*.001);
      sec+=dt;
      mx+=(tx-mx)*.08;my+=(ty-my)*.08;
      let target=0;
      if(!compact){
        const bounds=opening.getBoundingClientRect();
        target=clamp(-bounds.top/max(1,bounds.height-art.offsetHeight));
      }
      if(focus)target=focus==='overhead'?1:.18;
      progress+=(target-progress)*(compact?1-Math.exp(-dt*2.5):.095);
      if(abs(target-progress)<.0001)progress=target;
    }
    prev=now;dirty=false;
    const state={w,h,small:compact,ratio,sec,mx,my,progress,dark};
    if(compact){
      state.crop=Math.round((h-skylineHeight)*dock);
      state.skylineHeight=skylineHeight;
      state.dock=dock;
      // The two legs of the camera path are functions of scroll position.
      const approach=focus?0:smooth(paperEntry);
      state.progress=(focus || !paperEntry?progress:paperEntry)*(1-dock)+.1*dock;
      state.flyover=approach*(1-dock);
      state.orbit=2*(approach+dock-1)*state.flyover;
    }
    if(worker){
      busy=true;
      if(compact)frameStart=performance.now();
      worker.postMessage(state);
    }else{
      localDraw(state);
      if(playing)schedule();
    }
  }
})();

// UI and camera state stay on the main thread. The worker builds and
// draws the city, with a synchronous fallback for local files and older browsers.
(() => {
  let canvas=$("canvas"),worker,draw,busy=false,localMobile,loadFailed=false;
  const art=$(".art"),opening=$(".opening"),papers=$("#papers");
  const {min,max,abs}=Math;
  const clamp=x=>min(1,max(0,x));
  let w,h,compact,ratio,progress=0;
  let docked=false,crop=0;
  let mx=0,my=0,tx=0,ty=0,sec=0,prev=0,dirty=true,inView=false;
  let pending=0;
  function schedule(){
    if(inView && !document.hidden && !busy && !pending)pending=requestAnimationFrame(loop);
  }
  function refresh(){dirty=true;schedule();}
  function visibility(){
    if(document.hidden || !inView){
      cancelAnimationFrame(pending);
      pending=0;
    }else refresh();
  }
  // Reuse the full-size canvas when the opening scrolls away. Only the
  // bottom strip is painted while reading the mobile publication list.
  function updateDock(resized=false){
    const next=compact && papers.getBoundingClientRect().top<=32;
    if(next===docked && !resized)return;
    if(compact && docked && !next && !playing)progress=0;
    docked=next;
    art.classList.toggle("docked",docked);
    crop=docked?max(0,h-Math.round(art.getBoundingClientRect().height*ratio)):0;
    refresh();
  }
  function resize(){
    const bounds=canvas.getBoundingClientRect();
    if(!bounds.width || !bounds.height)return;
    compact=innerWidth<=760;
    ratio=min(1.65,1850/bounds.width,max(devicePixelRatio,1.25));
    w=Math.round(bounds.width*ratio);
    h=Math.round(bounds.height*ratio);
    updateDock(true);
  }
  function fallback(){
    if(worker)worker.terminate();
    worker=null;busy=false;
    const replacement=canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    canvas=replacement;
    refresh();
  }
  if(location.protocol!=="file:" && canvas.transferControlToOffscreen && window.Worker){
    try{
      worker=new Worker("city-render.js?v=skyline2");
      worker.onerror=fallback;
      worker.onmessage=()=>{busy=false;if(playing || dirty)schedule();};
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
      script.src="mobile-city.js?v=skyline2";
      script.onload=()=>{busy=false;refresh();};
      script.onerror=()=>{busy=false;loadFailed=true;refresh();};
      document.head.append(script);
      return;
    }
    if(localMobile!==mobile){
      localMobile=mobile;
      draw=mobile?mobileRenderer(canvas):cityRenderer(canvas);
    }
    draw(state);
  }
  resize();
  new ResizeObserver(resize).observe(art);
  // The pinned height can change even if the full canvas stays the same size.
  addEventListener('resize',()=>{if(compact)resize();});
  new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;visibility();}).observe(art);
  document.addEventListener('visibilitychange',visibility);
  $('#motion').addEventListener('click',refresh);
  $('#theme').addEventListener('click',refresh);
  reduced.addEventListener('change',refresh);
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
    const interval=1000/(compact?(docked?15:24):30);
    if(!dirty && now-prev<interval-.8){schedule();return;}
    const focus=chosen || preview;
    if(playing){
      sec+=min(.08,(now-prev)*.001);
      mx+=(tx-mx)*.08;my+=(ty-my)*.08;
      let target;
      if(compact){
        target=docked?1:clamp(1-art.getBoundingClientRect().top/art.offsetHeight);
      }else{
        const bounds=opening.getBoundingClientRect();
        target=clamp(-bounds.top/max(1,bounds.height-art.offsetHeight));
      }
      if(focus)target=focus==='overhead'?1:.18;
      progress+=(target-progress)*.095;
      if(abs(target-progress)<.0001)progress=target;
    }
    prev=now;dirty=false;
    const state={w,h,small:compact,ratio,sec,mx,my,progress,dark};
    if(compact){
      state.crop=crop;
      state.dock=docked?1:0;
      if(docked)state.progress=.1;
    }
    if(worker){
      busy=true;
      worker.postMessage(state);
    }else{
      localDraw(state);
      if(playing)schedule();
    }
  }
})();

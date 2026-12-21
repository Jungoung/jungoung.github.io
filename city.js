// UI and camera state stay on the main thread. The worker builds and
// draws the city, with a synchronous fallback for local files and older browsers.
(() => {
  let canvas=$("canvas"),worker,draw,busy=false,localMobile,loadFailed=false;
  const art=$(".art"),opening=$(".opening");
  const {min,max,abs}=Math;
  const clamp=x=>min(1,max(0,x));
  let w,h,compact,ratio,progress=0;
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
  function resize(){
    const bounds=canvas.getBoundingClientRect();
    if(!bounds.width || !bounds.height)return;
    compact=innerWidth<=760;
    ratio=min(1.65,1850/bounds.width,max(devicePixelRatio,1.25));
    w=Math.round(bounds.width*ratio);
    h=Math.round(bounds.height*ratio);
    refresh();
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
      worker=new Worker("city-render.js");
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
      script.src="mobile-city.js";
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
    if(chosen && Math.abs(scrollY-selectedAt)>60)choose('');
  },{passive:true});
  addEventListener('keydown',e=>{if(e.key==='Escape'){preview='';choose('');}});
  window.addEventListener("pointermove", e=>{
    tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2;
  },{passive:true});
  function loop(now){
    pending=0;
    if(!inView || document.hidden)return;
    const interval=compact?1000/24:1000/30;
    if(!dirty && now-prev<interval-.8){schedule();return;}
    const focus=chosen || preview;
    if(playing){
      sec+=min(.08,(now-prev)*.001);
      mx+=(tx-mx)*.08;my+=(ty-my)*.08;
      const bounds=opening.getBoundingClientRect();
      const end=compact?art.offsetHeight:bounds.height-art.offsetHeight;
      const fraction=compact?art.offsetHeight-art.getBoundingClientRect().top:-bounds.top;
      const target=focus==='overhead'?1:focus==='city'?.18:clamp(fraction/max(1,end));
      progress+=(target-progress)*.095;
      if(abs(target-progress)<.0001)progress=target;
    }
    prev=now;dirty=false;
    const state={w,h,small:compact,ratio,sec,mx,my,progress,dark};
    if(worker){
      busy=true;
      worker.postMessage(state);
    }else{
      localDraw(state);
      if(playing)schedule();
    }
  }
})();

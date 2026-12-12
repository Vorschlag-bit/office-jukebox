'use strict';
(function(){
  var party=document.querySelector('[data-dance-party]');if(!party)return;
  var toggle=party.querySelector('[data-dance-toggle]'),images=party.querySelectorAll('[data-animated-src]'),preference='jukebox-sticker-motion',choice=null,visible=true;
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  try{var stored=localStorage.getItem(preference);if(stored==='on'||stored==='off')choice=stored;}catch(_){}
  function paused(){return choice?choice==='off':reduced.matches;}
  // Two legacy GIFs have a white matte. Only clear white connected to the
  // frame border so white fur inside the outline remains opaque.
  function clearMatte(pixels, size) {
    const stack=[];
    function visit(i) {
      const p=i*4;
      if (pixels[p+3] && Math.min(pixels[p],pixels[p+1],pixels[p+2])>=232) {
        pixels[p+3]=0;
        stack.push(i);
      }
    }
    for(let i=0;i<size;i++){
      visit(i); visit(size*(size-1)+i); visit(i*size); visit(i*size+size-1);
    }
    while(stack.length){
      const i=stack.pop();
      if(i%size) visit(i-1);
      if(i%size<size-1) visit(i+1);
      if(i>=size) visit(i-size);
      if(i<size*(size-1)) visit(i+size);
    }
  }
  // Both bundled files use GIF disposal 1 (keep previous). Decode each
  // delta over the previous frame, never over the background-cleared copy.
  function splitFrames(bytes) {
    const word=i=>bytes[i]+256*bytes[i+1];
    const palette=packed=>packed&128?3*(2<<(packed&7)):0;
    let i=13+palette(bytes[10]), control;
    const header=bytes.subarray(0,i), frames=[];
    function blocks(){
      while(bytes[i]) i+=1+bytes[i];
      if(bytes[i++]!==0) throw Error('Invalid GIF block');
    }
    while(i<bytes.length){
      const start=i, tag=bytes[i++];
      if(tag===59)break;
      if(tag===33){
        const type=bytes[i++];
        blocks();
        if(type===249) control=bytes.subarray(start,i);
      } else if(tag===44 && control && (control[3]>>2&7)===1){
        i+=10+palette(bytes[i+8]);
        blocks();
        frames.push({
          data:new Blob([header,control,bytes.subarray(start,i),new Uint8Array([59])],{type:'image/gif'}),
          delay:10*(control[4]+256*control[5])
        });
        control=null;
      } else throw Error('Unsupported GIF layout');
    }
    return {width:word(6),height:word(8),frames};
  }
  const active=new Map();
  async function transparent(img,source) {
    const controller=new AbortController();
    const canvas=document.createElement('canvas'), size=160;
    canvas.width=canvas.height=size;
    canvas.setAttribute('aria-hidden','true');
    let timer;
    function stop(){
      controller.abort(); clearTimeout(timer);
      canvas.remove(); img.hidden=false;
      active.delete(img);
    }
    active.set(img,stop);
    try {
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const response=await fetch(source,{signal:controller.signal});
      const bytes=await response.arrayBuffer();
      if(controller.signal.aborted)return;
      const {width,height,frames}=splitFrames(new Uint8Array(bytes));
      const layer=document.createElement('canvas');
      layer.width=width; layer.height=height;
      const composite=layer.getContext('2d');
      const scale=size/Math.max(width,height), w=width*scale,h=height*scale;
      let frame=0;
      async function draw(){
        try {
          const {data,delay}=frames[frame];
          const image=await createImageBitmap(data);
          try {
            if(controller.signal.aborted)return;
            if(frame===0)composite.clearRect(0,0,width,height);
            composite.drawImage(image,0,0);
          } finally { image.close(); }
          ctx.clearRect(0,0,size,size);
          ctx.drawImage(layer,(size-w)/2,(size-h)/2,w,h);
          const buffer=ctx.getImageData(0,0,size,size);
          clearMatte(buffer.data,size);
          ctx.putImageData(buffer,0,0);
          if(!img.hidden){img.hidden=true;img.after(canvas);}
          frame=(frame+1)%frames.length;
          timer=setTimeout(draw,Math.max(32,delay||100));
        } catch { if(!controller.signal.aborted)stop(); }
      }
      await draw();
    } catch { if(!controller.signal.aborted)stop(); }
  }
  function render(){var resting=paused(),animate=!resting&&!document.hidden&&visible;
    images.forEach(function(img){
      const dancing=animate && !img.closest('.dance-friend').hidden;
      const source=img.getAttribute(dancing?'data-animated-src':'data-still-src');
      if(!dancing) active.get(img)?.();
      if(img.getAttribute('src')!==source)img.setAttribute('src',source);
      if(dancing && window.createImageBitmap && !active.has(img) && img.closest('.dance-usagi,.dance-hachiware')) transparent(img,source);
    });
    toggle.textContent=resting?'다시 춤추기 ♫':'움직임 쉬기';toggle.setAttribute('aria-pressed',String(!resting));party.setAttribute('data-motion',animate?'playing':'resting');
  }
  toggle.addEventListener('click',function(){choice=paused()?'on':'off';try{localStorage.setItem(preference,choice);}catch(_){}render();});
  document.addEventListener('room-theme',render);
  document.addEventListener('visibilitychange',render);reduced.addEventListener('change',render);
  window.addEventListener('storage',function(event){if(event.key===preference){choice=event.newValue==='on'||event.newValue==='off'?event.newValue:null;render();}});
  if(window.IntersectionObserver){var observer=new IntersectionObserver(function(entries){visible=entries[0].isIntersecting;render();},{rootMargin:'80px'});observer.observe(party);}
  render();
})();

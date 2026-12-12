'use strict';
(function(){
  var party=document.querySelector('[data-dance-party]');if(!party)return;
  var toggle=party.querySelector('[data-dance-toggle]'),images=party.querySelectorAll('[data-animated-src]'),preference='jukebox-sticker-motion',choice=null,visible=true;
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  try{var stored=localStorage.getItem(preference);if(stored==='on'||stored==='off')choice=stored;}catch(_){}
  function paused(){return choice?choice==='off':reduced.matches;}
  // Shisa's frames are independent. Fade the pale green matte only at
  // the silhouette, preserving cream fur and the orange mane inside it.
  function cleanOutline(pixels,width) {
    const stride=width*4;
    for(let p=0;p<pixels.length;p+=4){
      if(!pixels[p+3])continue;
      if(pixels[p-1] && pixels[p+7] && pixels[p-stride+3] && pixels[p+stride+3])continue;
      const green=pixels[p+1];
      if(pixels[p]-green>28)continue;
      const alpha=Math.max(0.03,Math.min(1,(193-green)/168));
      pixels[p+3]=Math.round(255*alpha);
      // Remove the old background tint from partially covered ink.
      for(let i=0;i<3;i++)pixels[p+i]=Math.min(pixels[p+i],32);
    }
  }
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
      } else if(tag===44 && control && (control[3]>>2&7)===2){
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
      const composite=layer.getContext('2d',{willReadFrequently:true});
      const scale=size/Math.max(width,height), w=width*scale,h=height*scale;
      const cache=[];
      let frame=0;
      async function draw(){
        try {
          const {data,delay}=frames[frame];
          if(!cache[frame]){
            const image=await createImageBitmap(data);
            try {
              if(controller.signal.aborted)return;
              composite.clearRect(0,0,width,height);
              composite.drawImage(image,0,0);
            } finally { image.close(); }
            const buffer=composite.getImageData(0,0,width,height);
            cleanOutline(buffer.data,width);
            composite.putImageData(buffer,0,0);
            ctx.clearRect(0,0,size,size);
            ctx.drawImage(layer,(size-w)/2,(size-h)/2,w,h);
            cache[frame]=ctx.getImageData(0,0,size,size);
          } else ctx.putImageData(cache[frame],0,0);
          if(!img.hidden){img.hidden=true;img.after(canvas);}
          frame=(frame+1)%frames.length;
          timer=setTimeout(draw,Math.max(32,delay||100));
        } catch { if(!controller.signal.aborted)stop(); }
      }
      await draw();
    } catch { if(!controller.signal.aborted)stop(); }
  }
  function alternate(img){
    const link=img.closest('.dance-friend').querySelector('a');
    let spin=false;
    const timer=setInterval(()=>{
      spin=!spin;
      img.src=img.getAttribute(spin?'data-alt-src':'data-animated-src');
      link.href=img.src;
    },7800);
    active.set(img,()=>{clearInterval(timer);link.href=img.getAttribute('data-animated-src');active.delete(img);});
  }
  function render(){var resting=paused(),animate=!resting&&!document.hidden&&visible;
    images.forEach(function(img){
      const dancing=animate && !img.closest('.dance-friend').hidden;
      if(dancing && active.has(img))return;
      const source=img.getAttribute(dancing?'data-animated-src':'data-still-src');
      if(!dancing) active.get(img)?.();
      if(img.getAttribute('src')!==source)img.setAttribute('src',source);
      if(dancing && img.hasAttribute('data-alt-src')) alternate(img);
      if(dancing && window.createImageBitmap && img.closest('.dance-shisa')) transparent(img,source);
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

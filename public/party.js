'use strict';
(() => {
  const canvas = document.getElementById('confetti');
  const toggle = document.getElementById('party-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = true;
  try { enabled = localStorage.getItem('recap-party') !== 'off'; } catch {}
  function refresh() {
    canvas.replaceChildren();
    toggle.disabled = reduced.matches;
    toggle.setAttribute('aria-pressed', String(enabled && !reduced.matches));
    toggle.querySelector('span').textContent = reduced.matches ? '동작 최소화' : enabled ? '꽃가루 끄기' : '꽃가루 켜기';
  }
  function burst() {
    if (reduced.matches || !enabled || document.hidden || !canvas.animate) return;
    canvas.replaceChildren();
    const colors = ['#b63170','#fa7055','#7972db','#12a097','#f8a500','#fff'];
    for (let i=0;i<72;i++) {
      const piece = document.createElement('i');
      const side = i%2 ? -1 : 1;
      const angle = Math.random()*1.45;
      const dx = side*(65+Math.random()*360)*Math.cos(angle);
      const dy = -60-Math.sin(angle)*270;
      piece.textContent=['✦','●','♥','✿','▰','♪'][i%6];
      piece.style.color=colors[Math.floor(Math.random()*colors.length)];
      piece.style.fontSize=(10+Math.random()*16)+'px';
      piece.style.left=side===1?'3%':'94%';
      piece.style.top='78%';
      canvas.append(piece);
      const effect=piece.animate([
        {transform:'scale(.2)',opacity:0},
        {transform:'translate('+dx*.3+'px,'+dy*.65+'px) scale(1.1) rotate(80deg)',opacity:1,offset:.19},
        {transform:'translate('+dx*.7+'px,'+dy+'px) rotate(210deg)',opacity:1,offset:.48},
        {transform:'translate('+dx+'px,120px) rotate(420deg)',opacity:0}
      ],{duration:1250+Math.random()*850,delay:Math.floor(i/24)*210,fill:'both'});
      effect.onfinish=()=>piece.remove();
    }
  }
  toggle.onclick=()=>{
    enabled=!enabled;
    try {localStorage.setItem('recap-party',enabled?'on':'off');} catch {}
    refresh(); burst();
  };
  reduced.addEventListener('change',refresh);
  document.addEventListener('celebrate',burst);
  refresh();
})();

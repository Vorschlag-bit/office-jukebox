'use strict';
(() => {
  const dialog = document.getElementById('welcome');
  const help = document.getElementById('link-help');
  // Capture before recap.js removes the private fragment. Never store its contents.
  const invited = location.hash.startsWith('#pair=');
  const preference = 'jukebox-welcome-dismissed-v1';
  let prompted = invited;
  let enabled = false;
  let syncing = false;
  try { prompted ||= localStorage.getItem(preference)==='yes'; } catch {}

  function show() {
    if (!help.hidden && !dialog.open) dialog.showModal();
  }
  function sync(linked) {
    help.hidden = !enabled || linked;
    if (help.hidden && dialog.open) dialog.close();
  }
  help.addEventListener('click',show);
  dialog.addEventListener('close',()=>{
    prompted=true;
    try { localStorage.setItem(preference,'yes'); } catch {}
  });
  document.getElementById('open-chat').addEventListener('click',()=>dialog.close());
  document.addEventListener('web-ready',({detail})=>{
    enabled = detail?.chatEnabled===true;
    sync(detail?.linked===true);
    if (!prompted && enabled && detail.linked===false) {
      prompted=true;
      show();
    }
  });
  document.addEventListener('recap-linked',({detail})=>sync(detail?.linked===true));
  // The private link usually opens a second tab. Read status again on return.
  document.addEventListener('visibilitychange',async()=>{
    if (!enabled || document.hidden || syncing) return;
    syncing=true;
    try {
      const response=await fetch('/api/public/session',{cache:'no-store',signal:AbortSignal.timeout(8000)});
      if (response.ok) sync((await response.json()).linked===true);
    } catch { /* Keep the last known state until the next session refresh. */ }
    finally { syncing=false; }
  });
})();

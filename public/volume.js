'use strict';
function mountSharedVolume(submitVolume,refresh) {
  const byId = id => document.getElementById(id);
  let volume = null, volumeBusy = false, volumeDraft = null;

  function renderVolume() {
    if (!volume) {
      volumeDraft=null;
      byId('shared-volume-level').value=0;
      byId('shared-volume-target').textContent='—';
      for(const id of ['query','level','apply','down','up']) byId('shared-volume-'+id).disabled=true;
      return;
    }
    const known = Number.isInteger(volume.level) && volume.level>=0 && volume.level<=100;
    let status = known ? 'TV가 보고한 볼륨 ' + volume.level + (volume.muted ? ' · 음소거' : '') : '최근 TV 응답 없음';
    if (volume.requested != null) status += ' · 변경 요청 ' + volume.requested + (volume.waiting ? ' 확인 대기' : ' 미확인');
    const label = byId('shared-volume-status');
    if (label.textContent !== status) label.textContent = status;
    const slider = byId('shared-volume-level');
    const target = volumeDraft?.level ?? (known ? volume.level : null);
    slider.value = target ?? 0;
    slider.style.setProperty('--volume-progress', slider.value + '%');
    byId('shared-volume-target').textContent = target ?? '—';
    slider.disabled = volumeBusy || volume.waiting || !known;
    byId('shared-volume-apply').disabled = slider.disabled || !volumeDraft || target === volume.level;
    byId('shared-volume-query').disabled = volumeBusy;
    byId('shared-volume-down').disabled = volumeBusy || volume.waiting || !known || volume.level === 0;
    byId('shared-volume-up').disabled = volumeBusy || volume.waiting || !known || volume.level === 100;
  }
  async function changeVolume(payload) {
    if (!volume || volumeBusy || (payload.step!==0 && byId('shared-volume-level').disabled)) return;
    volumeBusy = true;
    volumeDraft = null;
    renderVolume();
    const feedback = byId('shared-volume-feedback');
    feedback.textContent = 'TV에 요청하는 중…';
    try {
      const result = await submitVolume(payload);
      feedback.textContent = result.text;
    } catch (error) {
      feedback.textContent = error.status ? error.message : '요청 결과를 확인할 수 없어요. 볼륨을 조회한 뒤 TV 소리를 확인하세요.';
    } finally {
      try { await refresh(); } finally { volumeBusy = false; renderVolume(); }
    }
  }
  document.addEventListener('jukebox-volume', event => {
    volume=event.detail;
    if (!volume) {
      byId('shared-volume-status').textContent = event.detail===false
        ? '공유 볼륨이 꺼져 있거나 이 TV가 지원하지 않아요.'
        : '음악방 연결을 기다리고 있어요.';
      byId('shared-volume-feedback').textContent='';
    } else if (volumeDraft && volumeDraft.expectedLevel !== volume.level) {
      volumeDraft=null;
      byId('shared-volume-feedback').textContent='TV 볼륨이 바뀌었어요. 값을 다시 골라 주세요.';
    }
    renderVolume();
  });
  byId('shared-volume-query').onclick = () => changeVolume({ step: 0 });
  byId('shared-volume-down').onclick = () => changeVolume({ step: -5 });
  byId('shared-volume-up').onclick = () => changeVolume({ step: 5 });
  byId('shared-volume-level').oninput = event => {
    if (!volume || event.target.disabled) return;
    volumeDraft = { level: Number(event.target.value), expectedLevel: volumeDraft?.expectedLevel ?? volume.level };
    renderVolume();
  };
  byId('shared-volume-form').onsubmit = event => {
    event.preventDefault();
    if (!byId('shared-volume-apply').disabled) void changeVolume(volumeDraft);
  };
}

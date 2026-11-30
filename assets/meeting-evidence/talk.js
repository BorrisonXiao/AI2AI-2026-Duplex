const stages = Array.from(document.querySelectorAll('.stage'));
const toolbar = document.querySelector('.present-bar');
let current = 0;
let presenting = false;

function stopAudio() {
  document.querySelectorAll('audio').forEach(audio => audio.pause());
}
function showStage(index) {
  stopAudio();
  current = index;
  const stage = stages[index];
  stages.forEach(item => { item.hidden = item !== stage; });
  document.querySelector('#position').textContent =
    (index + 1) + ' / ' + stages.length + ' · ' + stage.getAttribute('aria-label');
  document.querySelector('#prev').disabled = index === 0;
  document.querySelector('#next').disabled = index === stages.length - 1;
  history.replaceState(null, '', '#' + stage.id);
  stage.focus({preventScroll: true});
  window.scrollTo({top: 0, behavior: 'instant'});
}
function exitPresentation() {
  presenting = false;
  stopAudio();
  toolbar.hidden = true;
  stages.forEach(stage => { stage.hidden = false; });
  document.body.classList.remove('presenting');
  stages[current].scrollIntoView({behavior:'instant'});
  stages[current].focus({preventScroll:true});
}
document.querySelector('#start').addEventListener('click', () => {
  presenting = true;
  document.body.classList.add('presenting');
  toolbar.hidden = false;
  showStage(0);
});
document.querySelector('.agenda')?.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!presenting || !link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const target = stages.findIndex(stage => '#' + stage.id === link.hash);
  if (target >= 0) {
    event.preventDefault();
    showStage(target);
  }
});
document.querySelector('#prev').onclick = () => showStage(Math.max(0, current - 1));
document.querySelector('#next').onclick = () => showStage(Math.min(stages.length - 1, current + 1));
document.querySelector('#exit').onclick = exitPresentation;
document.addEventListener('keydown', event => {
  if (!presenting) return;
  if (event.key === 'Escape') return exitPresentation();
  if (event.target.closest('audio,select,input,textarea,button,summary') || event.altKey || event.metaKey || event.ctrlKey) return;
  const delta = {ArrowLeft:-1, ArrowRight:1}[event.key];
  if (delta) {
    event.preventDefault();
    showStage(Math.max(0, Math.min(stages.length - 1, current + delta)));
  }
});
window.addEventListener('hashchange', () => {
  if (!presenting) return;
  const target = stages.findIndex(stage => '#' + stage.id === location.hash);
  if (target >= 0) showStage(target);
  else exitPresentation();
});
document.addEventListener('play', event => {
  document.querySelectorAll('audio').forEach(audio => { if (audio !== event.target) audio.pause(); });
}, true);
document.querySelectorAll('.seek').forEach(button => {
  button.addEventListener('click', async () => {
    const audio = document.getElementById(button.dataset.audio);
    try {
      if (audio.readyState < 1) {
        await new Promise((resolve, reject) => {
          audio.addEventListener('loadedmetadata', resolve, {once:true});
          audio.addEventListener('error', reject, {once:true});
          audio.load();
        });
      }
      audio.currentTime = Number(button.dataset.at);
      await audio.play();
    } catch {
      audio.focus();
    }
  });
});

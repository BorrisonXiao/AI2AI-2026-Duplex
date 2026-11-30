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

const textBrowser = document.querySelector('#text-browser');
if (textBrowser) {
  const output = document.querySelector('#text-output');
  const questions = document.querySelector('#text-question');
  const runs = document.querySelector('#text-run');
  let loading = false;
  let bank;

  function element(tag, value) {
    const el = document.createElement(tag);
    el.textContent = value;
    return el;
  }

  function showTextAnswers() {
    const item = bank.cases[questions.selectedIndex];
    const run = bank.runs[runs.selectedIndex];
    output.replaceChildren(element('h4', item.question), element('p', 'Reference answer · ' + item.reference));
    for (const [condition, label] of Object.entries(bank.conditions)) {
      const answer = item.answers.find(a => a.model === run.model && a.seed === run.seed && a.condition === condition);
      const panel = document.createElement('article');
      const status = answer.fully_supported ? 'Fully supported' : 'Not fully supported';
      const tokens = answer.thinking_tokens === null ? '' : ' · ' + answer.thinking_tokens.toLocaleString() + ' request-time thinking tokens';
      const score = element('p', status + ' · ' + answer.score_source + tokens);
      score.className = 'caption';
      panel.append(element('h4', label), element('p', answer.answer || '(Empty answer)'), score);
      if (answer.missing_information) panel.append(element('p', 'Model’s missing-information field · ' + answer.missing_information));
      output.append(panel);
    }
  }

  textBrowser.addEventListener('toggle', async () => {
    if (!textBrowser.open || bank || loading) return;
    loading = true;
    output.textContent = 'Loading the text answers…';
    try {
      const response = await fetch('assets/meeting-evidence/text-answers.json');
      if (!response.ok) throw new Error('Answers unavailable');
      bank = await response.json();
      for (const item of bank.cases) questions.add(new Option(item.corpus + ' · ' + item.recording + ' · ' + item.question, item.id));
      for (const run of bank.runs) {
        const label = run.model === 'instruct' ? 'Instruct' : (run.seed === 23 ? 'Thinking · run 1' : 'Thinking · run 2');
        runs.add(new Option(label, run.model + '-' + run.seed));
      }
      questions.value = 'first:authored-W2-1';
      questions.addEventListener('change', showTextAnswers);
      runs.addEventListener('change', showTextAnswers);
      textBrowser.querySelector('.answer-picker').hidden = false;
      showTextAnswers();
    } catch {
      bank = null;
      output.textContent = 'The answer list could not load. Use the JSON download below or open this panel again.';
    } finally {
      loading = false;
    }
  });
}

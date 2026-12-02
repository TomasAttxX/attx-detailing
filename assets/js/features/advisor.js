/* Asistente: "¿Qué plan me conviene?" */
import { $, icon, refreshIcons } from '../core/dom.js';
import { registerActions } from '../core/actions.js';
import { formatGs } from '../core/format.js';
import { state, update } from '../core/state.js';
import { catalog } from '../data/catalog.js';
import { advisor } from '../data/content.js';
import { openDialog } from '../components/dialog.js';
import { Carousel } from '../components/carousel.js';

let answers = {};

const visibleQuestions = () => advisor.questions.filter(q => !q.showIf || q.showIf(answers));
const nextQuestion = () => visibleQuestions().find(q => !(q.id in answers));

function render() {
  const body = $('#advisor-body');
  const question = nextQuestion();

  if (question) {
    const all = visibleQuestions();
    const step = all.indexOf(question) + 1;
    body.innerHTML = `
      <p class="advisor__step">Pregunta ${step} de ${Math.max(all.length, 2)}</p>
      <h3 class="advisor__question">${question.title}</h3>
      <div class="advisor__options">
        ${question.options.map(o => `
          <button type="button" class="option" data-action="advisor-answer" data-question="${question.id}" data-value="${o.value}">
            <span class="option__icon">${icon(o.icon)}</span>
            <span><span class="option__label">${o.label}</span><span class="option__hint">${o.hint}</span></span>
          </button>`).join('')}
      </div>`;
  } else {
    const { plan: planId, reason } = advisor.recommend(answers);
    const p = catalog.plans[planId];
    body.innerHTML = `
      <p class="advisor__step">Te recomendamos</p>
      <div class="advisor__result" style="--plan: var(--plan-${planId})">
        <span class="advisor__result-icon">${icon(p.icon)}</span>
        <h3 class="advisor__result-name">${p.name}</h3>
        <p class="advisor__result-price">${formatGs(p.prices[state.vehicle])}</p>
        <p class="advisor__result-reason">${reason}</p>
        <p class="advisor__result-time">${icon('clock')}Duración estimada: ${p.time}</p>
      </div>
      <button type="button" class="btn btn--primary btn--block" data-action="advisor-apply" data-plan="${planId}">Elegir este plan</button>
      <button type="button" class="btn btn--ghost btn--block" data-action="advisor-restart">Volver a empezar</button>`;
  }
  refreshIcons();
  $('.option, .btn', body)?.focus({ preventScroll: true });
}

export function initAdvisor() {
  registerActions({
    'open-advisor': () => { answers = {}; render(); openDialog($('#advisor-dialog')); },
    'advisor-answer': el => { answers[el.dataset.question] = el.dataset.value; render(); },
    'advisor-restart': () => { answers = {}; render(); },
    'advisor-apply': el => {
      $('#advisor-dialog').close();
      update(s => { s.plan = el.dataset.plan; });
      Carousel.stop();
      document.getElementById('paso-plan').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => Carousel.center(el.dataset.plan, true), 400);
    },
  });
}

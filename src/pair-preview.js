import { fmt } from './core.js';
import './pair-preview.css';

const animations = [
  () => import('./anim/preview-spartan-bowling.js'),
  () => import('./anim/preview-eu-hendrix.js'),
  () => import('./anim/preview-canada-kfc.js'),
  () => import('./anim/preview-model-t-rhino.js'),
  () => import('./anim/preview-philippines-octopus.js'),
  () => import('./anim/preview-nyc-thermometer.js'),
];

async function previewApi(endpoint, body) {
  const response = await fetch('/api/pair-preview/' + endpoint, body === undefined ? undefined : {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Preview request failed (${response.status})`);
  return response.json();
}

export function startPairPreview({ card, stage, help, esc, showStage }) {
  let runId = crypto.randomUUID();
  let rounds, maxScore;
  const results = [];
  const find = (selector) => card.querySelector(selector);
  const roundLabel = (index) => `Round ${index + 1} of ${rounds.length}`;
  const distanceLabel = (distance) => distance === 0 ? 'Exact!' : `${fmt(distance)} away`;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const animationLoads = new Map();
  let releaseScene;

  card.classList.add('pair-preview');
  stage.classList.add('pair-voxel-stage');
  stage.style.height = '0px';
  help.innerHTML = `
    <h2>HOW TO PLAY</h2>
    <p>Each round gives you two trivia questions with the same whole-number answer. Enter one guess for both.</p>
    <p>Earn up to 100 points per round. Each percent away costs one point, above or below. If the answer is 100, both 90 and 110 earn 90 points.</p>
    <form method="dialog"><button class="go">LET’S PLAY</button></form>`;

  function renderRound(focusHeading = false) {
    const index = results.length;
    const { clues: [first, second] } = rounds[index];
    const animation = animations[index];
    if (animation && !motion.matches) loadAnimation(animation);
    card.innerHTML = `
      <div class="pair-heading">
        <div class="restitle">${roundLabel(index)}</div>
        <h2 tabindex="-1">Two questions. Same number.</h2>
      </div>
      <div class="pair-clues">
        <p class="qtext pair-clue">${esc(first.question)}</p>
        <span class="pair-equals" aria-hidden="true">=</span>
        <p class="qtext pair-clue">${esc(second.question)}</p>
      </div>
      <form class="guess" autocomplete="off">
        <label class="pair-label" for="gin">Your guess</label>
        <div class="inbox">
          <span class="hash" aria-hidden="true">#</span>
          <input id="gin" inputmode="numeric" enterkeyhint="go" aria-describedby="pair-units" placeholder="0" maxlength="19" required>
          <span class="pair-units" id="pair-units"><span>${esc(first.unit)}</span><span>${esc(second.unit)}</span></span>
        </div>
        <button class="go" id="gobtn" type="submit">LOCK IT IN</button>
        <p class="pair-error" role="status" hidden></p>
      </form>`;

    const input = find('#gin');
    const digits = () => input.value.replace(/\D/g, '').slice(0, 15);
    input.addEventListener('input', () => {
      const value = digits();
      input.value = value ? fmt(Number(value)) : '';
    });
    const submit = find('#gobtn');
    const feedback = find('.pair-error');
    let lockedGuess;
    find('form').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      const value = digits();
      if (!value) { input.focus(); return; }
      submit.disabled = true;
      feedback.hidden = true;
      input.readOnly = true;
      const guess = lockedGuess ??= Number(value);
      try {
        const scored = await previewApi('guess', { runId, round: index, guess });
        results.push({ guess, ...scored });
      } catch {
        feedback.textContent = 'Couldn’t confirm your guess. Try submitting it again.';
        feedback.hidden = false;
        submit.textContent = 'RETRY';
        submit.disabled = false;
        return;
      }
      showStage();
      if (animation && !motion.matches) await playRoundAnimation(animation, guess);
      renderReveal(index);
    });
    if (focusHeading) find('h2').focus({ preventScroll: true });
  }

  function loadAnimation(animation) {
    if (!animationLoads.has(animation)) {
      const modules = Promise.all([import('./anim/inline.js'), animation()]).catch(() => {
        animationLoads.delete(animation);
        return null;
      });
      animationLoads.set(animation, modules);
    }
    return animationLoads.get(animation);
  }

  async function playRoundAnimation(animation, guess) {
    const modules = await loadAnimation(animation);
    if (!modules || motion.matches) return;
    const [inline, scene] = modules;
    stage.hidden = false;
    card.hidden = true;
    try {
      releaseScene = await inline.playInline(scene, {
        q: { unit: 'Your guess' },
        from: 0,
        to: guess,
        keep: true,
      });
    } catch {
      // The answer still renders if the device cannot create the WebGL scene.
    }
    if (!releaseScene) stage.hidden = true;
  }

  function renderReveal(index) {
    const { guess, answer, distance, points, clues } = results[index];
    const last = index === rounds.length - 1;
    card.innerHTML = `
      <div class="pair-heading">
        <div class="restitle">${roundLabel(index)}</div>
        <h2 tabindex="-1">The answer</h2>
        <p class="pair-answer">${fmt(answer)}</p>
        <p class="you">You guessed ${fmt(guess)} <b class="${distance === 0 ? 'good' : ''}">${distanceLabel(distance)}</b></p>
        <p class="pair-points"><strong>${points}</strong> / 100 points</p>
      </div>
      <ul class="pair-explanations">
        ${clues.map(({ fact, source }) => `
          <li><p>${esc(fact)}</p><a class="src" href="${esc(source)}" target="_blank" rel="noopener">Source ↗</a></li>`).join('')}
      </ul>
      <button class="go" type="button">${last ? 'SEE RESULTS' : 'NEXT ROUND'} ▸</button>`;
    card.hidden = false;
    find('button').onclick = () => {
      releaseScene?.();
      releaseScene = null;
      stage.hidden = true;
      if (last) renderResults();
      else renderRound(true);
    };
    find('h2').focus({ preventScroll: true });
  }

  function renderResults() {
    const score = results.reduce((sum, round) => sum + round.points, 0);
    card.innerHTML = `
      <div class="pair-heading">
        <div class="restitle">All done</div>
        <h2 tabindex="-1">Your score</h2>
        <p class="pair-points pair-total"><strong>${fmt(score)}</strong> / ${fmt(maxScore)} points</p>
      </div>
      <section class="pair-standings" aria-labelledby="pair-standings-title">
        <h3 id="pair-standings-title">Preview standings</h3>
        <div id="pair-leaderboard"></div>
      </section>
      <table class="pair-recap">
        <caption>Round breakdown</caption>
        <thead><tr><th>Round</th><th>Guess</th><th>Answer</th><th>Points</th></tr></thead>
        <tbody>${results.map(({ guess, answer, distance, points }, index) => `
          <tr><th scope="row">${index + 1}</th><td>${fmt(guess)}</td><td>${fmt(answer)}</td>
          <td class="${distance === 0 ? 'good' : ''}">${points}</td></tr>`).join('')}</tbody>
      </table>
      <button class="go" id="pair-play-again" type="button">PLAY AGAIN ▸</button>`;
    find('#pair-play-again').onclick = () => {
      runId = crypto.randomUUID();
      results.length = 0;
      renderRound(true);
    };
    find('h2').focus({ preventScroll: true });
    showStandings();
  }

  async function showStandings(page = 1, keepFocus = false) {
    const leaderboard = find('#pair-leaderboard');
    if (!leaderboard) return;
    leaderboard.setAttribute('aria-busy', 'true');
    leaderboard.innerHTML = '<p role="status">Loading standings…</p>';
    try {
      const params = new URLSearchParams({ run: runId, page });
      const { mine, total, rows, pages } = await previewApi('standings?' + params);
      leaderboard.innerHTML = `
        <p class="pair-rank" tabindex="-1">You placed <strong>#${fmt(mine.place)}</strong> out of ${fmt(total)} ${total === 1 ? 'finisher' : 'finishers'}.</p>
        <table class="pair-recap">
          <thead><tr><th>Place</th><th>Finisher</th><th>Points</th></tr></thead>
          <tbody>${rows.map(({ id, score, place }) => `
            <tr${id === mine.id ? ' class="pair-my-run"' : ''}><td>${fmt(place)}</td>
              <th scope="row">${id === mine.id ? 'You' : `Finisher ${fmt(id)}`}</th><td>${fmt(score)}</td></tr>`).join('')}</tbody>
        </table>
        ${pages > 1 ? `<nav class="pair-pages" aria-label="Standings pages">
          <button type="button" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>Previous</button>
          <span>Page ${fmt(page)} of ${fmt(pages)}</span>
          <button type="button" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>Next</button>
          ${page !== mine.page ? `<button type="button" data-page="${mine.page}">Jump to my run</button>` : ''}
        </nav>` : ''}`;
      for (const button of leaderboard.querySelectorAll('button[data-page]')) {
        button.onclick = () => showStandings(Number(button.dataset.page), true);
      }
      if (keepFocus) leaderboard.querySelector('.pair-rank').focus({ preventScroll: true });
    } catch {
      leaderboard.innerHTML = '<p role="status">Couldn’t load standings.</p><button class="linkish" type="button">Try again</button>';
      const retry = leaderboard.querySelector('button');
      retry.onclick = () => showStandings(page, true);
      if (keepFocus) retry.focus({ preventScroll: true });
    } finally {
      leaderboard.removeAttribute('aria-busy');
    }
  }

  async function loadPuzzle() {
    card.innerHTML = '<p role="status">Loading the preview…</p>';
    try {
      ({ rounds, maxScore } = await previewApi('puzzle'));
      renderRound();
    } catch {
      card.innerHTML = '<p class="pair-error" role="status">Couldn’t load the preview.</p><button class="go" type="button">TRY AGAIN</button>';
      find('button').onclick = loadPuzzle;
    }
  }

  loadPuzzle();
}

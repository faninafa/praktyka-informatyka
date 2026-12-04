/* Простий рушій інтерактивних вправ для GitHub Pages. Конфіг: window.ACTIVITY */
(function () {
  const A = window.ACTIVITY;
  const app = document.getElementById('app');
  document.documentElement.style.setProperty('--accent', A.accent || '#2b6cb0');
  document.documentElement.style.setProperty('--accent2', A.accent2 || '#ebf4ff');
  if (A.kids) document.body.classList.add('kids');
  document.title = A.title;

  let i = -1, score = 0, letters = [], state = {};
  const tasks = A.tasks;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const shuffle = a => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const norm = s => String(s).trim().toUpperCase().replace(/[’'`ʼ]/g, "'").replace(/\s+/g, ' ');

  function start() {
    app.innerHTML = '';
    const c = el('div', 'card intro');
    c.append(el('div', 'emoji', A.icon || '🧩'), el('h1', '', A.title), el('p', 'sub', A.subtitle || ''));
    if (A.intro) c.append(el('div', 'introtext', A.intro));
    const b = el('button', 'btn big', A.startText || 'Почати');
    b.onclick = () => { i = -1; score = 0; letters = []; next(); };
    c.append(b);
    app.append(c);
  }

  function header() {
    const h = el('div', 'top');
    h.append(el('div', 'ttl', A.title));
    const prog = el('div', 'prog'); const bar = el('div', 'bar'); bar.style.width = ((i) / tasks.length * 100) + '%'; prog.append(bar);
    h.append(el('div', 'cnt', `${A.quest ? 'Станція' : 'Завдання'} ${i + 1} з ${tasks.length}`), prog);
    if (A.quest) h.append(el('div', 'letters', 'Знайдені літери: ' + (letters.length ? letters.map(l => `<b>${l}</b>`).join(' ') : '—')));
    return h;
  }

  function next() {
    i++;
    if (i >= tasks.length) return A.quest ? finalQuest() : finish();
    const t = tasks[i]; state = {};
    app.innerHTML = '';
    app.append(header());
    const c = el('div', 'card');
    if (t.station) c.append(el('div', 'station', t.station));
    c.append(el('h2', 'q', t.q));
    if (t.html) c.append(el('div', 'extra', t.html));
    const body = el('div', 'body'); c.append(body);
    render[t.type](t, body);
    const fb = el('div', 'fb'); c.append(fb);
    const row = el('div', 'row');
    const check = el('button', 'btn', 'Перевірити');
    const nxt = el('button', 'btn ghost hidden', i === tasks.length - 1 ? 'Завершити' : 'Далі →');
    check.onclick = () => {
      const ok = verify[t.type](t, body);
      if (ok === null) { fb.className = 'fb warn'; fb.innerHTML = 'Спершу дай відповідь 🙂'; return; }
      if (!ok && t.retry && !state.retried) { state.retried = true; body.querySelectorAll('.right,.wrong').forEach(e => e.classList.remove('right', 'wrong')); body.querySelectorAll('.corr').forEach(e => e.remove()); fb.className = 'fb bad'; fb.innerHTML = '❌ Ще не так. Спробуй ще раз!' + (t.hint ? `<div class="hint">Підказка: ${t.hint}</div>` : ''); return; }
      body.classList.add('locked');
      if (ok) { score += state.retried ? 0.5 : 1; if (t.letter) letters.push(t.letter); }
      else if (t.letter) letters.push(t.letter);
      fb.className = 'fb ' + (ok ? 'good' : 'bad');
      fb.innerHTML = (ok ? (A.kids ? '⭐ Молодець! ' : '✅ Правильно! ') : '❌ Неправильно. ') + (t.explain ? `<div class="exp">${t.explain}</div>` : '') +
        (t.letter ? `<div class="letter">Станція відкриває літеру: <b>${t.letter}</b></div>` : '');
      check.classList.add('hidden'); nxt.classList.remove('hidden'); nxt.focus();
    };
    nxt.onclick = next;
    row.append(check, nxt); c.append(row);
    app.append(c);
  }

  const render = {
    choice(t, b) { t.options.forEach((o, k) => { const x = el('button', 'opt', o); x.onclick = () => { if (b.classList.contains('locked')) return; b.querySelectorAll('.opt').forEach(y => y.classList.remove('sel')); x.classList.add('sel'); state.sel = k; }; b.append(x); }); },
    multi(t, b) { state.sel = new Set(); b.append(el('div', 'note', 'Обери всі правильні відповіді')); t.options.forEach((o, k) => { const x = el('button', 'opt', o); x.onclick = () => { if (b.classList.contains('locked')) return; x.classList.toggle('sel'); x.classList.contains('sel') ? state.sel.add(k) : state.sel.delete(k); }; b.append(x); }); },
    bins(t, b) {
      state.a = {};
      shuffle(t.items.map((it, k) => [it, k])).forEach(([it, k]) => {
        const r = el('div', 'binrow'); r.append(el('div', 'bintext', it[0]));
        const g = el('div', 'bingroup');
        t.bins.forEach((bn, bi) => { const x = el('button', 'binbtn', bn); x.onclick = () => { if (b.classList.contains('locked')) return; g.querySelectorAll('.binbtn').forEach(y => y.classList.remove('sel')); x.classList.add('sel'); state.a[k] = bi; }; g.append(x); });
        r.dataset.k = k; r.append(g); b.append(r);
      });
    },
    match(t, b) {
      state.a = {}; const rights = shuffle(t.pairs.map(p => p[1]));
      t.pairs.forEach((p, k) => {
        const r = el('div', 'matchrow'); r.append(el('div', 'mleft', p[0]));
        const s = el('select'); s.append(new Option('— обери —', ''));
        rights.forEach(v => s.append(new Option(v, v)));
        s.onchange = () => state.a[k] = s.value; r.dataset.k = k; r.append(s); b.append(r);
      });
    },
    order(t, b) {
      state.list = shuffle(t.items.map((x, k) => k));
      if (state.list.every((v, k) => v === k)) state.list.reverse();
      const draw = () => {
        b.innerHTML = ''; b.append(el('div', 'note', 'Розстав кроки у правильному порядку стрілками ↑ ↓'));
        state.list.forEach((k, pos) => {
          const r = el('div', 'ordrow'); r.append(el('span', 'num', pos + 1), el('span', 'otext', t.items[k]));
          const up = el('button', 'mini', '↑'), dn = el('button', 'mini', '↓');
          up.onclick = () => { if (pos > 0 && !b.classList.contains('locked')) { [state.list[pos - 1], state.list[pos]] = [state.list[pos], state.list[pos - 1]]; draw(); } };
          dn.onclick = () => { if (pos < state.list.length - 1 && !b.classList.contains('locked')) { [state.list[pos + 1], state.list[pos]] = [state.list[pos], state.list[pos + 1]]; draw(); } };
          r.append(up, dn); b.append(r);
        });
      }; draw(); state.redraw = draw;
    },
    input(t, b) { const x = el('input', 'inp'); x.placeholder = t.placeholder || 'Твоя відповідь'; x.onkeydown = e => { if (e.key === 'Enter') app.querySelector('.row .btn:not(.hidden)').click(); }; b.append(x); },
    crossword(t, b) {
      t.words.forEach((w, wi) => {
        const r = el('div', 'cwrow'); r.append(el('div', 'clue', `${wi + 1}. ${w.clue}`));
        const cells = el('div', 'cells');
        [...w.answer].forEach((ch, ci) => { const x = el('input', 'cell' + (ci === w.key ? ' key' : '')); x.maxLength = 1; x.oninput = () => { if (x.value && x.nextSibling) x.nextSibling.focus(); }; cells.append(x); });
        r.append(cells); b.append(r);
      });
    },
  };

  const verify = {
    choice(t, b) { if (state.sel === undefined) return null; const opts = b.querySelectorAll('.opt'); opts[t.answer].classList.add('right'); if (state.sel !== t.answer) opts[state.sel].classList.add('wrong'); return state.sel === t.answer; },
    multi(t, b) { if (!state.sel.size) return null; const opts = b.querySelectorAll('.opt'); let ok = true; t.options.forEach((o, k) => { const should = t.answers.includes(k), has = state.sel.has(k); if (should) opts[k].classList.add('right'); if (has && !should) opts[k].classList.add('wrong'); if (should !== has) ok = false; }); return ok; },
    bins(t, b) { if (Object.keys(state.a).length < t.items.length) return null; let ok = true; b.querySelectorAll('.binrow').forEach(r => { const k = +r.dataset.k; const good = state.a[k] === t.items[k][1]; r.classList.add(good ? 'right' : 'wrong'); if (!good) { ok = false; r.append(el('div', 'corr', '→ ' + t.bins[t.items[k][1]])); } }); return ok; },
    match(t, b) { if (Object.keys(state.a).filter(k => state.a[k]).length < t.pairs.length) return null; let ok = true; b.querySelectorAll('.matchrow').forEach(r => { const k = +r.dataset.k; const good = state.a[k] === t.pairs[k][1]; r.classList.add(good ? 'right' : 'wrong'); if (!good) { ok = false; r.append(el('div', 'corr', '→ ' + t.pairs[k][1])); } }); return ok; },
    order(t, b) { const ok = state.list.every((v, k) => v === k); b.querySelectorAll('.ordrow').forEach((r, pos) => r.classList.add(state.list[pos] === pos ? 'right' : 'wrong')); if (!ok) b.append(el('div', 'corr', 'Правильно: ' + t.items.map((x, k) => `${k + 1}) ${x}`).join('; '))); return ok; },
    input(t, b) { const v = norm(b.querySelector('input').value); if (!v) return null; const ok = t.answers.map(norm).includes(v); if (!ok && !t.retry) b.append(el('div', 'corr', 'Правильна відповідь: ' + t.answers[0])); return ok; },
    crossword(t, b) { let ok = true, empty = true; b.querySelectorAll('.cwrow').forEach((r, wi) => { const v = [...r.querySelectorAll('.cell')].map(c => c.value).join(''); if (v) empty = false; const good = norm(v) === norm(t.words[wi].answer); r.classList.add(good ? 'right' : 'wrong'); if (!good) { ok = false; r.append(el('div', 'corr', '→ ' + t.words[wi].answer)); } }); return empty ? null : ok; },
  };

  function grade() { const total = tasks.length; return { pts: Math.round(score * 10) / 10, total, g12: Math.max(1, Math.round(score / total * 12)) }; }

  function finish() {
    const g = grade(); app.innerHTML = '';
    const c = el('div', 'card intro');
    const stars = A.kids ? '⭐'.repeat(Math.max(1, Math.round(g.pts / g.total * 5))) : '';
    c.append(el('div', 'emoji', g.pts / g.total >= 0.75 ? '🏆' : g.pts / g.total >= 0.5 ? '👍' : '💪'));
    c.append(el('h1', '', A.finishTitle || 'Завершено!'));
    c.append(el('p', 'big', A.kids ? `${stars}<br>Правильних відповідей: ${g.pts} з ${g.total}` : `Результат: ${g.pts} з ${g.total}<br><b>Оцінка: ${g.g12} з 12</b>`));
    if (A.finishText) c.append(el('p', 'sub', A.finishText));
    c.append(el('p', 'note', 'Покажи цей екран учителю.'));
    const b = el('button', 'btn', 'Пройти ще раз'); b.onclick = start; c.append(b);
    app.append(c);
  }

  function finalQuest() {
    const Q = A.quest; app.innerHTML = ''; i = tasks.length; app.append(header());
    const c = el('div', 'card intro');
    c.append(el('div', 'emoji', '🔐'), el('h2', 'q', Q.prompt), el('div', 'letters bigletters', letters.map(l => `<span>${l}</span>`).join('')));
    const x = el('input', 'inp'); x.placeholder = 'Введи логін'; c.append(x);
    const fb = el('div', 'fb'); const b = el('button', 'btn big', 'Розблокувати сервер');
    b.onclick = () => {
      if (norm(x.value) === norm(Q.answer)) {
        const g = grade(); app.innerHTML = '';
        const d = el('div', 'card intro');
        d.append(el('div', 'emoji', '🎉'), el('h1', '', Q.win), el('p', 'big', `Бали команди: ${g.pts} з ${g.total}`), el('p', 'sub', Q.winText || ''), el('p', 'note', 'Покажіть цей екран ведучій.'));
        const r = el('button', 'btn', 'Почати заново'); r.onclick = start; d.append(r); app.append(d);
      } else { fb.className = 'fb bad'; fb.innerHTML = '❌ Доступ заборонено. Спробуйте переставити літери!'; }
    };
    c.append(b, fb); app.append(c);
  }

  start();
})();

(function () {
  // Tableau : un même process, quatre regards
  document.querySelectorAll('[data-plan]').forEach(z => {
    const d = JSON.parse(z.querySelector('script').textContent), cs = [...z.querySelectorAll('.pl-c')], mot = z.querySelector('.pl-mot');
    cs.forEach((c, i) => c.style.setProperty('--i', i));
    const initial = z.dataset.vue;
    cs.forEach(c => { c.dataset.type = ''; });
    let touche = false;
    function voir(v) {
      z.dataset.vue = v; mot.textContent = d.mots[v];
      z.querySelectorAll('[data-vue]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vue === v)));
      const sols = (d.sol || {})[v] || [];
      cs.forEach((c, i) => { const so = c.querySelector('.pl-sol'); if (so) { so.textContent = sols[i] || ''; } });
      cs.forEach((c, i) => { const [t, k] = d.etapes[i][v], s = c.querySelector('span'); c.dataset.type = k; if (s.textContent !== t) { s.style.opacity = 0; setTimeout(() => { s.textContent = t; s.style.opacity = 1; }, 220 + i * 60); } });
    }
    z.querySelectorAll('button[data-vue]').forEach(b => b.addEventListener('click', () => { touche = true; voir(b.dataset.vue); }));
    // À l'arrivée sur le tableau, il se raconte une fois tout seul, sauf si l'on touche aux boutons.
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    new IntersectionObserver((es, o) => es.forEach(e => {
      if (!e.isIntersecting) return; o.disconnect();
      if (reduit || initial !== 'jour') { setTimeout(() => voir(initial), 400); return; }
      // Version 4 : « Aujourd'hui », puis la prestation de la page, une seule fois
      if (z.dataset.suite) { setTimeout(() => { if (!touche) voir(z.dataset.suite); }, 2200); return; }
      ['audit', 'automatisation', 'logiciel', 'audit'].forEach((v, i) => setTimeout(() => { if (!touche) voir(v); }, 1400 + i * 3200));
    }), { threshold: .45 }).observe(z);
  });

  // Page logiciel : « Aujourd'hui » (outils éparpillés), puis « Le logiciel » (tout au même endroit)
  document.querySelectorAll('[data-plan2]').forEach(z => {
    const mot = z.querySelector('.pl-mot'); let touche = false;
    const voir = v => { z.dataset.vue = v; mot.textContent = mot.dataset[v]; z.querySelectorAll('button[data-vue]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vue === v))); };
    z.querySelectorAll('button[data-vue]').forEach(b => b.addEventListener('click', () => { touche = true; voir(b.dataset.vue); }));
    new IntersectionObserver((es, o) => es.forEach(e => { if (!e.isIntersecting) return; o.disconnect(); setTimeout(() => { if (!touche) voir(z.dataset.suite); }, 2600); }), { threshold: .45 }).observe(z);
  });

  // ── Animations ajoutées en version 4
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.mots').forEach(t => {
    const mots = t.textContent.split(/\s+/).filter(Boolean); t.textContent = '';
    mots.forEach((m, k) => { const s = document.createElement('span'); s.className = 'm'; s.textContent = m; s.style.setProperty('--k', k); s.style.setProperty('--dx', [70, 50, 34, 22, 14, 8][Math.min(k, 5)] + 'px'); t.append(s, ' '); });
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('joue'); o.disconnect(); } }), { threshold: .4 }).observe(t);
  });
  const img = document.querySelector('.ph3>img'), et = [...document.querySelectorAll('.et3 li')];
  function defile() {
    if (img && !calme) img.style.setProperty('--px', Math.round(Math.min(scrollY, 900) * .07) + 'px');
    // Les étapes d'une même rangée s'allument l'une après l'autre
    const zone = et.length && et[0].parentElement.getBoundingClientRect();
    if (zone) { const p = calme ? 1 : (innerHeight * .86 - zone.top) / (zone.height + innerHeight * .12); et.forEach((l, i) => l.classList.toggle('on', p > (i + .35) / et.length)); }
  }
  addEventListener('scroll', defile, { passive: true }); addEventListener('resize', defile); defile();

})();

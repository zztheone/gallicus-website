// Comportements communs : apparitions, menu, sélecteur de maquette.
(function () {
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduit) document.querySelectorAll('svg').forEach(s => s.pauseAnimations && s.pauseAnimations());
  const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
  document.querySelectorAll('.animate-on-scroll,.animate-item,.rv').forEach(e => obs.observe(e));
  const btn = document.getElementById('mobile-menu-btn'), menu = document.getElementById('mobile-menu');
  if (btn && menu) {
    btn.addEventListener('click', () => { const f = menu.classList.toggle('hidden'); btn.setAttribute('aria-expanded', String(!f)); });
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menu.classList.add('hidden')));
  }
  // Compteurs : la valeur finale est déjà écrite dans la page, on ne fait que l'animer.
  if (!reduit) {
    const oc = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; oc.unobserve(e.target);
      const fin = parseInt(e.target.textContent.replace(/\D/g, ''), 10), t0 = performance.now();
      const lent = +document.body.dataset.compteurs, duree = lent || 1400, douceur = lent ? 2.4 : 4; // version 4 : montée lente
      (function pas(t) {
        const k = Math.max(0, Math.min(1, (t - t0) / duree)), v = Math.round(fin * (1 - Math.pow(1 - k, douceur)));
        e.target.textContent = v.toLocaleString('fr-FR').replace(/\s/g, ' ');
        if (k < 1) requestAnimationFrame(pas);
      })(t0);
    }), { threshold: 0.6 });
    document.querySelectorAll('[data-compte]').forEach(e => oc.observe(e));
  }
})();

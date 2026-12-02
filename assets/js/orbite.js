// Cercle des bénéfices. Au clic : le cercle S'ARRÊTE où il est, l'explication s'ouvre À CÔTÉ du point.
// Nouveau clic, clic ailleurs ou Échap : il repart.
class Orbite {
  constructor(racine) {
    this.racine = racine;
    this.jeux = JSON.parse(racine.querySelector('script[type="application/json"]').textContent);
    this.piste = racine.querySelector('.orb-piste');
    this.carte = racine.querySelector('.orb-carte');
    this.angle = 0; this.actif = null; this.visible = true;
    this.reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    racine.querySelectorAll('[data-jeu]').forEach(b => b.addEventListener('click', () => this.charger(b.dataset.jeu)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') this.fermer(); });
    document.addEventListener('click', e => { if (!e.target.closest('.orb-noeud') && !e.target.closest('.orb-carte')) this.fermer(); });
    addEventListener('resize', () => { this.fermer(); this.placer(); });
    new IntersectionObserver(e => { this.visible = e[0].isIntersecting; }).observe(this.piste);
    this.charger(racine.dataset.defaut);
    const tour = () => {
      requestAnimationFrame(tour);
      if (this.actif === null && this.visible && !this.reduit) { this.angle = (this.angle + 0.05) % 360; this.placer(); }
    };
    tour();
  }
  charger(cle) {
    this.fermer();
    const jeu = this.jeux[cle];
    this.racine.querySelectorAll('[data-jeu]').forEach(b => {
      const on = b.dataset.jeu === cle;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    });
    const titre = this.racine.querySelector('.orb-sujet');
    if (titre) titre.textContent = jeu.sujet;
    this.piste.querySelectorAll('.orb-noeud').forEach(n => n.remove());
    this.noeuds = jeu.points.map((p, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'orb-noeud'; b.setAttribute('aria-expanded', 'false');
      b.innerHTML = '<span class="orb-rond"><svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="' + p.icone + '"/></svg></span><span class="orb-nom">' + p.titre + '</span>';
      b.style.setProperty('--i', i);
      b.addEventListener('click', e => { e.stopPropagation(); this.actif === i ? this.fermer() : this.ouvrir(i); });
      this.piste.appendChild(b);
      return { el: b, base: i / jeu.points.length * 360, donnees: p };
    });
    this.placer();
  }
  placer() {
    const R = this.piste.offsetWidth / 2;
    this.noeuds.forEach(n => {
      const a = (n.base + this.angle) * Math.PI / 180;
      n.x = R * Math.cos(a); n.y = R * Math.sin(a);
      n.el.style.transform = 'translate(-50%,-50%) translate(' + n.x + 'px,' + n.y + 'px)';
    });
  }
  ouvrir(i) {
    const n = this.noeuds[i], R = this.piste.offsetWidth / 2, c = this.carte;
    this.actif = i;
    this.racine.classList.add('orb-arret');
    this.noeuds.forEach((m, j) => { m.el.classList.toggle('on', j === i); m.el.setAttribute('aria-expanded', j === i); });
    c.querySelector('h3').textContent = n.donnees.titre;
    c.querySelector('p').textContent = n.donnees.texte;
    c.classList.remove('g', 'd', 'b');
    const large = this.racine.offsetWidth;
    if (large < 860) { c.style.left = c.style.top = ''; c.classList.add('b'); }
    else {
      const cx = this.piste.offsetLeft + R + n.x, cy = this.piste.offsetTop + R + n.y;
      const cote = Math.abs(n.x) < R * 0.3 ? 'b' : (n.x > 0 ? 'd' : 'g');
      c.classList.add(cote);
      const L = c.offsetWidth, H = c.offsetHeight;
      let left = cote === 'd' ? cx + 44 : cote === 'g' ? cx - 44 - L : cx - L / 2;
      let top = cote === 'b' ? cy + 44 : cy - H / 2;
      c.style.left = Math.max(8, Math.min(large - L - 8, left)) + 'px';
      c.style.top = Math.max(0, top) + 'px';
    }
    c.classList.add('on');
  }
  fermer() {
    if (this.actif === null) return;
    this.actif = null;
    this.racine.classList.remove('orb-arret');
    this.carte.classList.remove('on');
    this.noeuds.forEach(m => { m.el.classList.remove('on'); m.el.setAttribute('aria-expanded', 'false'); });
  }
}
document.querySelectorAll('[data-orbite]').forEach(r => { r.orbite = new Orbite(r); });

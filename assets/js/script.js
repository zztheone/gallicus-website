// La Synthèse, page d'accueil (les tunnels ont tunnel.js). Deux couches : le COURANT (tracé SVG calculé d'après la place réelle des textes) et la
// MATIÈRE (points WebGL) qui naît dans les vagues, voyage dans le courant et en sort pour dessiner.
(function () {
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const main = document.querySelector('main');

  // ─────────── Titres mot à mot, panneaux photo, scènes du process
  document.querySelectorAll('.mots').forEach(t => {
    const mots = t.textContent.split(/\s+/).filter(Boolean); t.textContent = '';
    mots.forEach((m, k) => { const s = document.createElement('span'); s.className = 'm'; s.textContent = m; s.style.setProperty('--k', k); s.style.setProperty('--dx', [70, 50, 34, 22, 14, 8][Math.min(k, 5)] + 'px'); t.append(s, ' '); });
  });
  const pans = [...document.querySelectorAll('.pan')], boitePans = document.querySelector('.pans');
  pans.forEach(p => { const o = () => pans.forEach(q => q.classList.toggle('on', q === p)); p.addEventListener('mouseenter', o); p.addEventListener('focusin', o); p.addEventListener('click', o); });
  const scene = document.querySelector('.scenes');
  // Rayon de l'anneau : les noms des étapes et les points partagent la même mesure
  const rayon = () => { const a = scene.querySelector('.ancre'); return Math.min(a.offsetWidth * (innerWidth < 1024 ? .25 : .3), a.offsetHeight * .4); };
  function scenes() {
    if (!scene) return;
    const r = scene.getBoundingClientRect(), p = borne(-(r.top - 64) / (r.height - innerHeight + 64)), sc = scene.querySelectorAll('.sc'), k = Math.min(sc.length - 1, Math.floor(p * sc.length));
    sc.forEach((s, i) => { s.classList.toggle('on', i === k); s.classList.toggle('passe', i < k); });
    scene.querySelectorAll('.sc-pas i').forEach((s, i) => s.classList.toggle('on', i === k));
    scene.dataset.k = k;
    scene.querySelector('.pr-noms').style.setProperty('--r', rayon() + 'px');
  }

  // D : les mots du manifeste s'allument au fil du défilement
  const motsD = [...document.querySelectorAll('.pd-m')];
  function lumiere() { if (!motsD.length || motsD[0].offsetParent === null) return; const r = motsD[0].parentElement.getBoundingClientRect(), p = reduit ? 1 : borne((innerHeight * .78 - r.top) / (r.height + innerHeight * .25)); motsD.forEach((m, k) => m.classList.toggle('on', k < p * motsD.length * 1.08)); }

  // ─────────── LE COURANT
  const svg = document.querySelector('.fil'), gT = svg.querySelector('.fil-troncons'), tete = svg.querySelector('.fil-tete');
  const NS = 'http://www.w3.org/2000/svg', MARGE = 26, PAS = 4;
  let troncons = [], X = [], Y = [], LT = 0, vu = 0, yTrou = null;
  const bouton = () => { const b = main.querySelectorAll('[data-cal-link]'); return b[b.length - 1]; };
  const boite = el => { const r = el.getBoundingClientRect(), m = main.getBoundingClientRect(); return { g: r.left - m.left, d: r.right - m.left, t: r.top - m.top, b: r.bottom - m.top, x: r.left - m.left + r.width / 2, y: r.top - m.top + r.height / 2, w: r.width, h: r.height }; };
  // Emprise réelle de ce qui se lit ou se regarde dans un élément
  function emprise(el) {
    const m = main.getBoundingClientRect(), e = { g: 1e9, d: -1e9, t: 1e9, b: -1e9 };
    const ajoute = r => { if (r.width < 2 || r.height < 2) return; e.g = Math.min(e.g, r.left - m.left); e.d = Math.max(e.d, r.right - m.left); e.t = Math.min(e.t, r.top - m.top); e.b = Math.max(e.b, r.bottom - m.top); };
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rg = document.createRange();
    for (let n; (n = w.nextNode());) { const p = n.parentElement; if (!n.textContent.trim() || p.closest('.sr-only,script,style,.overflow-hidden .flex[class*=animate],.pan')) continue; rg.selectNodeContents(n); for (const r of rg.getClientRects()) ajoute(r); }
    el.querySelectorAll('img,.st-scene,.pans,button,.ph4').forEach(i => { if (!i.closest('.pan')) ajoute(i.getBoundingClientRect()); });
    return e;
  }
  function tracer() {
    const W = main.clientWidth, H = main.offsetHeight;
    svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.height = H + 'px';
    main.classList.add('mesure');
    const secs = [...main.children].filter(s => s.tagName === 'SECTION'), mobile = W < 1024, btn = boite(bouton());
    const listes = [[]]; let pts = listes[0]; yTrou = null;
    if (mobile) {
      const h = boite(secs[0]); pts.push([W / 2, h.b - 90], [10, h.b + 60], [10, btn.t - 170], [btn.x, btn.t - 2]);
      // Sur téléphone le couloir est le bord gauche : départ tardif si la page n'a pas la place de le rejoindre
      const e = emprise(secs[1]); pts[0][1] = h.b - 60; pts[1][1] = Math.max(h.b, e.t - 20);
      let y = btn.t; secs[secs.length - 1].querySelectorAll('p,h2').forEach(p => { const q = boite(p); if (q.b < btn.t) y = q.b; });
      pts[2][1] = y + 6;
    } else {
      const ems = secs.map(emprise);
      const large = Math.min(...ems.slice(1).map(e => Math.min(e.g, W - e.d)).filter(v => v > 30 && v < W / 3));
      const G = large - 34 >= 57 ? large - 34 : 30, D = W - G;
      let cote = null, xp, bas;                     // couloir courant, dernier x, bas du dernier contenu
      const va = (x, y) => { const q = pts[pts.length - 1]; if (q && y < q[1] + 1) y = q[1] + 1; pts.push([x, y]); xp = x; };
      // Longe un bloc de contenu : on ne change de côté que si la bande vide le permet
      const longe = (x, t, b) => { if (xp !== undefined && Math.abs(xp - x) > 2 && (xp === G || xp === D) && t - bas < 90 + 2 * MARGE) x = xp; va(x, t - MARGE); va(x, b + MARGE); cote = x === G ? 'G' : 'D'; bas = b; };
      secs.forEach((s, i) => {
        const e = ems[i], fil = k => s.querySelector('[data-fil=' + k + ']');
        if (i === 0) {
          const b = boite(s); va(W / 2, b.b - 170); bas = b.b - 170 - MARGE; cote = 'D'; return;
        }
        const photos = fil('photos'), sc = fil('scene'), coeur = fil('coeur');
        const autre = cote === 'G' ? D : G;
        if (photos) {
          const t = emprise(fil('titre')), p = boite(photos);
          longe(cote === 'G' ? G : D, t.t, t.b); va(W / 2, p.t - 2); va(W / 2, p.b + 2); bas = p.b; cote = 'C';
        } else if (sc) {
          const z = boite(sc), a = boite(s.querySelector('.ancre')), hv = innerHeight - 64, q = boite(fil('suite')), suite = { t: q.t + 30, b: q.b - 30 };
          const demi = Math.min(a.h / 2, hv * .36);
          va(a.x, z.t + hv / 2 - demi); // les points prennent le relais
          yTrou = [z.t + hv / 2 - demi, z.b - hv / 2 + demi];
          pts = []; listes.push(pts); xp = undefined;
          va(a.x, yTrou[1]); va(D, suite.t - MARGE); va(D, suite.b + MARGE); bas = suite.b; cote = 'D';
        } else if (coeur) {
          const q = boite(coeur), c = s.querySelector('.orb-choix') || s.querySelector('.h2'), ch = emprise(c);
          longe(cote === 'G' ? G : D, e.t, ch.b); va(q.x, q.y); va(G, q.b + 90); bas = Math.max(q.b + 90, e.b - 60); cote = 'G'; xp = G;
        } else if (s.contains(bouton())) {
          longe(autre, e.t, btn.t - 60);
        } else {
          // « Un processus clair » suit les bénéfices : le courant reste à gauche
          const apresCoeur = secs[i - 1] && secs[i - 1].querySelector('[data-fil=coeur]');
          longe(apresCoeur ? G : cote === 'C' ? G : autre, e.t, e.b);
        }
      });
      while (pts.length > 2 && pts[pts.length - 1][1] > btn.y - 120) pts.pop();
      const x = pts[pts.length - 1][0]; va(x, btn.y - 120); pts.fin = [x === G ? btn.g : btn.d, btn.y, x];
    }
    main.classList.remove('mesure');
    gT.textContent = ''; troncons = []; X = []; Y = []; LT = 0;
    listes.forEach(l => {
      let d = 'M' + l[0].join(' ');
      for (let i = 1; i < l.length; i++) { const [x1, y1] = l[i - 1], [x2, y2] = l[i], k = (y2 - y1) * .5; d += x1 === x2 ? ' L' + x2 + ' ' + y2 : ' C' + x1 + ' ' + (y1 + k) + ' ' + x2 + ' ' + (y2 - k) + ' ' + x2 + ' ' + y2; }
      if (l.fin) { const [fx, fy, dx] = l.fin; d += ' C' + dx + ' ' + fy + ' ' + (dx + (fx - dx) * .3) + ' ' + fy + ' ' + fx + ' ' + fy; }
      const p = ['fil-fond', 'fil-halo', 'fil-vif'].map(c => { const e = document.createElementNS(NS, 'path'); e.setAttribute('class', c); e.setAttribute('d', d); gT.append(e); return e; });
      const L = p[2].getTotalLength(), n = Math.floor(L / PAS); p[1].style.strokeDasharray = p[2].style.strokeDasharray = L;
      troncons.push({ p, L, d0: X.length * PAS });
      for (let i = 0; i <= n; i++) { const q = p[2].getPointAtLength(i * PAS); X.push(q.x); Y.push(q.y); }
    });
    LT = (X.length - 1) * PAS;
    peindre(true);
  }
  function longueurA(y) { let a = 0, b = Y.length - 1; if (y <= Y[0]) return 0; if (y >= Y[b]) return LT; while (b - a > 1) { const m = (a + b) >> 1; Y[m] <= y ? a = m : b = m; } return (a + (Y[b] - Y[a] < 60 ? (y - Y[a]) / (Y[b] - Y[a] || 1) : 0)) * PAS; }
  const point = l => { const f = borne(l / PAS, 0, X.length - 1), i = Math.floor(f), j = Math.min(i + 1, X.length - 1), k = Math.hypot(X[j] - X[i], Y[j] - Y[i]) > PAS * 3 ? 0 : f - i; return [X[i] + (X[j] - X[i]) * k, Y[i] + (Y[j] - Y[i]) * k, i]; };
  function peindre(sec) {
    if (!Y.length) return;
    const hM = -main.getBoundingClientRect().top, y = reduit ? 1e9 : hM + innerHeight * .62, cible = longueurA(y);
    vu = sec ? cible : Math.abs(cible - vu) > 6000 ? cible : vu + (cible - vu) * .16;
    troncons.forEach(t => { const o = t.L - borne(vu - t.d0, 0, t.L); t.p[1].style.strokeDashoffset = o; t.p[2].style.strokeDashoffset = o; });
    const pt = point(vu); tete.setAttribute('transform', 'translate(' + pt[0] + ' ' + pt[1] + ')');
    const bords = troncons.some(t => Math.abs(vu - t.d0) < 5 || Math.abs(vu - t.d0 - t.L) < 5);
    tete.style.opacity = bords ? 0 : 1;
    const yT = yTrou && y > yTrou[0] && y < yTrou[1] ? y : pt[1];
    main.querySelectorAll(':scope > .relative .z-50').forEach(e => e.classList.toggle('allume', boite(e).y < yT));
    if (boitePans) { const b = boite(boitePans); boitePans.classList.toggle('vive', yT > b.t - 6); pans.forEach((p, i) => { const q = boite(p), horiz = innerWidth >= 1024; p.style.setProperty('--charge', horiz ? borne((yT - b.t) / b.h * 1.15 * 3 - i) : borne((yT - q.t) / q.h)); }); }
    bouton().classList.toggle('charge', vu > LT - 6);
  }

  // ─────────── LA MATIÈRE
  const toile = document.getElementById('matiere');
  let matiere = null;
  if (toile && typeof THREE !== 'undefined') { try { matiere = creerMatiere(); } catch (e) { matiere = null; } }
  function creerMatiere() {
    const petit = innerWidth < 768, NX = petit ? 26 : 44, NY = petit ? 40 : 60, N = NX * NY, GR = 150, D = 920, TAN = Math.tan(Math.PI / 6);
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 1, 10000); cam.position.set(0, 355, 1220);
    const rendu = new THREE.WebGLRenderer({ canvas: toile, alpha: true, antialias: true }), dpr = Math.min(devicePixelRatio, 2); rendu.setPixelRatio(dpr);
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3).fill(1), at = new Float32Array(N * 2);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('couleur', new THREE.BufferAttribute(col, 3)); geo.setAttribute('at', new THREE.BufferAttribute(at, 2));
    const mat = new THREE.ShaderMaterial({
      uniforms: { k: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false,
      vertexShader: 'attribute vec3 couleur;attribute vec2 at;varying vec4 v;uniform float k;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float z=-m.z;gl_PointSize=at.x*k/z;v=vec4(couleur,at.y*(1.-smoothstep(2000.,10000.,z)));gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying vec4 v;void main(){float r=length(gl_PointCoord-.5);float a=v.a*(1.-smoothstep(.36,.5,r));if(a<.004)discard;gl_FragColor=vec4(v.rgb,a);}',
    });
    const nuage = new THREE.Points(geo, mat); nuage.frustumCulled = false; sc.add(nuage);
    const al = new Float32Array(N * 5).map(Math.random), gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    const jit = new Float32Array(N).map(gauss);
    const F = {};
    F.ecran = (() => { const a = []; const seg = (x1, y1, x2, y2) => { const t = Math.random(); a.push(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 0); }; const bd = [[-1, .72, 1, .72], [1, .72, 1, -.72], [1, -.72, -1, -.72], [-1, -.72, -1, .72]]; for (let i = 0; i < N; i++) { const k = i % 20; if (k < 7) seg(...bd[Math.floor(Math.random() * 4)]); else if (k < 9) seg(-1, .52, 1, .52); else if (k < 10) seg(-.5, .52, -.5, -.72); else if (k < 13) { const r = Math.floor(Math.random() * 5); a.push(-.92 + Math.random() * .32, .36 - r * .2 + gauss() * .025, .05); } else { const r = Math.floor(Math.random() * 4); a.push(-.38 + Math.random() * (r % 2 ? 1.1 : 1.28), .3 - r * .27 + (Math.random() - .5) * .13, .1); } } return a; })();
    // L'anneau porte les cinq étapes : cinq amas posés au même endroit que leurs noms
    F.anneau = (() => { const a = []; for (let i = 0; i < N; i++) { if (true) { const u = Math.random() * 6.283, r = 1 + gauss() * .022; a.push(r * Math.cos(u), r * Math.sin(u), gauss() * .03); } else { const n = (-90 + 72 * (Math.floor(i / 10) % 5)) * Math.PI / 180, u = Math.random() * 6.283, v = Math.acos(2 * Math.random() - 1), r = .085; a.push(Math.cos(n) + r * Math.sin(v) * Math.cos(u), -Math.sin(n) + r * Math.sin(v) * Math.sin(u), r * Math.cos(v)); } } return a; })();
    F.desordre = (() => { const a = []; for (let i = 0; i < N; i++) a.push(gauss() * 1.12, gauss() * 1.02, gauss() * .8); return a; })();
    F.eclair = (() => { const P = [[13, 2], [3, 14], [12, 14], [11, 22], [21, 10], [12, 10]].map(([x, y]) => [(x - 12) / 10, (12 - y) / 10]); const dans = (x, y) => { let c = false; for (let i = 0, j = 5; i < 6; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; }; const a = []; while (a.length < N * 3) { if ((a.length / 3) % 3 < 1) { const k = Math.floor(Math.random() * 6), p = P[k], q = P[(k + 1) % 6], t = Math.random(); a.push(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0); } else { const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1; if (dans(x, y)) a.push(x, y, gauss() * .08); } } return a; })();
    const hero = document.querySelector('.hero'), ancreSc = scene && scene.querySelector('.ancre');
    let W, H, pitch = 0, t = 0, forme = null, pAnc = 0, pScroll = scrollY, pT = 0, prec = new Float32Array(N), premier = true;
    function cadrer() {
      W = innerWidth; H = innerHeight; rendu.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); mat.uniforms.k.value = H * dpr / (2 * TAN);
      const rep = document.getElementById('repere-hero');
      const part = rep ? borne((rep.getBoundingClientRect().bottom + scrollY + 28) / H, .5, .92) : .72;
      pitch = Math.atan((part - .5) * 2 * TAN); cam.rotation.x = pitch;
      if (rep) toile.dataset.horizonPx = String(Math.round(part * H));
    }
    cadrer(); addEventListener('resize', cadrer); addEventListener('load', cadrer); if (document.fonts) document.fonts.ready.then(() => { if (scrollY < 10) cadrer(); });
    for (let i = 0; i < N; i++) { pos[i * 3] = Math.floor(i / NY) * GR - NX * GR / 2; pos[i * 3 + 2] = (i % NY) * GR - NY * GR / 2; at[i * 2] = 8; }
    return function image() {
      if (document.hidden) return;
      const now = performance.now(), dt = Math.min(4, pT ? (now - pT) / 16.67 : 1); pT = now; if (!reduit) t += dt;
      const hH = hero ? hero.offsetHeight : 0, off = hero ? Math.min(scrollY, hH + H) : 0, k2 = 2 * TAN * D, u = k2 / H, co = Math.cos(pitch), si = Math.sin(pitch);
      cam.setViewOffset(W, H, 0, off, W, H);
      const qHero = hero ? borne((scrollY - 10) / (hH * .4)) : 1;
      const serre = innerWidth < 1024;
      // Quelle forme ?
      let f = 'fil', cx = 0, cy = 0, ech = 0;
            // L'éclair de points sous le dernier bouton est retiré (2026-12-01) : la matière reste dans le courant
      if (scene) {
        const r = scene.getBoundingClientRect();
        if (r.top < H * .5 && r.bottom > H * .55) {
          const a = ancreSc.getBoundingClientRect(); f = scene.querySelectorAll('.sc')[+scene.dataset.k || 0].dataset.formeScene; cx = a.left + a.width / 2; cy = a.top + a.height / 2;
          ech = f === 'anneau' ? rayon() : Math.min(a.width, a.height * 1.15) * .46;
        }
      }
      const change = f !== forme; forme = f;
      const dFil = ((pScroll - scrollY) + (off - (pScroll === scrollY ? off : Math.min(pScroll, hH + H)) * (hero ? 1 : 0)));
      const ancY = cy + off, dAnc = change ? 0 : ancY - pAnc; pAnc = ancY; pScroll = scrollY;
      // Pixel d'écran vers l'espace 3D, à la profondeur D de la caméra inclinée
      const aspect = cam.aspect, mr = main.getBoundingClientRect();
      const tour = reduit ? 0 : Math.sin(t * .0054) * .32, cT = Math.cos(tour), sT = Math.sin(tour), plat = f === 'anneau' || f === 'eclair';
      const lA = Y.length ? longueurA(-mr.top - 80) : 0, lB = vu, P = petit ? 1800 : 2600;
      for (let i = 0; i < N; i++) {
        const j = i * 3, r0 = al[i * 5], r1 = al[i * 5 + 1], r2 = al[i * 5 + 2], r3 = al[i * 5 + 3];
        let x, y, z, s, a, cr = 1, cg = 1, cb = 1, e, dy = 0;
        if (hero && (f === 'fil') && r3 >= qHero) {
          const ix = Math.floor(i / NY), iy = i % NY, n = t * .06; x = ix * GR - NX * GR / 2; z = iy * GR - NY * GR / 2; y = Math.sin((ix + n) * .3) * 50 + Math.sin((iy + n) * .5) * 50;
          s = 8; a = .8; e = .06;
        } else {
          let px, py, pz = 0;
          if (f === 'fil') {
            let l = lA + (((r0 * P + t * (.8 + r1 * 1.5)) - lA) % P + P) % P; const dehors = l > lB || lB < 8; if (dehors) l = lB;
            const q = point(l), k = q[2], k2_ = Math.min(k + 1, X.length - 1), tx = X[k2_] - X[k], ty = Y[k2_] - Y[k], n = Math.hypot(tx, ty) || 1, J = jit[i] * (serre ? 4 : 5 + 14 * r2);
            px = mr.left + q[0] - ty / n * J; py = mr.top + q[1] + tx / n * J;
            const vif = r2 < .55; s = u * (vif ? 2.4 + r1 * 2.8 : 1.6); a = dehors ? 0 : vif ? .4 + r1 * .6 : .2 + r1 * .25;
            if (l < prec[i] - 400 && !change) { e = 1; a = 0; } else e = .22; prec[i] = l; dy = dFil;
            const w = r1 * r1 * .7; cr = 1; cg = .75 + .25 * w; cb = .14 + .86 * w;
          } else {
            prec[i] = 0; let lx = F[f][j], ly = F[f][j + 1], lz = F[f][j + 2];
            if (f === 'desordre' && !reduit) { lx += Math.sin(t * .03 + i) * .03; ly += Math.cos(t * .024 + i * 1.7) * .03; }
            const rx = plat ? lx : lx * cT + lz * sT; pz = (plat ? lz : -lx * sT + lz * cT) * ech; px = cx + rx * ech; py = cy - ly * ech; s = 7 * (.7 + r1 * .5); a = f === 'desordre' ? .55 + r1 * .3 : .8; e = .05 + r1 * .06; dy = dAnc;
            if (f === 'anneau' && i % 9 === 0) { cg = .75; cb = .14; } else if (f === 'ecran') { cr = .93; cg = .9; cb = .82; }
          }
          // Le relief se joue autour du centre de la forme, sinon elle se déforme loin de l'axe de la caméra
          const prof = (D - pz * u) / D, qx = pz ? cx + (px - cx) / prof : px, qy = pz ? cy + (py - cy) / prof : py;
          const xc = (qx / W - .5) * k2 * aspect * prof, yc = (.5 - (qy + off) / H) * k2 * prof, zc = -D * prof;
          x = xc; y = 355 + yc * co - zc * si; z = 1220 + yc * si + zc * co;
          const d = -dy * u; pos[j + 1] += d * co; pos[j + 2] += d * si;
        }
        if (reduit || premier) e = 1; else if (e < 1) e = 1 - Math.pow(1 - e, dt);
        pos[j] += (x - pos[j]) * e; pos[j + 1] += (y - pos[j + 1]) * e; pos[j + 2] += (z - pos[j + 2]) * e;
        const m = i * 2, v = e === 1 && !premier && !reduit ? 1 : 1 - Math.pow(.9, dt); at[m] += (s - at[m]) * v; at[m + 1] += (a - at[m + 1]) * (premier || reduit ? 1 : v);
        col[j] += (cr - col[j]) * .08; col[j + 1] += (cg - col[j + 1]) * .08; col[j + 2] += (cb - col[j + 2]) * .08;
      }
      premier = false;
      geo.attributes.position.needsUpdate = geo.attributes.couleur.needsUpdate = geo.attributes.at.needsUpdate = true;
      rendu.render(sc, cam);
    };
  }

  (function boucle() { lumiere(); scenes(); peindre(); if (matiere) matiere(); requestAnimationFrame(boucle); })();
  let tm; const plus = () => { clearTimeout(tm); tm = setTimeout(tracer, 120); };
  addEventListener('resize', plus); addEventListener('load', plus); if (document.fonts) document.fonts.ready.then(plus); new ResizeObserver(plus).observe(main); tracer();
})();

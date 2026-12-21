/* Area-96 — interactions légères (le site reste utilisable sans JS). */
(() => {
  // Menu mobile
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav-principale');
  if (btn && nav) {
    const set = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
    nav.addEventListener('click', (e) => e.target.closest('a') && set(false));
    matchMedia('(min-width: 1181px)').addEventListener('change', (m) => m.matches && set(false));
  }

  // Apparition au défilement
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      }),
      { rootMargin: '0px 0px -8% 0px' },
    );
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('is-in'));
  }

  // Ouvre le dossier ciblé par l'ancre (#securite, #mtf…)
  const openTarget = () => {
    const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el && el.tagName === 'DETAILS') { el.open = true; el.classList.add('is-in'); }
  };
  openTarget();
  addEventListener('hashchange', openTarget);

  // Horloge du site (heure de Paris)
  const clock = document.getElementById('clock');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const tick = () => { clock.textContent = `HEURE SITE ${fmt.format(new Date())}`; };
    tick();
    setInterval(tick, 1000);
  }

  // Sommaire du règlement : section active
  const toc = document.querySelectorAll('.toc a');
  if (toc.length && 'IntersectionObserver' in window) {
    const map = new Map([...toc].map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (en.isIntersecting) {
          toc.forEach((a) => a.classList.remove('is-active'));
          map.get(en.target.id)?.classList.add('is-active');
        }
      }),
      { rootMargin: '-30% 0px -60% 0px' },
    );
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }
})();

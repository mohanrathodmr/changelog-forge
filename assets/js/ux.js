/* Presentation layer only — no app state lives here.
   Scroll reveal, hero parallax + sparks, magnetic buttons, nav state,
   and the hero CTA that runs the real sample through the studio. */
document.documentElement.classList.add('js');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;

/* reveal on scroll */
const io = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));
/* safety: above-the-fold content must never wait on the observer */
requestAnimationFrame(() => document.querySelectorAll('.hero .reveal')
  .forEach(el => el.classList.add('in')));
setTimeout(() => document.querySelectorAll('.hero .reveal')
  .forEach(el => el.classList.add('in')), 700);

/* nav state + hero parallax (single rAF-throttled scroll handler) */
const nav = document.getElementById('topnav');
const heroImg = document.querySelector('.hero-img');
const plate = document.querySelector('.hero-plate');
let ticking = false;
function onScroll() {
  const y = scrollY;
  nav.classList.toggle('scrolled', y > 40);
  if (!reduced && y < innerHeight * 1.15) {
    if (heroImg) heroImg.style.transform = `scale(1.06) translateY(${y * 0.22}px)`;
    if (plate) plate.style.translate = `0 ${y * -0.08}px`;
  }
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* magnetic buttons — pull toward cursor, spring back on leave */
if (finePointer && !reduced) {
  document.querySelectorAll('.magnetic').forEach(btn => {
    btn.addEventListener('pointermove', e => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      btn.style.transform = `translate(${dx * 0.22}px, ${dy * 0.32 - 2}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  });
}

/* hero CTA runs the genuine sample, then takes you to the intake */
document.getElementById('heroSample')?.addEventListener('click', () => {
  document.getElementById('sampleBtn')?.click();
  document.getElementById('intake')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
});

/* rising forge sparks over the hero photograph */
const canvas = document.getElementById('sparks');
if (canvas && !reduced) {
  const ctx = canvas.getContext('2d');
  let W, H, sparks = [], running = true;
  const spawn = seed => ({
    x: Math.random() * W, y: seed ? Math.random() * H : H + 6,
    r: 0.8 + Math.random() * 2.1, vy: -(0.35 + Math.random() * 1.15),
    vx: (Math.random() - 0.5) * 0.45, life: 0, max: 260 + Math.random() * 320,
    hue: 18 + Math.random() * 22,
  });
  function resize() {
    W = canvas.width = canvas.offsetWidth; H = canvas.height = canvas.offsetHeight;
    sparks = Array.from({ length: Math.min(90, W / 16) }, () => spawn(true));
  }
  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      s.x += s.vx + Math.sin((s.life + i * 40) / 34) * 0.35;
      s.y += s.vy; s.life++;
      const fade = Math.sin(Math.min(s.life / s.max, 1) * Math.PI);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283);
      ctx.fillStyle = `hsla(${s.hue},100%,${58 + fade * 14}%,${fade * 0.85})`;
      ctx.fill();
      if (s.y < -8 || s.life > s.max) sparks[i] = spawn(false);
    }
    requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => {
    const was = running; running = e.isIntersecting;
    if (running && !was) frame();
  }).observe(canvas);
  addEventListener('resize', resize); resize(); frame();
}

/* ---------- Anime.js layer (CDN, MIT) ----------
   Enhances, never gates: if the CDN is unreachable or reduced motion is
   preferred, the CSS/IO reveals above carry the page on their own. */
const animeLib = window.anime;
if (animeLib && !reduced) {
  /* hero entrance: staggered rise, spring-settled plate */
  animeLib.timeline({ easing: 'easeOutExpo' })
    .add({ targets: '.hero .eyebrow', opacity: [0, 1], translateY: [26, 0], duration: 900 })
    .add({ targets: '.hero-title .line', opacity: [0, 1], translateY: [70, 0],
           duration: 1150, delay: animeLib.stagger(130) }, '-=620')
    .add({ targets: '.hero .lede, .hero-ctas, .hero-meta', opacity: [0, 1],
           translateY: [34, 0], duration: 900, delay: animeLib.stagger(120) }, '-=700')
    .add({ targets: '.hero-plate', opacity: [0, 1], translateY: [60, 0], rotate: [4, 1.6],
           duration: 1400, easing: 'spring(1, 72, 11, 0)' }, '-=800');

  /* staggered scroll reveals for grouped children */
  const staggerIO = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      animeLib({ targets: e.target.children, opacity: [0, 1], translateY: [36, 0],
                 duration: 850, delay: animeLib.stagger(90), easing: 'easeOutExpo' });
      staggerIO.unobserve(e.target);
    }
  }, { threshold: 0.18 });
  document.querySelectorAll('.bento, .rules').forEach(el => staggerIO.observe(el));

  /* honest numbers count up once, in view */
  const countIO = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const end = +e.target.dataset.count, obj = { v: 0 };
      animeLib({ targets: obj, v: end, round: 1, duration: 1100, easing: 'easeOutExpo',
                 update: () => { e.target.textContent = obj.v; } });
      countIO.unobserve(e.target);
    }
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach(el => countIO.observe(el));
}

/* magnetic spring-back via Anime.js when present */
if (animeLib && finePointer && !reduced) {
  document.querySelectorAll('.magnetic').forEach(btn => {
    btn.addEventListener('pointerleave', () => {
      animeLib({ targets: btn, translateX: 0, translateY: 0,
                 duration: 700, easing: 'spring(1, 90, 12, 0)' });
    });
  });
}

/* spotlight follows the cursor across the hero photograph */
const spotlight = document.getElementById('heroSpotlight');
if (spotlight && finePointer && !reduced) {
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    spotlight.style.left = `${e.clientX - r.left}px`;
    spotlight.style.top = `${e.clientY - r.top}px`;
  });
}

/* rotating verb in the bento tile (static under reduced motion) */
const verbEl = document.getElementById('verbRotator');
if (verbEl && !reduced) {
  const verbs = ['parse', 'group', 'stamp', 'ship'];
  let vi = 0;
  setInterval(() => {
    vi = (vi + 1) % verbs.length;
    if (animeLib) {
      animeLib.timeline({ easing: 'easeOutExpo' })
        .add({ targets: verbEl, opacity: [1, 0], translateY: [0, -14], duration: 260,
               complete: () => { verbEl.textContent = verbs[vi]; } })
        .add({ targets: verbEl, opacity: [0, 1], translateY: [16, 0], duration: 420 });
    } else {
      verbEl.textContent = verbs[vi];
    }
  }, 2400);
}

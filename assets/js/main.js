import { startField } from './gl.js';
// Oficina da IA · main.js (ES module, sem dependências)

const menu = document.getElementById('menu');

// Fecha o menu mobile (Popover API) ao escolher um link
if (menu) {
  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link && menu.matches(':popover-open')) menu.hidePopover();
  });
}

// Destaca no menu a seção visível
const links = new Map(
  [...document.querySelectorAll('.site-nav__list a[href^="#"]')].map((a) => [a.hash.slice(1), a])
);
if ('IntersectionObserver' in window && links.size) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const link = links.get(entry.target.id);
        if (!link) return;
        if (entry.isIntersecting) {
          links.forEach((a) => a.removeAttribute('aria-current'));
          link.setAttribute('aria-current', 'true');
        }
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  links.forEach((_, id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}

// Formulário: monta um e-mail no app do visitante. Nada é enviado a servidor.
const form = document.getElementById('form-contato');
if (form) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const subject = `Contato pelo site: ${data.get('empresa')} (${data.get('area')})`;
    const body = [
      `Nome: ${data.get('nome')}`,
      `Telefone: ${data.get('telefone')}`,
      `Empresa: ${data.get('empresa')}`,
      `Área: ${data.get('area')}`,
      '',
      'O que quero melhorar:',
      data.get('mensagem'),
    ].join('\n');
    const status = form.querySelector('.form__status');
    if (status) status.textContent = 'Abrindo o seu app de e-mail…';
    window.location.href = `mailto:contato@oficinadaia.com.br?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

// ---------- Campo 3D de fundo ----------
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector('.motion-toggle');
const glCanvas = document.querySelector('.gl');
const field = glCanvas ? startField(glCanvas, {
  keys: [
    { sel: '.hero', shape: 4, color: '#DB0077' },
    { sel: '#quem-somos', shape: 0, color: '#C21F9B' },
    { sel: '#dados', shape: 1, color: '#E58AC4' },
    { sel: '#metodo', shape: 2, color: '#DB0077' },
    { sel: '#aplicacoes', shape: 3, color: '#C21F9B' },
    { sel: '#decidir', shape: 2, color: '#E58AC4' },
    { sel: '#capacitacao', shape: 3, color: '#DB0077' },
    { sel: '#contato', shape: 4, color: '#DB0077' },
    { sel: '.page-hero', shape: 4, color: '#DB0077' }, { sel: '#cursos', shape: 3, color: '#C21F9B' }, { sel: '#certificacoes', shape: 1, color: '#E58AC4' }, { sel: '#empresas', shape: 2, color: '#DB0077' },
  ],

}) : null;
if (!field) document.documentElement.classList.add('no-gl');

// ---------- Cor da marca (kit v3): magenta vivo #DB0077 nas partículas ----------
field?.setAccent('#DB0077');

let paused = reduce.matches;
const applyMotion = () => {
  if (!field) return;
  paused ? field.pause() : field.play();
  toggle?.setAttribute('aria-pressed', String(paused));
  toggle?.setAttribute('aria-label', paused ? 'Retomar animação de fundo' : 'Pausar animação de fundo');
};
toggle?.addEventListener('click', () => { paused = !paused; applyMotion(); });
reduce.addEventListener('change', () => { paused = reduce.matches; applyMotion(); });
applyMotion();

// A página sem esfera (privacidade) não mostra o campo de partículas
if (glCanvas && !document.querySelector('.hero, .page-hero')) document.body.classList.add('sem-esfera');

// ---------- Abas das aplicações (sem JS, todas ficam visíveis) ----------
document.querySelectorAll('[data-tabs]').forEach((root) => {
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    window.ScrollTrigger?.refresh();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      select(tabs[(i + step + tabs.length) % tabs.length], true);
    });
  });
  root.classList.add('tabs--lista');
  root.classList.add('is-ready');
  select(tabs[0]);
});

// ---------- Movimento de interface (GSAP) ----------
const splitWords = (el) => {
  if (el.dataset.split) return [];
  el.dataset.split = '1';
  const words = [];
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const outer = document.createElement('span'); outer.className = 'w';
          const inner = document.createElement('span'); inner.className = 'w__i'; inner.textContent = part;
          outer.append(inner); frag.append(outer); words.push(inner);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  return words;
};

window.addEventListener('load', () => {
  field?.refresh();
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    document.documentElement.classList.add('motion-ok');

    // Título do hero: palavras sobem por trás de uma máscara
    const heroWords = splitWords(document.querySelector('.hero__title, .page-hero__title') || document.createElement('i'));
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
    intro.from(heroWords, { yPercent: 115, rotate: 4, duration: 1.4, stagger: 0.06 })
      .from('.hero__side > *, .page-hero__lead, .page-hero__actions, .crumbs', { y: 24, opacity: 0, filter: 'blur(8px)', duration: 1.2, stagger: 0.1 }, '-=1.0')
      .from('.site-header', { y: -20, opacity: 0, duration: 1 }, 0);

    // Títulos de seção: mesmo vocabulário, disparado pelo scroll
    document.querySelectorAll('main h2').forEach((h) => {
      const w = splitWords(h);
      gsap.from(w, { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.035, scrollTrigger: { trigger: h, start: 'top 85%' } });
    });
    // Blocos de conteúdo entram com profundidade
    ScrollTrigger.batch('.section__lead, .stat, .tl__item, .tabs, .acad, .q, .card, .app, .academy, .course, .partner, .person, .step, .panel, .cta-strip, .spotlight__inner > *, .faq details, .contact__copy > *, .form, .cert, .bars li, .flow li, .specs > div', {
      start: 'top 88%',
      onEnter: (els) => gsap.fromTo(els, { y: 50, opacity: 0, rotateX: -12, transformPerspective: 900, transformOrigin: '50% 0%' }, { y: 0, opacity: 1, rotateX: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true }),
    });

    // Números contam até o valor
    document.querySelectorAll('.stat__num').forEach((el) => {
      const m = el.textContent.trim().match(/^(\d+)(.*)$/);
      if (!m) return;
      const end = Number(m[1]), suffix = m[2], o = { v: 0 };
      ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true,
        onEnter: () => gsap.to(o, { v: end, duration: 1.8, ease: 'expo.out', onUpdate: () => { el.textContent = Math.round(o.v) + suffix; } }) });
    });

    // Sócios: foto com parallax e cor ao entrar
    document.querySelectorAll('.partner, .person').forEach((el) => {
      ScrollTrigger.create({ trigger: el, start: 'top 70%', once: true, onEnter: () => el.classList.add('is-in') });
      const img = el.querySelector('.partner__media img, .person__media img');
      if (img) gsap.fromTo(img, { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });

  // Desktop com mouse: faixa horizontal do método, cartões 3D e botões magnéticos
  mm.add('(min-width: 1040px) and (prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
    const tilt = (el) => {
      const qx = gsap.quickTo(el, 'rotateY', { duration: 0.6, ease: 'power3.out' });
      const qy = gsap.quickTo(el, 'rotateX', { duration: 0.6, ease: 'power3.out' });
      gsap.set(el, { transformPerspective: 900 });
      const move = (e) => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        qx((x - 0.5) * 10); qy((0.5 - y) * 10);
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      };
      const leave = () => { qx(0); qy(0); };
      el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
      return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
    };
    const offs = [...document.querySelectorAll('.course, .card, .person')].map((el) => { el.classList.add('is-tilt'); return tilt(el); });

    const mag = (el) => {
      const qx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' }), qy = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
      const move = (e) => { const r = el.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.25); qy((e.clientY - r.top - r.height / 2) * 0.35); };
      const leave = () => { qx(0); qy(0); };
      el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
      return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
    };
    const offs2 = [...document.querySelectorAll('.btn')].map(mag);
    return () => [...offs, ...offs2].forEach((f) => f());
  });

  ScrollTrigger.addEventListener('refresh', () => field?.refresh());
  ScrollTrigger.refresh();
});

// Capacitação: logos oficiais
document.getElementById('capacitacao')?.classList.add('com-logos');

// ---------- Time: janela com a trajetória de cada pessoa ----------
{
  const dlg = document.getElementById('bio');
  const cards = [...document.querySelectorAll('.crew__btn')];
  if (dlg && cards.length && typeof dlg.showModal === 'function') {
    let cur = 0;
    const fill = (i) => {
      cur = (i + cards.length) % cards.length;
      const c = cards[cur];
      const img = c.querySelector('img');
      const data = c.parentElement.querySelector('.crew__data');
      const foto = dlg.querySelector('#bio-foto');
      foto.src = img.currentSrc || img.src;
      foto.alt = img.alt;
      dlg.querySelector('#bio-nome').textContent = c.querySelector('strong').textContent;
      dlg.querySelector('#bio-cargo').textContent = data.querySelector('[data-cargo]').textContent;
      dlg.querySelector('#bio-txt').textContent = data.querySelector('[data-txt]').textContent;
      dlg.querySelector('#bio-pos').textContent = `${cur + 1} de ${cards.length}`;
    };
    cards.forEach((c, i) => c.addEventListener('click', () => { fill(i); dlg.showModal(); }));
    dlg.querySelector('[data-bio-prev]').addEventListener('click', () => fill(cur - 1));
    dlg.querySelector('[data-bio-next]').addEventListener('click', () => fill(cur + 1));
    dlg.querySelectorAll('[data-bio-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); fill(cur - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); fill(cur + 1); }
    });
  }
}

// ---------- "Depois do projeto": carrossel em ciclo (1, 2, 3, 4, 1, 2…) ----------
{
  const root = document.querySelector('.gan');
  const track = root && root.querySelector('.gan__track');
  const base = track ? [...track.querySelectorAll('.gan__card')] : [];
  if (base.length) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const n = base.length;
    // três voltas de cards: cópias antes e depois, para o ciclo nunca acabar
    const before = base.map((c) => c.cloneNode(true));
    const after = base.map((c) => c.cloneNode(true));
    [...before, ...after].forEach((c) => { c.setAttribute('aria-hidden', 'true'); c.inert = true; });
    before.forEach((c) => track.insertBefore(c, base[0]));
    after.forEach((c) => track.appendChild(c));
    const cards = [...track.querySelectorAll('.gan__card')];
    let abs = n, timer = null, hover = false, visible = true, jumping = false, idle = 0;
    root.classList.add('is-js', 'gan--a');

    const ctl = document.createElement('div');
    ctl.className = 'gan__ctl';
    ctl.innerHTML = '<button type="button" class="gan__btn" data-prev aria-label="Anterior">&larr;</button><div class="gan__dots" role="tablist" aria-label="Escolher"></div><button type="button" class="gan__btn" data-next aria-label="Próximo">&rarr;</button>';
    const dots = ctl.querySelector('.gan__dots');
    base.forEach((c, i) => {
      const d = document.createElement('button');
      d.type = 'button'; d.className = 'gan__dot'; d.setAttribute('aria-label', `Ir para ${i + 1} de ${n}`);
      d.addEventListener('click', () => { let k = (i - (abs % n) + n) % n; if (k > n / 2) k -= n; go(abs + k, true); });
      dots.appendChild(d);
    });
    root.appendChild(ctl);

    const left = (i) => cards[i].offsetLeft - cards[0].offsetLeft - (track.clientWidth - cards[i].offsetWidth) / 2;
    const paint = () => {
      cards.forEach((c, i) => c.classList.toggle('is-active', i === abs));
      [...dots.children].forEach((d, i) => d.classList.toggle('is-on', i === abs % n));
    };
    const go = (i, user) => {
      abs = Math.max(0, Math.min(cards.length - 1, i));
      track.scrollTo({ left: left(abs), behavior: reduced ? 'auto' : 'smooth' });
      paint();
      if (user) restart();
    };
    // fora da volta do meio: volta para o mesmo card, sem animação
    const recenter = () => {
      if (abs >= n && abs < 2 * n) return;
      const to = abs < n ? abs + n : abs - n;
      jumping = true;
      track.style.scrollSnapType = 'none';
      abs = to;
      track.scrollLeft = left(abs);
      paint();
      requestAnimationFrame(() => { track.style.scrollSnapType = ''; jumping = false; });
    };
    ctl.querySelector('[data-prev]').addEventListener('click', () => go(abs - 1, true));
    ctl.querySelector('[data-next]').addEventListener('click', () => go(abs + 1, true));

    track.addEventListener('scroll', () => {
      if (jumping) return;
      clearTimeout(idle);
      const x = track.scrollLeft + track.clientWidth / 2 + cards[0].offsetLeft;
      let best = 0, d = Infinity;
      cards.forEach((c, i) => { const k = Math.abs(c.offsetLeft + c.offsetWidth / 2 - x); if (k < d) { d = k; best = i; } });
      if (best !== abs) { abs = best; paint(); }
      idle = setTimeout(recenter, 140);
    }, { passive: true });

    const tick = () => { if (!hover && visible) go(abs + 1, false); };
    const start = () => { if (!reduced && !timer) timer = setInterval(tick, 4500); };
    const stop = () => { clearInterval(timer); timer = null; };
    const restart = () => { stop(); start(); };
    root.addEventListener('mouseenter', () => { hover = true; });
    root.addEventListener('mouseleave', () => { hover = false; });
    root.addEventListener('focusin', () => { hover = true; });
    root.addEventListener('focusout', () => { hover = false; });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(abs + 1, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(abs - 1, true); }
    });
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0.3 }).observe(root);
    track.scrollLeft = left(abs);
    paint(); start();
  }
}

// ---------- Caminho Ferramenta → Método → Resultado ----------
{
  const via = document.querySelector('.via');
  if (via) {
    via.classList.add('is-js');
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { via.classList.add('is-in'); io.disconnect(); } }, { threshold: 0.45 });
      io.observe(via);
    } else via.classList.add('is-in');
  }
}

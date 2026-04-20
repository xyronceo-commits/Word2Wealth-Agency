/* ================================================================
   WORD2WEALTH AGENCY — main.js v4
   NEW: Full carousel system — touch/swipe, arrow buttons, dots,
        auto-slide, keyboard support. 7 slides each.
   ================================================================ */
'use strict';

/* ── BOOT ─────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  const meta = await fetchMeta();

  initNavbar();
  initMobileMenu();
  initScrollReveal();
  initMarquee();
  initSmoothScroll();

  if (meta) {
    applyMetaTags(meta);
    renderStats(meta.stats);
    renderServices(meta.services);
    renderPricing(meta.pricing, meta.contact.whatsappUrl);
    bindContactLinks(meta.contact);
    setCopyright(meta.site.name);
  }

  // Init carousels AFTER content is rendered
  setTimeout(() => {
    document.querySelectorAll('[data-carousel]').forEach(el => {
      initCarousel(el);
    });
    initCounters();
  }, 100);
});

/* ── 1. META ──────────────────────────────────────────────────── */
async function fetchMeta() {
  try {
    const r = await fetch('/meta.json');
    if (!r.ok) throw new Error();
    return await r.json();
  } catch { return null; }
}

/* ── 2. NAVBAR ────────────────────────────────────────────────── */
function initNavbar() {
  const nav = document.getElementById('navbar');
  if (!nav) return;
  // navbar is always solid now — no scroll class needed
  // but keep for future use
  window.addEventListener('scroll', () => {}, { passive: true });
}

/* ── 3. MOBILE MENU ───────────────────────────────────────────── */
function initMobileMenu() {
  const btn  = document.getElementById('hamburger');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;
  btn.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    menu.classList.remove('open');
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }));
}

/* ── 4. SCROLL REVEAL ─────────────────────────────────────────── */
function initScrollReveal() {
  observeReveals(document.querySelectorAll('.reveal'));
}
function observeReveals(els) {
  if (!els.length) return;
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('revealed'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.08 });
  els.forEach(el => obs.observe(el));
}

/* ── 5. MARQUEE ───────────────────────────────────────────────── */
function initMarquee() {
  const track = document.querySelector('.marquee-track');
  if (!track) return;
  const wrap = track.closest('.marquee-wrap');
  if (wrap) {
    wrap.addEventListener('mouseenter', () => track.style.animationPlayState = 'paused');
    wrap.addEventListener('mouseleave', () => track.style.animationPlayState = 'running');
  }
}

/* ── 6. SMOOTH SCROLL ─────────────────────────────────────────── */
function initSmoothScroll() {
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const t = document.querySelector(a.getAttribute('href'));
    if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
}

/* ── 7. CAROUSEL ENGINE ───────────────────────────────────────── */
function initCarousel(wrap) {
  const track    = wrap.querySelector('.carousel-track');
  const slides   = Array.from(wrap.querySelectorAll('.carousel-slide'));
  const btnPrev  = wrap.querySelector('.c-btn-prev');
  const btnNext  = wrap.querySelector('.c-btn-next');
  const dotsWrap = wrap.querySelector('.c-dots');

  if (!track || !slides.length) return;

  const total      = slides.length;
  let   current    = 0;
  let   autoTimer  = null;
  const autoDelay  = parseInt(wrap.dataset.auto || '0', 10); // ms, 0 = no auto

  // How many slides visible at once?
  function visibleCount() {
    const w = wrap.offsetWidth;
    if (w < 600)  return 1;
    if (w < 900)  return 2;
    return 3;
  }

  // Build dots
  if (dotsWrap) {
    dotsWrap.innerHTML = '';
    slides.forEach((_, i) => {
      const d = document.createElement('button');
      d.className = 'c-dot' + (i === 0 ? ' active' : '');
      d.setAttribute('aria-label', `Slide ${i + 1}`);
      d.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(d);
    });
  }

  function updateDots() {
    if (!dotsWrap) return;
    dotsWrap.querySelectorAll('.c-dot').forEach((d, i) => {
      d.classList.toggle('active', i === current);
    });
  }

  function updateButtons() {
    const vis = visibleCount();
    const maxIndex = Math.max(0, total - vis);
    if (btnPrev) btnPrev.disabled = current === 0;
    if (btnNext) btnNext.disabled = current >= maxIndex;
  }

  function goTo(index) {
    const vis      = visibleCount();
    const maxIndex = Math.max(0, total - vis);
    current        = Math.max(0, Math.min(index, maxIndex));

    // Calculate offset: each slide width + gap(20px)
    const slideW = slides[0] ? slides[0].offsetWidth : 0;
    const gap    = 20;
    const offset = current * (slideW + gap);
    track.style.transform = `translateX(-${offset}px)`;

    updateDots();
    updateButtons();
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  if (btnNext) btnNext.addEventListener('click', () => { next(); resetAuto(); });
  if (btnPrev) btnPrev.addEventListener('click', () => { prev(); resetAuto(); });

  // Touch / swipe
  let touchStartX = 0;
  let touchStartY = 0;
  let isDragging  = false;

  track.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    isDragging  = false;
  }, { passive: true });

  track.addEventListener('touchmove', e => {
    const dx = e.touches[0].clientX - touchStartX;
    const dy = e.touches[0].clientY - touchStartY;
    if (Math.abs(dx) > Math.abs(dy)) isDragging = true;
  }, { passive: true });

  track.addEventListener('touchend', e => {
    if (!isDragging) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 40) {
      dx < 0 ? next() : prev();
      resetAuto();
    }
  });

  // Mouse drag (desktop)
  let mouseStartX = 0;
  let isMouseDown = false;
  track.addEventListener('mousedown', e => {
    mouseStartX = e.clientX;
    isMouseDown = true;
    track.style.cursor = 'grabbing';
  });
  document.addEventListener('mousemove', e => {
    if (!isMouseDown) return;
    e.preventDefault();
  });
  document.addEventListener('mouseup', e => {
    if (!isMouseDown) return;
    isMouseDown = false;
    track.style.cursor = 'grab';
    const dx = e.clientX - mouseStartX;
    if (Math.abs(dx) > 40) { dx < 0 ? next() : prev(); resetAuto(); }
  });
  track.style.cursor = 'grab';

  // Keyboard
  wrap.setAttribute('tabindex', '0');
  wrap.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft')  { prev(); resetAuto(); }
    if (e.key === 'ArrowRight') { next(); resetAuto(); }
  });

  // Auto-slide
  function startAuto() {
    if (!autoDelay) return;
    autoTimer = setInterval(next, autoDelay);
  }
  function resetAuto() {
    clearInterval(autoTimer);
    startAuto();
  }
  startAuto();

  // Recalculate on resize
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => goTo(current), 120);
  });

  // Init position
  goTo(0);
}

/* ── 8. COUNTER ANIMATION ─────────────────────────────────────── */
function initCounters() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll('.stat-num').forEach(el => {
        const raw = el.textContent.trim();
        const num = parseFloat(raw.replace(/[^\d.]/g, ''));
        const suffix = raw.replace(/[\d.]/g, '');
        if (!isNaN(num)) animateNum(el, num, suffix, 1400);
      });
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.5 });
  const s = document.getElementById('heroStats');
  if (s) obs.observe(s);
}
function animateNum(el, target, suffix, dur) {
  const start = performance.now();
  (function tick(now) {
    const p = Math.min((now - start) / dur, 1);
    el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * target) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  })(start);
}

/* ── 9. META TAGS ─────────────────────────────────────────────── */
function applyMetaTags(meta) {
  document.title = meta.seo.title;
  setMeta('name', 'description',        meta.seo.description);
  setMeta('name', 'keywords',           meta.seo.keywords);
  setMeta('name', 'theme-color',        meta.site.themeColor);
  setMeta('property', 'og:title',       meta.seo.title);
  setMeta('property', 'og:description', meta.seo.description);
  setMeta('name', 'twitter:title',      meta.seo.title);
  setMeta('name', 'twitter:description',meta.seo.description);
}
function setMeta(attr, name, value) {
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, name); document.head.appendChild(el); }
  el.setAttribute('content', value);
}

/* ── 10. RENDER STATS ─────────────────────────────────────────── */
function renderStats(stats) {
  const el = document.getElementById('heroStats');
  if (!el || !stats) return;
  el.innerHTML = stats.map((s, i) => `
    ${i > 0 ? '<div class="hero-divider"></div>' : ''}
    <div class="stat">
      <span class="stat-num">${s.value}</span>
      <span class="stat-label">${s.label}</span>
    </div>`).join('');
}

/* ── 11. RENDER SERVICES ──────────────────────────────────────── */
function renderServices(services) {
  const track = document.getElementById('servicesTrack');
  if (!track || !services) return;
  track.innerHTML = services.map(s => `
    <div class="carousel-slide">
      <div class="service-card">
        <span class="service-icon">${s.icon}</span>
        <h3>${s.name}</h3>
        <p>${s.desc}</p>
        <div class="service-from">From ${s.from}</div>
      </div>
    </div>`).join('');
}

/* ── 12. RENDER PRICING ───────────────────────────────────────── */
function renderPricing(pricing, waUrl) {
  if (!pricing) return;

  // Pricing carousel — 3 tiers as slides
  const pTrack = document.getElementById('pricingTrack');
  if (pTrack) {
    const tiers = [
      { key:'starter', cls:'tier-starter', label:'🟢 Starter' },
      { key:'growth',  cls:'tier-growth',  label:'🟡 Growth', featured:true, badge:'Best Value' },
      { key:'premium', cls:'tier-premium', label:'🔴 Premium' }
    ];
    pTrack.innerHTML = tiers.map(({ key, cls, label, featured, badge }) => {
      const p  = pricing[key];
      if (!p) return '';
      const wa = `${waUrl}?text=${encodeURIComponent(p.waMessage || 'Hi, I want to get started')}`;
      return `
        <div class="carousel-slide">
          <div class="pricing-card ${featured ? 'featured' : ''}">
            ${featured && badge ? `<div class="popular-pill">${badge}</div>` : ''}
            <div class="tier-badge ${cls}">${label}</div>
            <div class="plan-headline">${p.headline}</div>
            <div class="plan-tagline">${p.sub}</div>
            <div class="plan-price-ngn">${p.ngn}</div>
            <div class="plan-price-usd">International: ${p.usd}</div>
            <ul class="plan-features">
              ${p.features.map(f => `<li>${f}</li>`).join('')}
            </ul>
            <a href="${wa}" class="btn-plan ${featured ? 'btn-plan-gold' : 'btn-plan-ghost'}"
               target="_blank" rel="noopener">
              <span>Start This Package →</span>
            </a>
          </div>
        </div>`;
    }).join('');
  }

  // Add-ons
  const addonsGrid = document.getElementById('addonsGrid');
  if (addonsGrid && pricing.addons) {
    addonsGrid.innerHTML = pricing.addons.map(a => `
      <div class="addon-item">
        <span class="addon-name">${a.name}</span>
        <span class="addon-price">${a.price}</span>
      </div>`).join('');
  }
}

/* ── 13. CONTACT LINKS ────────────────────────────────────────── */
function bindContactLinks(contact) {
  document.querySelectorAll('[data-wa]').forEach(el => {
    const msg = el.dataset.wa || '';
    el.href = `${contact.whatsappUrl}?text=${encodeURIComponent(msg)}`;
  });
  document.querySelectorAll('[data-phone]').forEach(el => { el.textContent = contact.phone; });
  document.querySelectorAll('[data-ig-link]').forEach(el  => { el.href = contact.instagramUrl; });
  document.querySelectorAll('[data-ig-handle]').forEach(el => { el.textContent = contact.instagram; });
}

/* ── 14. COPYRIGHT ────────────────────────────────────────────── */
function setCopyright(name) {
  const el = document.getElementById('copyright');
  if (el) el.textContent = `© ${new Date().getFullYear()} ${name}. All rights reserved.`;
}

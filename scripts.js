'use strict';

/*
  scripts.js
  The <script> tag uses defer, so this runs after the DOM is fully parsed —
  no DOMContentLoaded wrapper needed.

  Step 4: navbar scroll state, hamburger menu
  Step 5: IntersectionObserver fade-ins, typing effect, scroll-indicator fade-out
*/


/* ═══════════════════════════════════════════
   STEP 4 — NAVBAR + HAMBURGER
═══════════════════════════════════════════ */


/* ─────────────────────────────────────────
   Shared element references
───────────────────────────────────────── */
const navbar      = document.querySelector('.navbar');
const hamburger   = document.querySelector('.navbar__hamburger');
const mobileMenu  = document.getElementById('mobile-menu');
const mobileLinks = document.querySelectorAll('.navbar__mobile-link');


/* ─────────────────────────────────────────
   1. Navbar scroll state
   Adds .navbar--scrolled once the user
   scrolls past 20px, making the bar solid.
   Uses passive listener for scroll perf.
───────────────────────────────────────── */
function handleNavbarScroll() {
  const scrolled = window.scrollY > 20;
  navbar.classList.toggle('navbar--scrolled', scrolled);
}

window.addEventListener('scroll', handleNavbarScroll, { passive: true });

// Run immediately so a hard-refreshed mid-page scroll shows the solid bar
handleNavbarScroll();


/* ─────────────────────────────────────────
   2. Hamburger menu
   Toggles .navbar--open on the navbar.
   CSS reads that class to show/hide icons
   and expand the mobile panel.
───────────────────────────────────────── */
function openMenu() {
  navbar.classList.add('navbar--open');
  hamburger.setAttribute('aria-expanded', 'true');
  hamburger.setAttribute('aria-label', 'Close navigation menu');
  mobileMenu.setAttribute('aria-hidden', 'false');
}

function closeMenu() {
  navbar.classList.remove('navbar--open');
  hamburger.setAttribute('aria-expanded', 'false');
  hamburger.setAttribute('aria-label', 'Open navigation menu');
  mobileMenu.setAttribute('aria-hidden', 'true');
}

function toggleMenu() {
  if (navbar.classList.contains('navbar--open')) {
    closeMenu();
  } else {
    openMenu();
  }
}

// Primary toggle: hamburger click
if (hamburger) {
  hamburger.addEventListener('click', toggleMenu);
}

// Close when any mobile nav link is clicked (smooth scroll handles the rest)
mobileLinks.forEach(link => {
  link.addEventListener('click', closeMenu);
});

// Close on Escape — return focus to the hamburger so keyboard users aren't stranded
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && navbar.classList.contains('navbar--open')) {
    closeMenu();
    if (hamburger) hamburger.focus();
  }
});

// Close when the user clicks anywhere outside the navbar
document.addEventListener('click', e => {
  if (navbar.classList.contains('navbar--open') && !navbar.contains(e.target)) {
    closeMenu();
  }
});

// Close when the viewport widens past the mobile breakpoint (768px).
// Prevents stale open-state if the user resizes from mobile to desktop.
window.addEventListener('resize', () => {
  if (window.innerWidth >= 768 && navbar.classList.contains('navbar--open')) {
    closeMenu();
  }
}, { passive: true });


/* ═══════════════════════════════════════════
   STEP 5 — ANIMATIONS
   All three blocks check prefersReducedMotion
   first. If the OS setting is on, every
   animated behaviour is skipped and the page
   renders in its static default state.
═══════════════════════════════════════════ */

const prefersReducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches;


/* ─────────────────────────────────────────
   1. Scroll-triggered section fade-ins
   Adds .reveal to target elements (which
   sets opacity:0 / translateY via CSS).
   IntersectionObserver then adds .is-visible
   to each element once it enters the
   viewport, triggering the CSS transition.
   Each element is unobserved after firing
   so the animation runs exactly once.
───────────────────────────────────────── */
if (!prefersReducedMotion) {

  // Add .reveal to a set of elements, with optional staggered transition-delay.
  // Elements are processed in DOM order, so the first element always gets 0 ms.
  function addReveal(selector, staggerMs = 0) {
    document.querySelectorAll(selector).forEach((el, i) => {
      if (staggerMs) el.style.transitionDelay = `${i * staggerMs}ms`;
      el.classList.add('reveal');
    });
  }

  // ── About ────────────────────────────────
  // Photo slides in first; text col follows 100 ms later
  addReveal('.about__photo-col, .about__text-col', 100);

  // ── Skills ───────────────────────────────
  // 4 tiles cascade at 80 ms apart → 0 / 80 / 160 / 240 ms
  addReveal('.skill-tile', 80);

  // ── Experience ───────────────────────────
  // 3 timeline entries at 120 ms apart → 0 / 120 / 240 ms
  addReveal('.timeline__entry', 120);

  // ── Projects: security proof tiles ───────
  // 3 proof tiles at 80 ms apart
  addReveal('.proof-tile', 80);

  // ── Projects: project cards ───────────────
  // 6 cards at 60 ms apart → 0…300 ms; pairs land naturally per CSS grid row
  addReveal('.project-card', 60);

  // ── Leadership ───────────────────────────
  // 2 cards at 100 ms apart → 0 / 100 ms
  addReveal('.leadership-card', 100);

  // ── Contact ──────────────────────────────
  addReveal('.contact__card');

  // One shared observer for all .reveal elements
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target); // fire once, then stop watching
        }
      });
    },
    {
      threshold:  0.12,                 // element must be ≥12% visible
      rootMargin: '0px 0px -48px 0px'  // shrink detection zone 48px from bottom
                                        // so elements trigger when clearly in view,
                                        // not when just peeking over the fold
    }
  );

  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
}


/* ─────────────────────────────────────────
   2. Hero typing effect
   Reads the full text out of #typing-target,
   clears it, then types it back one character
   at a time at ~45 ms/char. A blinking cursor
   span is injected during typing and removed
   when typing completes — no looping cursor.

   If reduced-motion is on, the text that was
   already in the HTML stays visible as-is.
───────────────────────────────────────── */
const typingTarget = document.getElementById('typing-target');

if (typingTarget && !prefersReducedMotion) {

  // Capture the full text before clearing — textContent gives us the
  // decoded Unicode (·, &, etc.) rather than raw HTML entities.
  const fullText = typingTarget.textContent.trim();

  function runTypingEffect() {
    typingTarget.textContent = '';

    // Blinking cursor element — aria-hidden so screen readers read
    // the progressively-built text, not the cursor character
    const cursor = document.createElement('span');
    cursor.className = 'typing-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    typingTarget.appendChild(cursor);

    let index = 0;

    function typeNextChar() {
      if (index < fullText.length) {
        // Insert the next character as a text node before the cursor
        typingTarget.insertBefore(
          document.createTextNode(fullText[index]),
          cursor
        );
        index++;
        setTimeout(typeNextChar, 45);
      } else {
        // Typing complete — remove cursor entirely, no loop
        cursor.remove();
      }
    }

    // Short pause before the effect begins (lets the hero render first)
    setTimeout(typeNextChar, 700);
  }

  runTypingEffect();
}


/* ─────────────────────────────────────────
   3. Scroll-indicator fade-out
   The hero's downward chevron fades out once
   the user has scrolled 100px down — at that
   point the scroll hint is no longer needed.
   Uses classList.toggle for a clean two-way
   transition: reappears if the user scrolls
   back to the top.
───────────────────────────────────────── */
const scrollIndicator = document.querySelector('.hero__scroll-indicator');

if (scrollIndicator) {
  function handleScrollIndicator() {
    scrollIndicator.classList.toggle(
      'hero__scroll-indicator--hidden',
      window.scrollY > 100
    );
  }

  // Attach to the scroll event (same passive pattern as navbar handler)
  window.addEventListener('scroll', handleScrollIndicator, { passive: true });

  // Run once immediately in case page loads mid-scroll
  handleScrollIndicator();
}


/* ═══════════════════════════════════════════
   PARTICLES ANIMATION
   Self-contained — call initParticles() to start.
   Does nothing if prefers-reduced-motion is set.
═══════════════════════════════════════════ */
function initParticles() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const PARTICLE_COUNT  = 70;
  const CONNECTION_DIST = 120;
  const DOT_COLOR       = '139, 148, 158';  /* --text-secondary RGB */
  const DOT_OPACITY     = 0.4;
  const LINE_OPACITY    = 0.15;
  const SPEED           = 0.4;              /* max px/frame */

  let particles = [];
  let W, H;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function createParticle() {
    return {
      x:  rand(0, W),
      y:  rand(0, H),
      vx: rand(-SPEED, SPEED),
      vy: rand(-SPEED, SPEED),
      r:  rand(1.2, 2.2)
    };
  }

  function init() {
    particles = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push(createParticle());
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    /* Update positions and bounce off edges */
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;

      /* Draw dot */
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${DOT_COLOR}, ${DOT_OPACITY})`;
      ctx.fill();
    }

    /* Draw connecting lines between nearby particles */
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx   = particles[i].x - particles[j].x;
        const dy   = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < CONNECTION_DIST) {
          /* Fade line out as particles move apart */
          const alpha = LINE_OPACITY * (1 - dist / CONNECTION_DIST);
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(${DOT_COLOR}, ${alpha})`;
          ctx.lineWidth   = 0.6;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(draw);
  }

  resize();
  init();
  draw();

  window.addEventListener('resize', () => {
    resize();
    init(); /* redistribute particles on resize */
  }, { passive: true });
}

/* ═══════════════════════════════════════════
   SCROLL PROGRESS BAR
═══════════════════════════════════════════ */
function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    bar.style.display = 'none';
    return;
  }

  function updateBar() {
    const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = totalHeight > 0 ? (window.scrollY / totalHeight) * 100 : 0;
    bar.style.width = `${pct}%`;
  }

  window.addEventListener('scroll', updateBar, { passive: true });
  updateBar(); // set correct width on load (e.g. after a page refresh mid-scroll)
}


/* ═══════════════════════════════════════════
   GLITCH EFFECT
   Randomly adds .glitch--active to the logo
   every 8–10 s. The CSS animation plays for
   0.4 s then the class is removed.
═══════════════════════════════════════════ */
function initGlitch() {
  const el = document.querySelector('.glitch');
  if (!el) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.classList.remove('glitch'); // clean up — no pseudoelements, no timers
    return;
  }

  function trigger() {
    el.classList.add('glitch--active');
    setTimeout(() => {
      el.classList.remove('glitch--active');
      schedule();
    }, 400); // matches animation duration
  }

  function schedule() {
    const delay = 8000 + Math.random() * 2000; // 8–10 s
    setTimeout(trigger, delay);
  }

  schedule();
}


/* ─────────────────────────────────────────
   Boot — single DOMContentLoaded fires all
───────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initScrollProgress();
  initGlitch();
  initParticles();
});

/* ============================================================
   HIFI.FOODS MANAGEMENT GUIDE — app.js
   Handles:
     - Dark / Light mode toggle
     - View switching (Home ↔ Lesson)
     - Screenshot reveal button
     - Lesson completion + confetti
     - Button ripple effects
     - Toast notifications
     - Scroll-based lesson progress bar
============================================================ */

'use strict';

/* ── Helpers ─────────────────────────────────────────────── */

/**
 * Show a toast notification.
 * @param {string} message - Text to display
 * @param {'success'|'info'} type - Visual style
 * @param {number} duration - Auto-dismiss in ms (default 3500)
 */
function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toastContainer');
  const icons = { success: '✅', info: 'ℹ️' };

  const toast = document.createElement('div');
  toast.className = `toast ${type} animate-slide-right`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<span>${icons[type] || '💬'}</span><span>${message}</span>`;

  container.appendChild(toast);

  // Auto-remove after duration
  setTimeout(() => {
    toast.classList.add('dismissing');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
    // Fallback remove
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

/**
 * Add a ripple effect to a button click.
 * @param {MouseEvent} e
 */
function addRipple(e) {
  const btn = e.currentTarget;
  const ripple = document.createElement('span');
  ripple.className = 'ripple-effect';

  const rect = btn.getBoundingClientRect();
  ripple.style.left = (e.clientX - rect.left) + 'px';
  ripple.style.top  = (e.clientY - rect.top)  + 'px';

  btn.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
}

/* Attach ripple to every .btn */
function initRipples() {
  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', addRipple);
  });
}

/* ── Theme Toggle ─────────────────────────────────────────── */
function initTheme() {
  const btn  = document.getElementById('themeBtn');
  const icon = document.getElementById('themeIcon');
  const html = document.documentElement;

  // Load saved preference
  const saved = localStorage.getItem('hifi-theme') || 'dark';
  html.setAttribute('data-theme', saved);
  icon.textContent = saved === 'dark' ? '☀️' : '🌙';

  btn.addEventListener('click', () => {
    const current = html.getAttribute('data-theme');
    const next    = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    icon.textContent = next === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('hifi-theme', next);
    showToast(`Switched to ${next} mode`, 'info', 1800);
  });
}

/* ── View Switching ───────────────────────────────────────── */

/**
 * Show a view by its element ID, hide all others.
 * @param {'view-home'|'view-lesson'} viewId
 */
function showView(viewId) {
  document.querySelectorAll('.view').forEach(v => {
    v.hidden = true;
    v.classList.remove('active');
  });

  const target = document.getElementById(viewId);
  if (!target) return;

  target.hidden = false;
  target.classList.add('active');
  target.classList.remove('view-enter');
  // Force reflow so animation re-triggers
  void target.offsetWidth;
  target.classList.add('view-enter');

  // Show/hide breadcrumb segments based on which view is active
  const isHome = (viewId === 'view-home');
  ['bcModuleSep','bcModule','bcLessonSep','bcLesson'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.hidden = isHome;
  });

  // Scroll main content area to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ── Lesson: Add Category ─────────────────────────────────── */

/**
 * Open the "Add a Category" lesson and update UI state.
 */
function openLessonAddCategory() {
  showView('view-lesson');

  // Update breadcrumb
  document.getElementById('bcModule').textContent  = 'Inventory';
  document.getElementById('bcLesson').textContent  = 'Add a Category';

  // Mark sidebar item active
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
  const navItem = document.querySelector('[data-lesson="add-category"]');
  if (navItem) navItem.classList.add('active');

  // Reset screenshot & progress
  const wrapper = document.getElementById('screenshotWrapper');
  const showBtn = document.getElementById('showScreenshotBtn');
  if (wrapper) { wrapper.hidden = true; }
  if (showBtn) { showBtn.textContent = '👁️ Show Screenshot'; showBtn.disabled = false; }

  // Reset lesson progress bar
  updateLessonProgress(0);
}

/* ── Screenshot Reveal ────────────────────────────────────── */
function initScreenshotReveal() {
  const btn     = document.getElementById('showScreenshotBtn');
  const wrapper = document.getElementById('screenshotWrapper');

  if (!btn || !wrapper) return;

  btn.addEventListener('click', () => {
    if (wrapper.hidden) {
      // Show screenshot
      wrapper.hidden = false;
      btn.textContent = '🙈 Hide Screenshot';
      wrapper.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      // Advance progress a bit since they engaged
      updateLessonProgress(60);
    } else {
      // Hide screenshot
      wrapper.hidden = true;
      btn.textContent = '👁️ Show Screenshot';
    }
  });
}

/* ── Lesson Progress Bar (scroll-based) ───────────────────── */
function updateLessonProgress(pct) {
  const fill = document.getElementById('lessonProgressFill');
  if (fill) fill.style.width = Math.min(100, Math.max(0, pct)) + '%';
}

function initScrollProgress() {
  window.addEventListener('scroll', () => {
    const lessonView = document.getElementById('view-lesson');
    if (!lessonView || lessonView.hidden) return;

    const scrolled = window.scrollY;
    const total    = document.body.scrollHeight - window.innerHeight;
    if (total <= 0) return;

    const pct = Math.round((scrolled / total) * 100);
    updateLessonProgress(pct);
  });
}

/* ── Lesson Completion + Confetti ─────────────────────────── */

const STORAGE_KEY = 'hifi-completed-lessons';

function getCompletedLessons() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function markLessonComplete(lessonId) {
  const completed = getCompletedLessons();
  if (!completed.includes(lessonId)) {
    completed.push(lessonId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
  }
}

function isLessonComplete(lessonId) {
  return getCompletedLessons().includes(lessonId);
}

function updateCompletionUI(lessonId) {
  // Update sidebar status dot
  const statusDot = document.getElementById(`status-${lessonId}`);
  if (statusDot) {
    statusDot.textContent = '✓';
    statusDot.classList.add('done');
    statusDot.title = 'Completed';
  }

  // Update home card
  const card = document.getElementById(`card-${lessonId}`);
  if (card && !card.querySelector('.card-done-badge')) {
    const badge = document.createElement('span');
    badge.className = 'pill beginner card-done-badge';
    badge.style.position = 'absolute';
    badge.style.top = '12px';
    badge.style.right = '12px';
    badge.textContent = '✓ Done';
    card.style.position = 'relative';
    card.appendChild(badge);
  }
}

/**
 * Fire a confetti burst on the canvas.
 */
function fireConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces = [];
  const colors = ['#f97316','#facc15','#4ade80','#818cf8','#fb7185','#38bdf8'];

  // Create 120 confetti pieces
  for (let i = 0; i < 120; i++) {
    pieces.push({
      x:    Math.random() * canvas.width,
      y:    Math.random() * -canvas.height,
      w:    6 + Math.random() * 8,
      h:    3 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      speed: 2 + Math.random() * 4,
      angle: Math.random() * 360,
      spin:  (Math.random() - 0.5) * 6,
      drift: (Math.random() - 0.5) * 1.5,
    });
  }

  let frame = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.y     += p.speed;
      p.x     += p.drift;
      p.angle += p.spin;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.angle * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frame++;
    if (frame < 160) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  draw();
}

function initLessonCompletion() {
  const btn = document.getElementById('completeLessonBtn');
  if (!btn) return;

  // Restore completed state on load
  if (isLessonComplete('add-category')) {
    btn.textContent = '✓ Completed!';
    btn.disabled    = true;
    btn.style.background = '#16a34a';
    updateCompletionUI('add-category');
  }

  btn.addEventListener('click', () => {
    if (isLessonComplete('add-category')) return;

    markLessonComplete('add-category');
    updateLessonProgress(100);
    updateCompletionUI('add-category');

    btn.textContent  = '🎉 Completed!';
    btn.disabled     = true;
    btn.style.background = '#16a34a';

    fireConfetti();
    showToast('🎉 Lesson completed! Well done!', 'success', 4000);
  });
}

/* ── Navigation ───────────────────────────────────────────── */
function initNavigation() {
  // Lesson card on home page
  const card = document.getElementById('card-add-category');
  if (card) {
    card.addEventListener('click', openLessonAddCategory);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLessonAddCategory();
      }
    });
  }

  // Sidebar nav button
  const navBtn = document.querySelector('[data-lesson="add-category"]');
  if (navBtn) {
    navBtn.addEventListener('click', openLessonAddCategory);
  }

  // "Start First Lesson" hero button
  const startBtn = document.getElementById('startFirstLesson');
  if (startBtn) {
    startBtn.addEventListener('click', openLessonAddCategory);
  }

  // "Continue Learning" topbar button (re-opens last lesson)
  const continueBtn = document.getElementById('continueBtn');
  if (continueBtn) {
    continueBtn.addEventListener('click', openLessonAddCategory);
  }

  // Back to home
  const backBtn = document.getElementById('backToHomeBtn');
  if (backBtn) {
    backBtn.addEventListener('click', () => showView('view-home'));
  }

  // Restore completed badges on home load
  if (isLessonComplete('add-category')) {
    updateCompletionUI('add-category');
  }
}

/* ── Init ─────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initRipples();
  initNavigation();
  initScreenshotReveal();
  initScrollProgress();
  initLessonCompletion();

  // Start on home view
  showView('view-home');
});

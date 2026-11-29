// 页面交互：导航状态、滚动显现、首屏卡片视差、作品灯箱、招呼按钮
const header = document.querySelector('#site-header');
const navLinks = Array.from(document.querySelectorAll('.main-nav > a[href^="#"]'));
const sectionIds = ['about', 'projects', 'works', 'resume', 'contact'];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ---------- 导航 ----------
function syncHeader() {
  if (!header) return;
  header.classList.toggle('is-scrolled', window.scrollY > 24);
  if (window.scrollY < 160) {
    navLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === '#top'));
    return;
  }
  let current = '#about';
  sectionIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el && el.offsetTop <= window.scrollY + window.innerHeight * 0.35) current = `#${id}`;
  });
  navLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === current));
}
window.addEventListener('scroll', syncHeader, { passive: true });
syncHeader();

// 导航高亮由 syncHeader 在滚动时按区块位置计算

// ---------- 滚动显现 ----------
const revealEls = Array.from(document.querySelectorAll('.reveal'));
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.05, rootMargin: '0px 0px -4% 0px' });
  revealEls.forEach((el) => revealObserver.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-in'));
}

// ---------- 首屏卡片视差 ----------
const hero = document.querySelector('.hero');
const heroStage = document.querySelector('.hero-stage');
if (hero && heroStage && !reducedMotion.matches) {
  let currentX = 0;
  let currentY = 0;
  let targetX = 0;
  let targetY = 0;
  hero.addEventListener('pointermove', (event) => {
    const rect = hero.getBoundingClientRect();
    targetX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    targetY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
  });
  hero.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
  });
  const tick = () => {
    currentX += (targetX - currentX) * 0.06;
    currentY += (targetY - currentY) * 0.06;
    heroStage.style.setProperty('--px', currentX.toFixed(4));
    heroStage.style.setProperty('--py', currentY.toFixed(4));
    window.requestAnimationFrame(tick);
  };
  tick();
}

// ---------- 打招呼 ----------
const avatarAction = document.querySelector('#avatar-action');
avatarAction?.addEventListener('click', () => {
  window.dispatchEvent(new CustomEvent('avatar:greet'));
});

// ---------- 作品拖拽卡组 ----------
const worksViewport = document.querySelector('.works-viewport');
const worksTrack = document.querySelector('.works-grid');
const workCards = Array.from(document.querySelectorAll('.work'));
const worksPrev = document.querySelector('#works-prev');
const worksNext = document.querySelector('#works-next');
const worksCount = document.querySelector('#works-count');
const worksProgress = document.querySelector('#works-progress-bar');
let workIndex = 0;
let workOffset = 0;
let workStartOffset = 0;
let workStartX = 0;
let workStartY = 0;
let workLastX = 0;
let workLastTime = 0;
let workVelocity = 0;
let workDragging = false;
let workDidDrag = false;
let workHorizontal = false;

function workMetrics() {
  if (!worksViewport || !worksTrack || !workCards.length) return { step: 1, max: 0 };
  const gap = parseFloat(getComputedStyle(worksTrack).gap) || 0;
  return {
    step: workCards[0].getBoundingClientRect().width + gap,
    max: Math.max(0, worksTrack.scrollWidth - worksViewport.clientWidth + 16),
  };
}

function paintWorks(animate = true) {
  if (!worksTrack) return;
  if (!animate) worksTrack.style.transition = 'none';
  worksTrack.style.transform = `translate3d(${-workOffset}px,0,0)`;
  if (!animate) requestAnimationFrame(() => { worksTrack.style.transition = ''; });
  if (worksCount) worksCount.textContent = `${String(workIndex + 1).padStart(2, '0')} / ${String(workCards.length).padStart(2, '0')}`;
  if (worksProgress) worksProgress.style.width = `${((workIndex + 1) / workCards.length) * 100}%`;
  if (worksPrev) worksPrev.disabled = workIndex === 0;
  if (worksNext) worksNext.disabled = workIndex === workCards.length - 1;
}

function goToWork(nextIndex, animate = true) {
  const { step, max } = workMetrics();
  workIndex = Math.max(0, Math.min(workCards.length - 1, nextIndex));
  workOffset = Math.min(workIndex * step, max);
  paintWorks(animate);
}

function endWorkDrag(event, cancelled = false) {
  if (!workDragging) return;
  workDragging = false;
  worksViewport?.classList.remove('is-dragging');
  if (!workHorizontal || cancelled) {
    goToWork(workIndex);
    return;
  }
  const { step } = workMetrics();
  const projected = workOffset + workVelocity * 150;
  let target = Math.round(projected / step);
  target = Math.max(workIndex - 1, Math.min(workIndex + 1, target));
  const delta = workOffset - workStartOffset;
  if (Math.abs(delta) > 42) target = delta > 0 ? Math.max(target, workIndex + 1) : Math.min(target, workIndex - 1);
  goToWork(target);
  window.setTimeout(() => { workDidDrag = false; }, 0);
}

worksViewport?.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  const { step } = workMetrics();
  workDragging = true;
  workDidDrag = false;
  workHorizontal = false;
  workStartX = workLastX = event.clientX;
  workStartY = event.clientY;
  workStartOffset = workOffset;
  workLastTime = performance.now();
  workVelocity = 0;
  workIndex = Math.min(workCards.length - 1, Math.round(workOffset / step));
  worksViewport.setPointerCapture?.(event.pointerId);
});
worksViewport?.addEventListener('pointermove', (event) => {
  if (!workDragging) return;
  const dx = event.clientX - workStartX;
  const dy = event.clientY - workStartY;
  if (!workHorizontal && Math.hypot(dx, dy) > 7) {
    if (Math.abs(dy) > Math.abs(dx)) {
      endWorkDrag(event, true);
      return;
    }
    workHorizontal = true;
    workDidDrag = true;
    worksViewport.classList.add('is-dragging');
  }
  if (!workHorizontal) return;
  event.preventDefault();
  const { max } = workMetrics();
  const now = performance.now();
  const elapsed = Math.max(8, now - workLastTime);
  workVelocity = (workLastX - event.clientX) / elapsed * 16;
  workLastX = event.clientX;
  workLastTime = now;
  let next = workStartOffset - dx;
  if (next < 0) next *= 0.28;
  if (next > max) next = max + (next - max) * 0.28;
  workOffset = next;
  worksTrack.style.transform = `translate3d(${-workOffset}px,0,0)`;
});
worksViewport?.addEventListener('pointerup', (event) => endWorkDrag(event));
worksViewport?.addEventListener('pointercancel', (event) => endWorkDrag(event, true));
worksViewport?.addEventListener('click', (event) => {
  if (!workDidDrag) return;
  event.preventDefault();
  event.stopPropagation();
}, true);
worksViewport?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); goToWork(workIndex - 1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); goToWork(workIndex + 1); }
});
worksPrev?.addEventListener('click', () => goToWork(workIndex - 1));
worksNext?.addEventListener('click', () => goToWork(workIndex + 1));
window.addEventListener('resize', () => goToWork(workIndex, false));
goToWork(0, false);

// ---------- 作品灯箱 ----------
const works = [
  { src: 'assets/gallery/stage-outfit-character-views.jpeg', title: '舞台服装角色练习', sub: '角色三视图 · 视觉创作' },
  { src: 'assets/gallery/stage-outfit-poster.jpeg', title: '角色主题海报', sub: '原创角色 · 海报练习' },
  { src: 'assets/gallery/fan-visual-poster.jpeg', title: 'KAHO LEE 主题图', sub: '粉丝视觉 · 海报设计' },
  { src: 'assets/gallery/character-study.jpeg', title: '角色造型练习', sub: '角色绘制 · 风格探索' },
];
const lightbox = document.querySelector('#lightbox');
const lightboxImg = document.querySelector('#lightbox-img');
const lightboxTitle = document.querySelector('#lightbox-title');
const lightboxSub = document.querySelector('#lightbox-sub');
const lightboxCount = document.querySelector('#lightbox-count');
const workButtons = Array.from(document.querySelectorAll('.work-btn'));
let lightboxIndex = 0;
let lastFocused = null;

function renderLightbox() {
  const item = works[lightboxIndex];
  lightboxImg.src = item.src;
  lightboxImg.alt = `${item.title}，${item.sub}`;
  lightboxTitle.textContent = item.title;
  lightboxSub.textContent = item.sub;
  lightboxCount.textContent = `${String(lightboxIndex + 1).padStart(2, '0')} / ${String(works.length).padStart(2, '0')}`;
}

function openLightbox(index) {
  if (!lightbox) return;
  lastFocused = document.activeElement;
  lightboxIndex = index;
  renderLightbox();
  lightbox.hidden = false;
  document.body.style.overflow = 'hidden';
  lightbox.querySelector('.lb-close')?.focus();
}

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  document.body.style.overflow = '';
  lastFocused?.focus?.();
}

function stepLightbox(delta) {
  lightboxIndex = (lightboxIndex + delta + works.length) % works.length;
  renderLightbox();
}

workButtons.forEach((button) => {
  button.addEventListener('click', () => openLightbox(Number(button.dataset.work || 0)));
});
lightbox?.querySelector('.lb-close')?.addEventListener('click', closeLightbox);
lightbox?.querySelector('.lb-prev')?.addEventListener('click', () => stepLightbox(-1));
lightbox?.querySelector('.lb-next')?.addEventListener('click', () => stepLightbox(1));
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});
document.addEventListener('keydown', (event) => {
  if (!lightbox || lightbox.hidden) return;
  if (event.key === 'Escape') closeLightbox();
  else if (event.key === 'ArrowLeft') stepLightbox(-1);
  else if (event.key === 'ArrowRight') stepLightbox(1);
});

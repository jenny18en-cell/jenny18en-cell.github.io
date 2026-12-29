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

// ---------- 作品：叠图牌堆 ----------
const deck = document.querySelector('#works-deck');
const deckCards = deck ? Array.from(deck.querySelectorAll('.deck-card')) : [];
const worksPrev = document.querySelector('#works-prev');
const worksNext = document.querySelector('#works-next');
const worksCount = document.querySelector('#works-count');
const worksProgress = document.querySelector('#works-progress-bar');
let deckIndex = 0;
let deckDragging = false;
let deckStartX = 0;
let deckDx = 0;
let deckMoved = false;

function deckLayout(animate = true) {
  if (!deckCards.length) return;
  const n = deckCards.length;
  deckCards.forEach((card, i) => {
    const pos = (i - deckIndex + n) % n;
    const dir = pos % 2 === 0 ? 1 : -1;
    if (!animate) card.style.transition = 'none';
    card.style.transform = 'translate3d(' + (pos * 10) + 'px, ' + (pos * 12) + 'px, 0) rotate(' + (dir * pos * 1.1) + 'deg) scale(' + (1 - pos * 0.045) + ')';
    card.style.zIndex = String(n - pos);
    card.style.opacity = pos > 2 ? '0' : '1';
    card.style.pointerEvents = pos > 2 ? 'none' : 'auto';
    card.classList.toggle('is-top', pos === 0);
    if (!animate) requestAnimationFrame(() => { card.style.transition = ''; });
  });
  if (worksCount) worksCount.textContent = String(deckIndex + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
  if (worksProgress) worksProgress.style.width = (((deckIndex + 1) / n) * 100) + '%';
}

function deckGo(delta) {
  if (!deckCards.length) return;
  deckIndex = (deckIndex + delta + deckCards.length) % deckCards.length;
  deckLayout();
}

if (deck && deckCards.length) {
  const topCard = () => deckCards[deckIndex];

  deck.addEventListener('pointerdown', (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    deckDragging = true;
    deckMoved = false;
    deckStartX = event.clientX;
    deckDx = 0;
    try { deck.setPointerCapture(event.pointerId); } catch (err) { /* 合成事件 */ }
  });

  deck.addEventListener('pointermove', (event) => {
    if (!deckDragging) return;
    deckDx = event.clientX - deckStartX;
    if (Math.abs(deckDx) > 6) deckMoved = true;
    const card = topCard();
    if (!card) return;
    card.style.transition = 'none';
    card.style.zIndex = String(deckCards.length + 2);
    card.style.transform = 'translate3d(' + (deckDx * 0.6) + 'px, ' + (Math.abs(deckDx) * 0.04) + 'px, 0) rotate(' + (deckDx * 0.03) + 'deg) scale(1)';
  }, { passive: true });

  function deckEnd() {
    if (!deckDragging) return;
    deckDragging = false;
    const card = topCard();
    if (card) card.style.transition = '';
    if (Math.abs(deckDx) > 70) {
      deckGo(deckDx < 0 ? 1 : -1);
    } else {
      deckLayout();
    }
    deckDx = 0;
    window.setTimeout(() => { deckMoved = false; }, 0);
  }

  deck.addEventListener('pointerup', deckEnd);
  deck.addEventListener('pointercancel', deckEnd);

  deck.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); deckGo(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); deckGo(1); }
  });

  deckCards.forEach((card, i) => {
    card.addEventListener('click', (event) => {
      if (deckMoved) { event.preventDefault(); event.stopPropagation(); return; }
      if (i !== deckIndex) {
        event.preventDefault();
        event.stopPropagation();
        deckIndex = i;
        deckLayout();
      }
    }, true);
  });

  window.addEventListener('resize', () => deckLayout(false));
  deckLayout(false);
}
worksPrev?.addEventListener('click', () => deckGo(-1));
worksNext?.addEventListener('click', () => deckGo(1));

// 项目卡 → 作品卡：跳到对应那张并高亮一下
if (deck && deckCards.length) {
  document.querySelectorAll('[data-work-jump]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const idx = Number(link.dataset.workJump);
      if (!Number.isFinite(idx)) return;
      event.preventDefault();
      deckIndex = ((idx % deckCards.length) + deckCards.length) % deckCards.length;
      deckLayout();
      deck.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
      try { deck.focus({ preventScroll: true }); } catch (err) { /* 忽略 */ }
      const top = deckCards[deckIndex];
      if (top) {
        top.classList.add('is-flash');
        window.setTimeout(() => top.classList.remove('is-flash'), 1400);
      }
    });
  });
}

// ---------- 作品灯箱 ----------
const works = [
  { src: 'assets/gallery/workbench-home.jpg', title: '公益机构内容生产台', sub: '需求梳理 · 工作台 Demo' },
  { src: 'assets/gallery/game-ice-level.jpg', title: '冰雪关卡 · 小游戏', sub: '可玩 Demo · 界面调试' },
  { src: 'assets/gallery/stage-outfit-character-views.jpeg', title: '小火人 · 三视图', sub: '角色三视图 · 视觉创作' },
  { src: 'assets/gallery/stage-outfit-poster.jpeg', title: '「haohao」主题海报', sub: '角色海报 · 完整画面' },
  { src: 'assets/gallery/fan-visual-poster.jpeg', title: 'KAHO LEE 主题图', sub: '粉丝视觉 · 海报设计' },
];
const certs = [
  { src: 'assets/certs/wowland-award-g07.jpg?v=2', title: '最佳方案奖', sub: 'WowLand AI 实战营 · 项目实践证明' },
  { src: 'assets/certs/wowland-completion-wz.jpg', title: '结业证书', sub: 'WowLand AI 实战营 · 完成全部实践任务' },
];
let lightboxItems = works;
const lightbox = document.querySelector('#lightbox');
const lightboxImg = document.querySelector('#lightbox-img');
const lightboxTitle = document.querySelector('#lightbox-title');
const lightboxSub = document.querySelector('#lightbox-sub');
const lightboxCount = document.querySelector('#lightbox-count');
const workButtons = Array.from(document.querySelectorAll('.work-btn'));
let lightboxIndex = 0;
let lastFocused = null;

function renderLightbox() {
  const items = lightboxItems || works;
  const item = items[lightboxIndex] || items[0];
  lightboxImg.src = item.src;
  lightboxImg.alt = `${item.title}，${item.sub}`;
  lightboxTitle.textContent = item.title;
  lightboxSub.textContent = item.sub;
  lightboxCount.textContent = `${String(lightboxIndex + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
}

function openLightbox(index, items) {
  if (!lightbox) return;
  lightboxItems = items || works;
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
  const n = (lightboxItems || works).length;
  lightboxIndex = (lightboxIndex + delta + n) % n;
  renderLightbox();
}

workButtons.forEach((button) => {
  button.addEventListener('click', () => openLightbox(Number(button.dataset.work || 0), works));
});
document.querySelectorAll('.cert-card').forEach((button) => {
  button.addEventListener('click', () => openLightbox(Number(button.dataset.cert || 0), certs));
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


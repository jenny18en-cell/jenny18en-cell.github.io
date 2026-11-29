const rootElement = document.documentElement;
const themeToggle = document.querySelector('#theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme, remember = true) {
  const isNight = theme === 'night';
  rootElement.dataset.theme = isNight ? 'night' : 'day';
  if (themeToggle) {
    themeToggle.setAttribute('aria-pressed', String(isNight));
    themeToggle.setAttribute('aria-label', isNight ? '切换至白天模式' : '切换至夜晚模式');
    themeToggle.querySelector('.theme-icon').textContent = isNight ? '☾' : '☼';
    themeToggle.querySelector('.theme-label').textContent = isNight ? '夜晚' : '白天';
  }
  if (themeMeta) themeMeta.content = isNight ? '#172733' : '#fbfaf6';
  if (remember) {
    try { localStorage.setItem('weizhen-site-theme', isNight ? 'night' : 'day'); } catch { /* Storage can be unavailable in private browsing. */ }
  }
  window.dispatchEvent(new CustomEvent('site-theme-change', { detail: { theme: isNight ? 'night' : 'day' } }));
}

let savedTheme = 'day';
try { savedTheme = localStorage.getItem('weizhen-site-theme') || 'day'; } catch { /* Use the warm daytime palette. */ }
applyTheme(savedTheme, false);
themeToggle?.addEventListener('click', () => {
  applyTheme(rootElement.dataset.theme === 'night' ? 'day' : 'night');
});

const avatarStage = document.querySelector('#avatar-stage');
const avatarCanvas = document.querySelector('#avatar-canvas');
const avatarAction = document.querySelector('#avatar-action');
const avatarMessage = document.querySelector('#avatar-message');
const avatarFallback = document.querySelector('#avatar-fallback');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let renderer;
let avatarGroup;
let avatarCamera;
let avatarScene;
let avatarFrame = 0;
let avatarIsVisible = true;
let pageIsVisible = !document.hidden;
let pointerTarget = { x: 0, y: 0 };
let pointerSmooth = { x: 0, y: 0 };
let greetingStarted = -Infinity;
let greetingTimer = 0;
let lastAvatarFrame = 0;

function greet() {
  greetingStarted = performance.now();
  if (avatarMessage) {
    avatarMessage.textContent = '你好呀！';
    avatarMessage.classList.add('is-active');
    window.clearTimeout(greetingTimer);
    greetingTimer = window.setTimeout(() => {
      avatarMessage.textContent = '嗨，我是韦祯';
      avatarMessage.classList.remove('is-active');
    }, 1800);
  }
  if (avatarStage && !avatarStage.classList.contains('is-ready')) {
    avatarStage.classList.remove('fallback-wave');
    void avatarStage.offsetWidth;
    avatarStage.classList.add('fallback-wave');
    window.setTimeout(() => avatarStage.classList.remove('fallback-wave'), 850);
  }
  drawAvatar(performance.now(), true);
}

avatarAction?.addEventListener('click', greet);
avatarCanvas?.addEventListener('click', greet);
avatarCanvas?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    greet();
  }
});
avatarStage?.addEventListener('pointermove', (event) => {
  const bounds = avatarStage.getBoundingClientRect();
  pointerTarget = {
    x: Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1)),
    y: Math.max(-1, Math.min(1, 1 - ((event.clientY - bounds.top) / bounds.height) * 2)),
  };
  avatarStage.classList.add('is-hovered');
});
avatarStage?.addEventListener('pointerleave', () => {
  pointerTarget = { x: 0, y: 0 };
  avatarStage.classList.remove('is-hovered');
});

function renderAvatarFrame(time, force = false) {
  if (!renderer || !avatarGroup || !avatarScene || !avatarCamera) return;
  if (!force && (time - lastAvatarFrame < 30)) return;
  lastAvatarFrame = time;
  const seconds = time / 1000;
  const easing = reducedMotion.matches ? 1 : 0.09;
  pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * easing;
  pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * easing;

  const sinceGreeting = time - greetingStarted;
  const bounce = sinceGreeting >= 0 && sinceGreeting < 780
    ? Math.sin(Math.PI * (sinceGreeting / 780)) : 0;
  avatarGroup.rotation.y += (pointerSmooth.x * 0.19 - avatarGroup.rotation.y) * easing;
  avatarGroup.rotation.x += (-pointerSmooth.y * 0.06 - avatarGroup.rotation.x) * easing;
  avatarGroup.rotation.z += (-pointerSmooth.x * 0.018 - avatarGroup.rotation.z) * easing;
  avatarGroup.position.y = -0.08 + (reducedMotion.matches ? 0 : Math.sin(seconds * 1.3) * 0.018) + bounce * 0.12;
  const scale = 1 + bounce * 0.035;
  avatarGroup.scale.set(scale, scale, 1);
  renderer.render(avatarScene, avatarCamera);
}

function drawAvatar(time = performance.now(), force = false) {
  renderAvatarFrame(time, force);
}

function runAvatarLoop(time) {
  avatarFrame = 0;
  if (!pageIsVisible || !avatarIsVisible || reducedMotion.matches) {
    drawAvatar(time, true);
    return;
  }
  drawAvatar(time);
  avatarFrame = window.requestAnimationFrame(runAvatarLoop);
}

function beginAvatarLoop() {
  if (!avatarFrame && pageIsVisible && avatarIsVisible && !reducedMotion.matches) {
    avatarFrame = window.requestAnimationFrame(runAvatarLoop);
  } else {
    drawAvatar(performance.now(), true);
  }
}

async function initAvatar() {
  if (!avatarStage || !avatarCanvas) return;
  try {
    const THREE = await import('./vendor/three.module.min.js?v=three-r187');
    const texture = await new Promise((resolve, reject) => {
      new THREE.TextureLoader().load('./assets/avatar-cutout.png', resolve, undefined, reject);
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;

    avatarScene = new THREE.Scene();
    avatarCamera = new THREE.OrthographicCamera(-2, 2, 2.32, -2.32, 0.1, 30);
    avatarCamera.position.set(0, 0.12, 9);
    avatarCamera.lookAt(0, 0.12, 0);

    avatarGroup = new THREE.Group();
    const figure = new THREE.Mesh(
      new THREE.PlaneGeometry(2.56, 4.24),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.01,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    figure.position.set(0, -0.12, 0);
    avatarGroup.add(figure);
    avatarScene.add(avatarGroup);

    renderer = new THREE.WebGLRenderer({
      canvas: avatarCanvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    avatarStage.classList.add('is-ready');

    const resize = () => {
      const width = Math.max(avatarStage.clientWidth, 1);
      const height = Math.max(avatarStage.clientHeight, 1);
      const halfHeight = 2.32;
      const halfWidth = halfHeight * (width / height);
      avatarCamera.left = -halfWidth;
      avatarCamera.right = halfWidth;
      avatarCamera.top = halfHeight;
      avatarCamera.bottom = -halfHeight;
      avatarCamera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      drawAvatar(performance.now(), true);
    };
    if ('ResizeObserver' in window) {
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(avatarStage);
    } else {
      window.addEventListener('resize', resize);
    }
    resize();

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        avatarIsVisible = entry.isIntersecting;
        if (avatarIsVisible) beginAvatarLoop();
        else if (avatarFrame) {
          window.cancelAnimationFrame(avatarFrame);
          avatarFrame = 0;
        }
      }, { threshold: 0.02 });
      observer.observe(avatarStage);
    }
    document.addEventListener('visibilitychange', () => {
      pageIsVisible = !document.hidden;
      if (!pageIsVisible && avatarFrame) {
        window.cancelAnimationFrame(avatarFrame);
        avatarFrame = 0;
      } else if (pageIsVisible) beginAvatarLoop();
    });
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches && avatarFrame) {
        window.cancelAnimationFrame(avatarFrame);
        avatarFrame = 0;
        drawAvatar(performance.now(), true);
      } else beginAvatarLoop();
    });
    window.addEventListener('site-theme-change', () => drawAvatar(performance.now(), true));
    beginAvatarLoop();
  } catch {
    avatarStage?.classList.add('is-fallback');
    if (avatarFallback) avatarFallback.alt = '韦祯的全身 Q 版形象';
  }
}
initAvatar();

const galleryStage = document.querySelector('#gallery-stage');
const galleryCards = Array.from(document.querySelectorAll('.gallery-card'));
const galleryCaption = document.querySelector('#gallery-caption');
const galleryDots = Array.from(document.querySelectorAll('#gallery-progress button'));
const galleryTitles = [
  ['舞台服装角色练习', '角色三视图 · 视觉创作'],
  ['角色主题海报', '原创角色 · 视觉练习'],
  ['KAHO LEE 主题图', '粉丝视觉 · 海报设计'],
  ['角色造型练习', '角色绘制 · 风格探索'],
];
let activeGalleryIndex = 0;
let pointerStartX = null;
let pointerStartY = null;
let suppressGalleryClick = false;

function showGallerySlide(nextIndex) {
  if (!galleryCards.length) return;
  activeGalleryIndex = (nextIndex + galleryCards.length) % galleryCards.length;
  const previousIndex = (activeGalleryIndex + galleryCards.length - 1) % galleryCards.length;
  const followingIndex = (activeGalleryIndex + 1) % galleryCards.length;

  galleryCards.forEach((card, index) => {
    card.classList.remove('is-active', 'is-prev', 'is-next', 'is-behind');
    if (index === activeGalleryIndex) card.classList.add('is-active');
    else if (index === previousIndex) card.classList.add('is-prev');
    else if (index === followingIndex) card.classList.add('is-next');
    else card.classList.add('is-behind');
    card.setAttribute('aria-pressed', String(index === activeGalleryIndex));
  });

  galleryDots.forEach((dot, index) => {
    if (index === activeGalleryIndex) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });

  const [title, subtitle] = galleryTitles[activeGalleryIndex];
  if (galleryCaption) {
    galleryCaption.querySelector('.gallery-count').innerHTML =
      String(activeGalleryIndex + 1).padStart(2, '0') + ' <i>/ ' + String(galleryCards.length).padStart(2, '0') + '</i>';
    galleryCaption.querySelector('strong').textContent = title;
    galleryCaption.querySelector('small').textContent = subtitle;
  }
}

galleryCards.forEach((card, index) => {
  card.addEventListener('click', () => {
    if (suppressGalleryClick) {
      suppressGalleryClick = false;
      return;
    }
    if (index === activeGalleryIndex) showGallerySlide(activeGalleryIndex + 1);
    else showGallerySlide(index);
  });
});
document.querySelector('#gallery-prev')?.addEventListener('click', () => showGallerySlide(activeGalleryIndex - 1));
document.querySelector('#gallery-next')?.addEventListener('click', () => showGallerySlide(activeGalleryIndex + 1));
galleryDots.forEach((dot, index) => dot.addEventListener('click', () => showGallerySlide(index)));
galleryStage?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    showGallerySlide(activeGalleryIndex - 1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    showGallerySlide(activeGalleryIndex + 1);
  }
});
galleryStage?.addEventListener('pointerdown', (event) => {
  pointerStartX = event.clientX;
  pointerStartY = event.clientY;
  suppressGalleryClick = false;
});
window.addEventListener('pointerup', (event) => {
  if (pointerStartX === null) return;
  const deltaX = event.clientX - pointerStartX;
  const deltaY = event.clientY - pointerStartY;
  pointerStartX = null;
  pointerStartY = null;
  if (Math.abs(deltaX) > 44 && Math.abs(deltaX) > Math.abs(deltaY) * 1.15) {
    suppressGalleryClick = true;
    showGallerySlide(activeGalleryIndex + (deltaX < 0 ? 1 : -1));
    window.setTimeout(() => { suppressGalleryClick = false; }, 250);
  }
});
galleryStage?.addEventListener('pointercancel', () => {
  pointerStartX = null;
  pointerStartY = null;
});
showGallerySlide(0);



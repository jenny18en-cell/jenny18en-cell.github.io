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
  if (themeMeta) themeMeta.content = isNight ? '#182530' : '#fbfaf7';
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

const stage = document.querySelector('.avatar-stage');
const canvas = document.querySelector('#avatar-canvas');
const actionButton = document.querySelector('#avatar-action');
const message = document.querySelector('#avatar-message');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let avatarRoot;
let head;
let wavingArm;
let renderer;
let avatarScene;
let avatarCamera;
let renderFrame = 0;
let pageIsVisible = !document.hidden;
let stageIsVisible = true;
let pointerTarget = { x: 0, y: 0 };
let pointerSmooth = { x: 0, y: 0 };
let gestureStarted = -Infinity;
let gestureMessageTimer;

function announce(text) {
  if (!message) return;
  message.textContent = text;
  message.classList.add('is-active');
  window.clearTimeout(gestureMessageTimer);
  gestureMessageTimer = window.setTimeout(() => {
    message.classList.remove('is-active');
    message.textContent = '你好，我是韦祯';
  }, 2000);
}

function triggerGesture() {
  gestureStarted = performance.now();
  announce('你好呀！');
  if (stage && !stage.classList.contains('is-ready')) {
    stage.classList.remove('fallback-wave');
    void stage.offsetWidth;
    stage.classList.add('fallback-wave');
    window.setTimeout(() => stage.classList.remove('fallback-wave'), 850);
  }
  drawOnce();
}

actionButton?.addEventListener('click', triggerGesture);

if (stage && canvas) {
  stage.addEventListener('pointermove', (event) => {
    const bounds = stage.getBoundingClientRect();
    pointerTarget = {
      x: Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1)),
      y: Math.max(-1, Math.min(1, 1 - ((event.clientY - bounds.top) / bounds.height) * 2)),
    };
    stage.classList.add('is-hovered');
  });
  stage.addEventListener('pointerleave', () => {
    pointerTarget = { x: 0, y: 0 };
    stage.classList.remove('is-hovered');
  });
  canvas.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      triggerGesture();
    }
  });
  stage.addEventListener('click', (event) => {
    if (!stage.classList.contains('is-ready') && event.target !== actionButton) triggerGesture();
  });
}

function drawOnce() {
  if (!renderer || !avatarRoot || !avatarScene || !avatarCamera) return;
  updateAvatar(performance.now());
  renderer.render(avatarScene, avatarCamera);
}

function updateAvatar(now) {
  if (!avatarRoot) return;
  const seconds = now / 1000;
  const easing = reducedMotion.matches ? 1 : 0.075;
  pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * easing;
  pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * easing;

  const elapsed = now - gestureStarted;
  const progress = Math.min(1, Math.max(0, elapsed / 1800));
  const gesture = elapsed >= 0 && elapsed < 1800 ? Math.sin(Math.PI * progress) : 0;
  avatarRoot.rotation.y += (pointerSmooth.x * 0.24 - avatarRoot.rotation.y) * easing;
  avatarRoot.rotation.x += (-pointerSmooth.y * 0.055 - avatarRoot.rotation.x) * easing;
  avatarRoot.position.y = -1.34 + (reducedMotion.matches ? 0 : Math.sin(seconds * 1.45) * 0.022);
  if (head) {
    head.rotation.y += (pointerSmooth.x * 0.14 - head.rotation.y) * easing;
    head.rotation.x += (-pointerSmooth.y * 0.08 + (reducedMotion.matches ? 0 : Math.sin(seconds * 1.7) * 0.012) - head.rotation.x) * easing;
  }
  if (wavingArm) {
    const wristWiggle = reducedMotion.matches ? 0 : Math.sin(seconds * 24) * 0.16 * gesture;
    wavingArm.rotation.z = 0.18 + gesture * 1.55 + wristWiggle;
  }
}

function startRendering(scene, camera) {
  if (renderFrame || !renderer || !pageIsVisible || !stageIsVisible || reducedMotion.matches) return;
  const animate = (now) => {
    renderFrame = 0;
    if (!pageIsVisible || !stageIsVisible || reducedMotion.matches) return;
    updateAvatar(now);
    renderer.render(scene, camera);
    renderFrame = window.requestAnimationFrame(animate);
  };
  renderFrame = window.requestAnimationFrame(animate);
}

function drawOnceWith(scene, camera) {
  if (!renderer) return;
  updateAvatar(performance.now());
  renderer.render(scene, camera);
}

function makeCharacter(THREE, scene) {
  const clickableMeshes = [];
  const material = (color, roughness = 0.72, options = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...options });
  const skin = material('#f3b99d');
  const cheek = material('#ec9b8d', 0.85, { transparent: true, opacity: 0.42 });
  const hairMat = material('#2d2024', 0.48);
  const hairLight = material('#483137', 0.5);
  const blouse = material('#fffaf3', 0.78);
  const skirtMat = material('#c98f78', 0.78);
  const skirtLight = material('#d9a08b', 0.82);
  const shoeMat = material('#fffaf5', 0.7);
  const soleMat = material('#c3dce1', 0.8);
  const eyeWhite = material('#fffdf9', 0.45);
  const iris = material('#432a2a', 0.33);
  const pupilHighlight = new THREE.MeshBasicMaterial({ color: '#fff9ed' });
  const accentBlue = material('#9ecbd5', 0.52);
  const accentRose = material('#e8ad9f', 0.55);
  const buttonMat = material('#8fb4bf', 0.5);

  const addMesh = (parent, geometry, mat, position, scale = [1, 1, 1], rotationZ = 0, clickable = true) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.rotation.z = rotationZ;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (clickable) clickableMeshes.push(mesh);
    return mesh;
  };
  const sphere = new THREE.SphereGeometry(1, 28, 20);
  const avatar = new THREE.Group();
  avatarRoot = avatar;
  avatar.position.y = -1.34;
  scene.add(avatar);

  // A long bob silhouette gives the head the same dark, straight-haired outline as the reference character.
  head = new THREE.Group();
  head.position.set(0, 2.48, 0.04);
  avatar.add(head);
  const faceSphere = new THREE.SphereGeometry(1, 28, 20);
  addMesh(head, sphere, hairMat, [0, -0.05, -0.06], [0.65, 0.78, 0.57], 0, false);
  // The face and front hair sit on one pivot, so the eyes follow the pointer as the head turns.
  addMesh(head, faceSphere, skin, [0, 0, 0], [0.57, 0.68, 0.51]);
  addMesh(head, sphere, cheek, [-0.35, -0.16, 0.391], [0.13, 0.07, 0.03]);
  addMesh(head, sphere, cheek, [0.35, -0.16, 0.391], [0.13, 0.07, 0.03]);
  for (const side of [-1, 1]) {
    addMesh(head, sphere, eyeWhite, [side * 0.22, 0.06, 0.446], [0.115, 0.15, 0.065]);
    addMesh(head, sphere, iris, [side * 0.22, 0.04, 0.503], [0.079, 0.11, 0.055]);
    addMesh(head, sphere, pupilHighlight, [side * 0.22 - 0.025, 0.085, 0.55], [0.022, 0.03, 0.018]);
    addMesh(head, sphere, iris, [side * 0.22, 0.205, 0.462], [0.125, 0.025, 0.04], -side * 0.12);
  }
  addMesh(head, sphere, skin, [0, -0.1, 0.49], [0.045, 0.055, 0.035]);
  const smile = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, -0.26, 0.47),
    new THREE.Vector3(0, -0.29, 0.502),
    new THREE.Vector3(0.09, -0.26, 0.47),
  ]);
  addMesh(head, new THREE.TubeGeometry(smile, 16, 0.016, 6, false), material('#9b605b', 0.6), [0, 0, 0]);
  // Soft side locks keep the silhouette full while the face turns.
  addMesh(head, sphere, hairMat, [-0.49, -0.1, -0.01], [0.15, 0.46, 0.18], -0.1);
  addMesh(head, sphere, hairMat, [0.49, -0.1, -0.01], [0.15, 0.46, 0.18], 0.1);
  addMesh(head, new THREE.SphereGeometry(0.63, 28, 18, 0, Math.PI * 2, 0, 1.38), hairMat, [0, 0.17, 0.06], [1, 1, 0.9], 0, false);
  addMesh(head, sphere, hairLight, [-0.22, 0.3, 0.36], [0.18, 0.11, 0.15], -0.28, false);
  addMesh(head, sphere, accentBlue, [-0.31, 0.4, 0.42], [0.07, 0.035, 0.035], 0.24, false);
  addMesh(head, sphere, accentRose, [-0.21, 0.4, 0.42], [0.07, 0.035, 0.035], -0.24, false);

  // Neck and blouse, kept deliberately simple so the tiny UI character reads clearly on a phone.
  addMesh(avatar, sphere, skin, [0, 1.89, 0.01], [0.16, 0.19, 0.15]);
  addMesh(avatar, new THREE.CylinderGeometry(0.34, 0.47, 0.68, 28), blouse, [0, 1.49, 0], [1, 1, 0.82]);
  addMesh(avatar, new THREE.CylinderGeometry(0.36, 0.37, 0.12, 28), shoeMat, [0, 1.13, 0], [1, 1, 0.86]);
  for (const y of [1.58, 1.45, 1.32]) addMesh(avatar, sphere, buttonMat, [0, y, 0.397], [0.024, 0.024, 0.018]);

  // Tapered skirt, plus a narrow hem and belt that catch the scene light.
  addMesh(avatar, new THREE.CylinderGeometry(0.37, 0.61, 0.58, 32), skirtMat, [0, 0.86, 0], [1, 1, 0.83]);
  addMesh(avatar, new THREE.CylinderGeometry(0.59, 0.61, 0.055, 32), skirtLight, [0, 0.58, 0], [1, 1, 0.83]);
  addMesh(avatar, new THREE.CylinderGeometry(0.37, 0.38, 0.09, 28), accentRose, [0, 1.17, 0], [1, 1, 0.86]);

  // Legs, ankle boots, and their pale blue soles.
  for (const side of [-1, 1]) {
    addMesh(avatar, new THREE.CylinderGeometry(0.105, 0.12, 0.53, 18), skin, [side * 0.2, 0.27, 0.01], [1, 1, 0.92], -side * 0.025);
    addMesh(avatar, sphere, shoeMat, [side * 0.2, 0.07, 0.085], [0.19, 0.13, 0.29]);
    addMesh(avatar, sphere, soleMat, [side * 0.2, 0.015, 0.11], [0.195, 0.045, 0.3]);
    addMesh(avatar, sphere, blouse, [side * 0.2, 0.16, 0.02], [0.13, 0.15, 0.14]);
  }

  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.38, 1.78, 0.02);
    pivot.rotation.z = side * 0.18;
    avatar.add(pivot);
    addMesh(pivot, sphere, blouse, [side * 0.13, -0.22, 0], [0.18, 0.3, 0.18], side * 0.35);
    addMesh(pivot, sphere, skin, [side * 0.2, -0.5, 0.025], [0.12, 0.23, 0.13], side * 0.4);
    addMesh(pivot, sphere, skin, [side * 0.24, -0.68, 0.05], [0.15, 0.14, 0.15]);
    return pivot;
  };
  makeArm(-1);
  wavingArm = makeArm(1);

  return clickableMeshes;
}

async function initAvatar() {
  if (!canvas || !stage) return;
  try {
    const THREE = await import('./vendor/three.module.min.js?v=three-r187');
    const width = Math.max(stage.clientWidth, 1);
    const height = Math.max(stage.clientHeight, 1);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1.92 * width / height, 1.92 * width / height, 1.92, -1.92, 0.1, 40);
    avatarScene = scene;
    avatarCamera = camera;
    camera.position.set(0, 0.12, 8);
    camera.lookAt(0, 0.12, 0);

    scene.add(new THREE.HemisphereLight('#f5fbff', '#c8b8aa', 2.05));
    const keyLight = new THREE.DirectionalLight('#fff5e8', 2.35);
    keyLight.position.set(-3.2, 5, 5.5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight('#b4dce5', 1.05);
    fillLight.position.set(3.4, 2.1, 3);
    scene.add(fillLight);

    const clickableMeshes = makeCharacter(THREE, scene);
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    stage.classList.add('is-ready');

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const bounds = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.intersectObjects(clickableMeshes, false).length) triggerGesture();
    });

    const resize = () => {
      const nextWidth = Math.max(stage.clientWidth, 1);
      const nextHeight = Math.max(stage.clientHeight, 1);
      camera.left = -1.92 * nextWidth / nextHeight;
      camera.right = 1.92 * nextWidth / nextHeight;
      camera.top = 1.92;
      camera.bottom = -1.92;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
      drawOnceWith(scene, camera);
    };
    if ('ResizeObserver' in window) {
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(stage);
    } else {
      window.addEventListener('resize', resize);
    }

    const updateSceneTheme = (theme) => {
      const isNight = theme === 'night';
      scene.children.find((child) => child.isHemisphereLight)?.color.set(isNight ? '#a5b3d4' : '#f5fbff');
      scene.children.find((child) => child.isHemisphereLight)?.groundColor.set(isNight ? '#53516c' : '#c8b8aa');
      keyLight.color.set(isNight ? '#d8d9f4' : '#fff5e8');
      fillLight.color.set(isNight ? '#9abbd7' : '#b4dce5');
      drawOnceWith(scene, camera);
    };
    window.addEventListener('site-theme-change', (event) => updateSceneTheme(event.detail.theme));
    updateSceneTheme(rootElement.dataset.theme);

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        stageIsVisible = entry.isIntersecting;
        if (stageIsVisible) {
          drawOnceWith(scene, camera);
          startRendering(scene, camera);
        } else if (renderFrame) {
          window.cancelAnimationFrame(renderFrame);
          renderFrame = 0;
        }
      }, { threshold: 0.01 });
      observer.observe(stage);
    }
    document.addEventListener('visibilitychange', () => {
      pageIsVisible = !document.hidden;
      if (!pageIsVisible && renderFrame) {
        window.cancelAnimationFrame(renderFrame);
        renderFrame = 0;
      } else if (pageIsVisible) startRendering(scene, camera);
    });
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches && renderFrame) {
        window.cancelAnimationFrame(renderFrame);
        renderFrame = 0;
        drawOnceWith(scene, camera);
      } else startRendering(scene, camera);
    });

    drawOnceWith(scene, camera);
    startRendering(scene, camera);
  } catch {
    // Keep the transparent cutout visible if WebGL is blocked or unavailable.
    stage?.classList.add('is-fallback');
  }
}

initAvatar();

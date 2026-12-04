// 首屏 3D 人物：骨骼 Idle + 头部跟随鼠标 + 点击跳一下
// 加载失败或 WebGL 不可用时，保留原来的 2D 立绘作为兜底。
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js?v=8';
import { DRACOLoader } from './vendor/DRACOLoader.js?v=8';

(function () {
  const stage = document.querySelector('.hero-stage');
  const wrap = document.querySelector('#avatar-jump');
  const img = document.querySelector('#avatar-figure');
  const say = document.querySelector('#avatar-say');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!stage || !wrap || !img) return;

  // 3D 加载期间保持空环，不闪静态图；2.2 秒还没好就回落到静态立绘
  function showFallback() {
    document.body.classList.remove('hero-loading');
    document.body.classList.add('show-fallback');
  }
  function use3d() {
    window.clearTimeout(fallbackTimer);
    document.body.classList.remove('hero-loading', 'show-fallback');
    document.body.classList.add('has-3d');
  }
  const fallbackTimer = window.setTimeout(showFallback, 2200);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    showFallback();
    return; // 保留 2D
  }

  renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 3), 3.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // 不做电影级调色，保持贴图原色
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.domElement.className = 'avatar-canvas';
  wrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.648, 3.4);
  camera.lookAt(0, 0.648, 0);

  // 中性白光，不用彩色补光，避免把人物染成粉色
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, 1.32));
  const key = new THREE.DirectionalLight(0xffffff, 1.72);
  key.position.set(1.2, 2.2, 2.6);
  scene.add(key);
  const side = new THREE.DirectionalLight(0xffffff, 0.6);
  side.position.set(-2, 1.0, 1.4);
  scene.add(side);
  const back = new THREE.DirectionalLight(0xffffff, 0.35);
  back.position.set(-1.0, 1.4, -2.2);
  scene.add(back);

  let model = null;
  let mixer = null;
  let headBone = null;
  let actions = {};
  let currentIdle = null;
  let jumping = false;
  let ready = false;

  function resize() {
    const r = renderer.domElement.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    // 浏览器缩放/换屏幕后 DPR 会变，这里重新取一次，避免画面糊掉或错位
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 3), 3.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 竖构图：留 8% 余量，跳跃时头顶不会被画布切掉
    const targetH = 1.46;
    const dist = (targetH / 2) / Math.tan((camera.fov * Math.PI / 180) / 2);
    camera.position.z = dist;
    camera.updateProjectionMatrix();
  }

  const draco = new DRACOLoader();
  draco.setDecoderPath('vendor/draco/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  loader.load('assets/weizhen-bone.glb?v=7', function (gltf) {
    model = gltf.scene;
    model.traverse(function (o) {
      if (o.isMesh) {
        o.frustumCulled = false;
        if (o.material) {
          // 混元导出的材质是金属度 1.0，没有环境贴图会发黑，强制改成布/皮肤质感
          o.material.metalness = 0.0;
          o.material.roughness = 0.78;
          const tex = o.material.map;
          if (tex) {
            // 各向异性过滤：小尺寸显示时贴图不再糊成一片
            tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
            tex.needsUpdate = true;
          }
          o.material.needsUpdate = true;
        }
      }
      if (o.isBone && o.name.toLowerCase() === 'head') headBone = o;
    });

    // 居中 + 落地
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= box.min.y;
    model.rotation.y = 0;
    scene.add(model);

    mixer = new THREE.AnimationMixer(model);
    gltf.animations.forEach(function (clip) {
      if (clip.name === 'Jump') {
        // 只保留身体位移：去掉手臂轨道，点击时手不会自己动（也不会穿模）
        clip.tracks = clip.tracks.filter(function (t) { return !/^(arm|hand)/i.test(t.name); });
        // 跳跃位移缩放；下蹲那一段限制住，避免鞋子掉出画布底边
        clip.tracks.forEach(function (track) {
          if (/^root\.position$/.test(track.name)) {
            for (var i = 0; i < track.values.length; i++) track.values[i] *= 0.45;
            for (var k = 1; k < track.values.length; k += 3) {
              if (track.values[k] < -0.018) track.values[k] = -0.018;
            }
          }
        });
      }
      const a = mixer.clipAction(clip);
      a.loop = clip.name === 'Jump' ? THREE.LoopOnce : THREE.LoopRepeat;
      a.clampWhenFinished = clip.name === 'Jump';
      actions[clip.name] = a;
    });
    currentIdle = actions.Idle || null;
    if (currentIdle) currentIdle.play();

    resize();
    ready = true;
    window.__hero3dT = Math.round(performance.now());
    use3d();
  }, undefined, function () {
    // 加载失败：回落到静态立绘
    console.warn('3D avatar failed, keep 2D');
    showFallback();
  });

  // 播一次性动作（Hi 打招呼 / Jump 跳一下），播完回到待机
  function playOnce(name) {
    if (!ready || jumping) return;
    const a = actions[name];
    if (!a) return;
    jumping = true;
    a.reset();
    a.setLoop(THREE.LoopOnce, 1);
    a.clampWhenFinished = true;
    if (currentIdle) currentIdle.fadeOut(0.15);
    a.fadeIn(0.12).play();
    window.setTimeout(function () {
      a.fadeOut(0.28);
      if (currentIdle) currentIdle.reset().fadeIn(0.3).play();
      jumping = false;
    }, (a.getClip().duration - 0.12) * 1000);
  }

  function jump() { playOnce('Jump'); }
  function hi() { playOnce('Hi'); }

  // 只在"点人物本体"时触发动作：点到卡片、气泡、链接不打断浏览
  function fromUI(target) {
    return !!(target && target.closest && target.closest('.chip, .avatar-say, a, button'));
  }

  stage.addEventListener('click', function (event) {
    if (!ready || fromUI(event.target)) return;
    jump();
  });

  // 键盘：Enter / 空格 等价于点击（监听 document，不必先点一下人物取得焦点）
  document.addEventListener('keydown', function (event) {
    if (!ready) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const t = event.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (t && t.closest && t.closest('a, button, [role="button"]')) return;
    // 只在首屏可见时响应，避免浏览到页面下方误触
    const stageRect = stage.getBoundingClientRect();
    if (stageRect.bottom < 0 || stageRect.top > innerHeight) return;
    event.preventDefault();
    jump();
  });

  // 切换标签页/隐藏时暂停渲染，回来再对齐尺寸，避免视角错位
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    resize();
  });

  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (mixer) mixer.update(dt);
    renderer.render(scene, camera);
  }

  window.__hero3d = {
    jump: jump, actions: actions,
    get jumping() { return jumping; },
    get ready() { return ready; },
    // 调试用：人物在画布内的屏幕包围盒（0~1，相对画布）
    bounds: function () {
      if (!model) return null;
      const box = new THREE.Box3().setFromObject(model);
      const min = box.min.clone(), max = box.max.clone();
      let y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity;
      for (let i = 0; i < 8; i++) {
        const v = new THREE.Vector3(
          i & 1 ? max.x : min.x,
          i & 2 ? max.y : min.y,
          i & 4 ? max.z : min.z
        ).project(camera);
        y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x);
      }
      return { x0: +x0.toFixed(3), x1: +x1.toFixed(3), y0: +y0.toFixed(3), y1: +y1.toFixed(3) };
    }
  };
  window.addEventListener('resize', resize);
  resize();
  tick();
})();

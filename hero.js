// 首屏人物：鼠标追踪倾斜 + 点击跳跃 + 说话气泡
// 只用 transform / opacity，静止后自动停掉 rAF。
(function () {
  const stage = document.querySelector('.hero-stage');
  const figure = document.querySelector('#avatar-figure');
  const jumpEl = document.querySelector('#avatar-jump');
  const floor = document.querySelector('#avatar-floor');
  const sayEl = document.querySelector('#avatar-say');
  const chip = document.querySelector('.hero-stage .chip');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (!stage || !figure || reduce.matches) return;

  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;

  function apply() {
    figure.style.transform =
      'perspective(1100px) rotateY(' + (cx * 6).toFixed(2) + 'deg)' +
      ' rotateX(' + (-cy * 3.2).toFixed(2) + 'deg)' +
      ' translate3d(' + (cx * 3).toFixed(2) + 'px, ' + (cy * -2).toFixed(2) + 'px, 0)';

    if (chip) {
      const d = Number(chip.dataset.depth) || 16;
      chip.style.transform = 'translate3d(' + (cx * d).toFixed(2) + 'px, ' + (cy * d * 0.7).toFixed(2) + 'px, 0)';
    }
  }

  function loop() {
    cx += (tx - cx) * 0.085;
    cy += (ty - cy) * 0.085;
    apply();
    if (Math.abs(tx - cx) > 0.0015 || Math.abs(ty - cy) > 0.0015) {
      raf = requestAnimationFrame(loop);
    } else {
      raf = 0;
    }
  }

  function kick() {
    if (raf) return;
    cx += (tx - cx) * 0.085;
    cy += (ty - cy) * 0.085;
    apply();
    raf = requestAnimationFrame(loop);
  }

  stage.addEventListener('pointermove', function (event) {
    const rect = stage.getBoundingClientRect();
    tx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    ty = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
    kick();
  }, { passive: true });

  stage.addEventListener('pointerleave', function () {
    tx = 0;
    ty = 0;
    kick();
  });

  // ---------- 点击：跳一下 + 说句话 ----------
  const lines = ['嗨，我是韦祯', '在找 AI 产品助理的岗位', '简历在最下面 ↓', '今天也在做原型'];
  let lineIndex = 0;
  let sayTimer = 0;

  function jump() {
    // 3D 版本自己处理跳起，这里只负责说话
    const is3d = document.body.classList.contains('has-3d');
    if (!is3d) {
      if (!jumpEl || jumpEl.classList.contains('is-jumping')) return;
      jumpEl.classList.remove('is-jumping');
      // 强制重排，让动画能连续触发
      void jumpEl.offsetWidth;
      jumpEl.classList.add('is-jumping');
      stage.classList.add('is-jumping');
      window.setTimeout(function () {
        jumpEl.classList.remove('is-jumping');
        stage.classList.remove('is-jumping');
      }, 700);
    }

    if (sayEl) {
      window.clearTimeout(sayTimer);
      sayEl.textContent = lines[lineIndex % lines.length];
      lineIndex += 1;
      sayEl.classList.add('is-on');
      sayTimer = window.setTimeout(function () { sayEl.classList.remove('is-on'); }, 2200);
    }
  }

  // 只在点人物本体时说话；点卡片/链接不触发
  function fromUI(target) {
    return !!(target && target.closest && target.closest('.chip, .avatar-say, a, button'));
  }
  stage.addEventListener('click', function (event) {
    if (fromUI(event.target)) return;
    jump();
  });
  stage.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      jump();
    }
  });
  // 点击时不要因为聚焦而把页面滚走
  stage.addEventListener('pointerdown', function (event) {
    if (event.pointerType === 'mouse') {
      event.preventDefault();
    }
  });
  stage.tabIndex = 0;
  stage.setAttribute('role', 'button');
  stage.setAttribute('aria-label', '韦祯的个人形象，点一下她会跳起来');
})();

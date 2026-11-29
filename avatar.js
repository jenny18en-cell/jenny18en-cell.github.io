// 保真多视角角色 + 全站樱花花瓣
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motion = document.querySelector('#avatar-motion');
  const stage = document.querySelector('#avatar-stage');
  const message = document.querySelector('#avatar-message');
  const views = Array.from(document.querySelectorAll('.avatar-view'));
  const greetings = ['你好呀，我是韦祯', '谢谢你停下来看看', '慢慢来，也在好好长大', '今天也先动手试试'];

  if (motion && stage && views.length) {
    let angle = 0;
    let targetAngle = 0;
    let dragging = false;
    let lastX = 0;
    let downX = 0;
    let downY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let waving = false;
    let greetingIndex = 0;
    let waveTimer = 0;
    let messageTimer = 0;
    let activeView = 'front';

    const shortestDelta = (target, current) => ((target - current + 540) % 360) - 180;
    const normalized = (value) => ((value % 360) + 360) % 360;

    function setView(name) {
      if (name === activeView) return;
      activeView = name;
      views.forEach((view) => view.classList.toggle('is-active', view.dataset.view === name));
    }

    function viewForAngle(value) {
      const angleValue = normalized(value);
      if (angleValue >= 45 && angleValue < 135) return { name: 'side', center: 90 };
      if (angleValue >= 135 && angleValue < 225) return { name: 'back', center: 180 };
      if (angleValue >= 225 && angleValue < 315) return { name: 'left', center: 270 };
      return { name: 'front', center: 0 };
    }

    function showMessage(text, duration = 2200) {
      if (!message) return;
      window.clearTimeout(messageTimer);
      message.textContent = text;
      message.classList.add('is-active');
      message.style.opacity = '1';
      messageTimer = window.setTimeout(() => {
        message.classList.remove('is-active');
        message.style.opacity = '';
      }, duration);
    }

    function greet() {
      window.clearTimeout(waveTimer);
      waving = true;
      motion.classList.add('is-waving');
      setView('wave');
      showMessage(greetings[greetingIndex % greetings.length]);
      greetingIndex += 1;
      waveTimer = window.setTimeout(() => {
        waving = false;
        motion.classList.remove('is-waving');
        activeView = '';
      }, 1900);
    }

    motion.addEventListener('pointerdown', (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      dragging = true;
      lastX = downX = event.clientX;
      downY = event.clientY;
      stage.classList.add('is-dragging');
      try { motion.setPointerCapture(event.pointerId); } catch { /* 合成事件无有效指针时忽略 */ }
    });

    motion.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      targetAngle += (event.clientX - lastX) * 0.72;
      lastX = event.clientX;
    });

    function endDrag(event) {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('is-dragging');
      targetAngle = 0;
      if (event && Math.hypot(event.clientX - downX, event.clientY - downY) < 6) greet();
    }
    motion.addEventListener('pointerup', endDrag);
    motion.addEventListener('pointercancel', endDrag);
    motion.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        greet();
      }
      if (event.key === 'ArrowLeft') targetAngle -= 90;
      if (event.key === 'ArrowRight') targetAngle += 90;
    });
    motion.addEventListener('blur', () => { targetAngle = 0; });
    window.addEventListener('avatar:greet', greet);

    const hero = document.querySelector('.hero');
    hero?.addEventListener('pointermove', (event) => {
      if (dragging) return;
      const rect = hero.getBoundingClientRect();
      pointerX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      pointerY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
    });
    hero?.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; });

    function render(time) {
      angle += shortestDelta(targetAngle, angle) * (dragging ? 0.24 : 0.085);
      if (!dragging && Math.abs(shortestDelta(0, angle)) < 0.01) angle = 0;
      const view = viewForAngle(angle);
      if (!waving) setView(view.name);

      const residual = shortestDelta(view.center, normalized(angle));
      const follow = view.name === 'front' && !dragging ? pointerX * 5 : 0;
      const tiltX = !dragging ? -pointerY * 2.5 : 0;
      const idleY = reducedMotion.matches ? 0 : Math.sin(time * 0.0015) * 2.5;
      motion.style.transform = `perspective(1100px) translate3d(0, ${idleY.toFixed(2)}px, 0) rotateX(${tiltX.toFixed(2)}deg) rotateY(${(residual * 0.18 + follow).toFixed(2)}deg)`;
    }
    window.setInterval(() => {
      if (!document.hidden) render(performance.now());
    }, 1000 / 30);
    window.setTimeout(() => showMessage('嗨，我是韦祯', 2400), 700);
  }

  // 轻量花瓣画布：背景图保持清晰，只有少量花瓣缓慢运动
  const canvas = document.querySelector('#petal-canvas');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let petals = [];
  let previous = 0;

  function makePetal(initial = false) {
    return {
      x: Math.random() * width,
      y: initial ? Math.random() * height : -20,
      size: 2.5 + Math.random() * 5,
      speed: 0.018 + Math.random() * 0.026,
      drift: 0.008 + Math.random() * 0.018,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.0018,
      alpha: 0.28 + Math.random() * 0.5,
    };
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = width < 600 ? 14 : 28;
    petals = Array.from({ length: count }, () => makePetal(true));
  }

  function drawPetal(petal) {
    context.save();
    context.translate(petal.x, petal.y);
    context.rotate(petal.rotation);
    context.scale(1, 0.68);
    context.beginPath();
    context.moveTo(0, -petal.size);
    context.bezierCurveTo(petal.size * 0.9, -petal.size * 0.5, petal.size * 0.8, petal.size * 0.75, 0, petal.size);
    context.bezierCurveTo(-petal.size * 0.8, petal.size * 0.75, -petal.size * 0.9, -petal.size * 0.5, 0, -petal.size);
    context.fillStyle = `rgba(249, 196, 211, ${petal.alpha})`;
    context.fill();
    context.restore();
  }

  function animate(time) {
    if (document.hidden || reducedMotion.matches) return;
    const delta = Math.min(time - previous || 16, 40);
    previous = time;
    context.clearRect(0, 0, width, height);
    petals.forEach((petal, index) => {
      petal.phase += delta * 0.0012;
      petal.y += petal.speed * delta;
      petal.x += Math.sin(petal.phase) * petal.drift * delta;
      petal.rotation += petal.spin * delta;
      if (petal.y > height + 24 || petal.x < -40 || petal.x > width + 40) petals[index] = makePetal(false);
      drawPetal(petal);
    });
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.setInterval(() => animate(performance.now()), 1000 / 30);
})();

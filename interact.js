// 页面级交互：自定义光标 + 项目卡跟随高光
(function () {
  const fine = window.matchMedia('(pointer: fine)').matches;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 自定义光标（只给精确指针设备）----------
  if (fine && !reduce) {
    const dot = document.createElement('div');
    dot.className = 'cursor-dot';
    const ring = document.createElement('div');
    ring.className = 'cursor-ring';
    document.body.append(dot, ring);
    dot.style.opacity = '0';
    ring.style.opacity = '0';
    document.body.classList.add('has-cursor');

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let rx = x;
    let ry = y;
    let raf = 0;

    function loop() {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0) translate(-50%,-50%)';
      if (Math.abs(x - rx) > 0.3 || Math.abs(y - ry) > 0.3) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    }

    document.addEventListener('pointermove', function (event) {
      x = event.clientX;
      y = event.clientY;
      dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
      dot.style.opacity = '1';
      ring.style.opacity = '1';
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });

    const hoverSel = 'a, button, .work, .project-card, .profile-card, .hero-stage';
    document.addEventListener('pointerover', function (event) {
      if (event.target.closest && event.target.closest(hoverSel)) document.body.classList.add('cursor-hover');
    }, { passive: true });
    document.addEventListener('pointerout', function (event) {
      if (event.target.closest && event.target.closest(hoverSel)) document.body.classList.remove('cursor-hover');
    }, { passive: true });
    document.addEventListener('pointerdown', function () { document.body.classList.add('cursor-press'); });
    document.addEventListener('pointerup', function () { document.body.classList.remove('cursor-press'); });
  }

  // ---------- 项目卡：光标位置高光 ----------
  if (fine && !reduce) {
    document.querySelectorAll('.project-card').forEach(function (card) {
      card.addEventListener('pointermove', function (event) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (event.clientX - rect.left).toFixed(1) + 'px');
        card.style.setProperty('--my', (event.clientY - rect.top).toFixed(1) + 'px');
      }, { passive: true });
    });
  }
})();


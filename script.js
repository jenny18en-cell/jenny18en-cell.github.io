const still = document.querySelector('#avatar-still');
const motion = document.querySelector('#avatar-motion');
const action = document.querySelector('#avatar-action');

if (still && motion && action) {
  let restoreTimer;

  const restoreStill = () => {
    window.clearTimeout(restoreTimer);
    motion.hidden = true;
    still.hidden = false;
    action.disabled = false;
    action.innerHTML = '点我看小人动一下 <span aria-hidden="true">↗</span>';
  };

  action.addEventListener('click', () => {
    still.hidden = true;
    motion.hidden = false;
    motion.src = `${motion.dataset.src}?play=${Date.now()}`;
    action.disabled = true;
    action.textContent = '小人正在动…';
    restoreTimer = window.setTimeout(restoreStill, 8000);
  });

  motion.addEventListener('error', restoreStill);
}

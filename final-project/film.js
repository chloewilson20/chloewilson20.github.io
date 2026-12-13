const reduceFilm = matchMedia('(prefers-reduced-motion: reduce)');
const phoneFilm = matchMedia('(max-width: 760px)');
const saveData = navigator.connection?.saveData === true;

for (const scene of document.querySelectorAll('.film-scene')) {
  const video = scene.querySelector('video');
  const toggle = scene.querySelector('.film-toggle');
  let visible = false;
  let choice = 'auto';

  function updateLabel() {
    const action = video.paused ? 'Play' : 'Pause';
    toggle.textContent = action + ' film';
    toggle.setAttribute('aria-label', action + ' background film');
  }
  function sync() {
    const shouldPlay = visible && !document.hidden && choice !== 'pause' &&
      (choice === 'play' || (!scene.hasAttribute('data-film-manual') && !reduceFilm.matches && !saveData));
    if (!shouldPlay) {
      video.pause();
      updateLabel();
      return;
    }
    if (!video.getAttribute('src')) video.src = phoneFilm.matches ? video.dataset.phone : video.dataset.desktop;
    video.play().catch(updateLabel);
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    choice = video.paused ? 'play' : 'pause';
    if (choice === 'play') visible = true;
    sync();
  });
  video.addEventListener('playing', () => { scene.classList.add('film-ready'); updateLabel(); });
  video.addEventListener('pause', updateLabel);
  video.addEventListener('error', () => { scene.classList.remove('film-ready'); toggle.hidden = true; });
  reduceFilm.addEventListener('change', () => { choice = 'auto'; sync(); });
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      sync();
    }, {threshold:.2});
    observer.observe(scene);
  }
}

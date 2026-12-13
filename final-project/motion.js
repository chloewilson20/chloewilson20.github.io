const hero = document.querySelector('.hero');
const invitation = document.querySelector('.invite');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const pointerPreference = matchMedia('(hover: hover) and (pointer: fine)');
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

let frame = 0;
let pointer;
let reflection = { x: 62, y: 37 };
let observer;

function draw() {
  frame = 0;
  if (motionPreference.matches) return;
  const heroBounds = hero.getBoundingClientRect();
  const inviteBounds = invitation?.getBoundingClientRect();
  if (heroBounds.bottom > 0 && heroBounds.top < innerHeight) {
    const progress = clamp(-heroBounds.top / heroBounds.height, 0, 1);
    const target = pointer ?? { x: 62 + progress * 13, y: 37 + progress * 18 };
    reflection.x += (target.x - reflection.x) * .17;
    reflection.y += (target.y - reflection.y) * .17;
    hero.style.setProperty('--reflection-x', reflection.x.toFixed(2) + '%');
    hero.style.setProperty('--reflection-y', reflection.y.toFixed(2) + '%');
    hero.style.setProperty('--hero-rise', (progress * 17).toFixed(2) + 'px');
    if (Math.hypot(target.x - reflection.x, target.y - reflection.y) > .25) queueDraw();
  }
  if (inviteBounds && inviteBounds.top < innerHeight && inviteBounds.bottom > 0) {
    const warmth = clamp((innerHeight - inviteBounds.top) / (innerHeight * .65), .22, 1);
    invitation.style.setProperty('--heat', warmth.toFixed(3));
  }
}

function queueDraw() {
  if (!frame && !motionPreference.matches) frame = requestAnimationFrame(draw);
}

function followPointer(event) {
  if (motionPreference.matches || !pointerPreference.matches || event.pointerType === 'touch') return;
  const rect = hero.getBoundingClientRect();
  pointer = {
    x: clamp((event.clientX - rect.left) / rect.width * 100, 48, 94),
    y: clamp((event.clientY - rect.top) / rect.height * 100, 18, 78),
  };
  queueDraw();
}
function clearPointer() {
  pointer = undefined;
  queueDraw();
}

function respectPreference() {
  observer?.disconnect();
  if (motionPreference.matches) {
    cancelAnimationFrame(frame);
    frame = 0;
    pointer = undefined;
    for (const property of ['--reflection-x', '--reflection-y', '--hero-rise']) hero.style.removeProperty(property);
    invitation?.style.removeProperty('--heat');
    return;
  }
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('has-entered');
        observer.unobserve(entry.target);
      }
    }, { threshold: .35 });
    for (const section of document.querySelectorAll('.program-teasers, .editorial > h2')) {
      if (!section.classList.contains('has-entered')) observer.observe(section);
    }
  }
  queueDraw();
}

if (hero) {
  addEventListener('scroll', queueDraw, { passive: true });
  addEventListener('resize', queueDraw);
  hero.addEventListener('pointermove', followPointer, { passive: true });
  hero.addEventListener('pointerleave', clearPointer);
  pointerPreference.addEventListener('change', clearPointer);
  motionPreference.addEventListener('change', respectPreference);
  respectPreference();
}

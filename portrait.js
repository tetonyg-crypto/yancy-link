const portrait = document.querySelector('.portrait');
const video = portrait.querySelector('video');
const sound = document.querySelector('.sound');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function setSound(enabled) {
  video.muted = !enabled;
  video.loop = !enabled;
  sound.classList.toggle('speaking', enabled);
  sound.title = enabled ? 'Mute' : 'Play with sound';
  sound.setAttribute('aria-label', sound.title);
}

function playPortrait(fromStart = false) {
  if (!video.src) video.src = video.dataset.src;
  if (fromStart) video.currentTime = 0;
  // Low power mode can block playback until a tap. Keep the still visible.
  video.play().catch(() => { if (video.paused) setSound(false); });
}

function labelPlayback() {
  const label = video.paused ? 'Play profile video' : 'Pause profile video';
  portrait.setAttribute('aria-label', label);
  portrait.title = label;
}

video.addEventListener('play', labelPlayback);
video.addEventListener('pause', labelPlayback);
video.addEventListener('error', () => {
  sound.disabled = true;
  portrait.disabled = true;
  portrait.setAttribute('aria-label', 'Yancy Garcia');
  portrait.removeAttribute('title');
});
let resumeLoop = false;
function finishLine() {
  setSound(false);
  if (resumeLoop && !reduced.matches) playPortrait(true);
  else { video.pause(); video.currentTime = 0; }
}
sound.addEventListener('click', () => {
  if (!video.muted) return finishLine();
  resumeLoop = !video.paused;
  setSound(true);
  playPortrait(true);
});
video.addEventListener('ended', finishLine);
portrait.addEventListener('click', () => video.paused ? playPortrait() : video.pause());
reduced.addEventListener('change', () => { if (reduced.matches) video.pause(); });
setSound(false);
labelPlayback();
if (!reduced.matches) playPortrait();

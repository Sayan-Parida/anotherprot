import { icon, label } from './icons.js';
import { createSceneLight } from './scene-light.js';
import { clamp, createSceneLife } from './scene-life.js';
import { SceneAudio } from './scene-audio.js';

export function mountLandscape(root) {
  const windowElement = root.querySelector('.scene-window');
  const paintings = [...root.querySelectorAll('.painting')];
  const lightCanvas = root.querySelector('.scene-light');
  const lifeCanvas = root.querySelector('.scene-life');
  const period = root.querySelector('.scene-period');
  const status = root.querySelector('#scene-status');
  const motion = root.querySelector('#motion');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const audio = new SceneAudio();
  const life = createSceneLife(lifeCanvas);
  const events = new AbortController();
  const listen = (node, type, handler) => node.addEventListener(type, handler, { signal: events.signal });

  let light;
  let raf = 0;
  let visible = true;
  let paused = preference.matches;
  let target = document.documentElement.dataset.theme === 'night' ? 1 : 0;
  let phaseStart = target;
  let phaseTime = 0;
  let last = 0;
  let average = 16.7;
  let viewGoalX = 0;
  let viewGoalY = 0;
  let viewBounds = windowElement.getBoundingClientRect();
  let lastPointer = 0;
  const frame = { time: 0, phase: target, viewX: 0, viewY: 0, mouseX: -200, mouseY: -200,
    force: 0, gustX: .26, gustAge: 10, chime: 0, chimeAge: 10, quality: 1 };

  function announce(message) { status.textContent = message; }

  function draw() {
    if (light) {
      light.draw(frame);
      lightCanvas.classList.add('ready');
    } else {
      paintings[1].style.opacity = String(clamp(frame.phase * 2));
      paintings[2].style.opacity = String(clamp(frame.phase * 2 - 1));
    }
    life?.(frame);
  }

  function canAnimate() { return visible && !document.hidden && (!paused || frame.phase !== target); }

  function updateLoop() {
    if (!canAnimate()) {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    } else if (!raf) raf = requestAnimationFrame(tick);
  }

  function tick(timestamp) {
    raf = 0;
    const realDelta = last ? timestamp - last : 16.7;
    const dt = Math.min(realDelta, 55) / 1000;
    last = timestamp;
    if (frame.phase !== target) {
      const progress = clamp((timestamp - phaseTime) / 1650);
      const smooth = progress * progress * (3 - 2 * progress);
      frame.phase = progress === 1 ? target : phaseStart + (target - phaseStart) * smooth;
    }
    if (!paused) {
      if (realDelta < 70) average += (realDelta - average) * .025;
      frame.quality += (clamp(1.40 - average / 43, .43, 1) - frame.quality) * .035;
      frame.time += dt;
      frame.force *= Math.exp(-dt * 3.2);
      frame.viewX += (viewGoalX - frame.viewX) * (1 - Math.exp(-dt * 3.1));
      frame.viewY += (viewGoalY - frame.viewY) * (1 - Math.exp(-dt * 3.1));
      frame.gustAge += dt;
      frame.chimeAge += dt;
      frame.chime = Math.sin(frame.chimeAge * 15) * Math.exp(-frame.chimeAge * 2.15);
    }
    draw();
    updateLoop();
  }

  function setNight(night) {
    phaseStart = frame.phase;
    target = night ? 1 : 0;
    phaseTime = performance.now();
    period.textContent = night ? 'Moonlight' : 'Daylight';
    audio.setNight(night);
    if (preference.matches || !visible || document.hidden) {
      frame.phase = target;
      draw();
    }
    updateLoop();
  }

  function setPaused(next) {
    paused = next;
    motion.setAttribute('aria-pressed', String(paused));
    label(motion, paused ? 'Resume landscape motion' : 'Pause landscape motion', paused ? 'play' : 'pause');
    updateLoop();
  }

  function size() {
    viewBounds = windowElement.getBoundingClientRect();
    const density = Math.min(devicePixelRatio || 1, viewBounds.width < 500 ? 1.45 : 1.7);
    for (const canvas of [lightCanvas, lifeCanvas]) {
      canvas.width = Math.max(1, Math.round(viewBounds.width * density));
      canvas.height = Math.max(1, Math.round(viewBounds.height * density));
    }
    draw();
  }

  const resize = new ResizeObserver(size);
  resize.observe(windowElement);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && frame.phase !== target) { frame.phase = target; draw(); }
    updateLoop();
  });
  observer.observe(windowElement);

  Promise.all(paintings.map(painting => painting.decode())).then(() => {
    if (events.signal.aborted) return;
    try { light = createSceneLight(lightCanvas, paintings); } catch { light = null; }
    draw();
    updateLoop();
  }).catch(() => {});
  listen(lightCanvas, 'webglcontextlost', event => {
    event.preventDefault();
    light = null;
    lightCanvas.classList.remove('ready');
    draw();
  });
  listen(lightCanvas, 'webglcontextrestored', () => {
    try { light = createSceneLight(lightCanvas, paintings); } catch { light = null; }
    draw();
  });

  listen(windowElement, 'pointerenter', () => { viewBounds = windowElement.getBoundingClientRect(); });
  listen(windowElement, 'pointermove', event => {
    if (event.pointerType !== 'mouse' || performance.now() - lastPointer > 150) viewBounds = windowElement.getBoundingClientRect();
    const x = clamp((event.clientX - viewBounds.left) / viewBounds.width);
    const y = clamp((event.clientY - viewBounds.top) / viewBounds.height);
    const now = performance.now();
    const distance = Math.hypot(x * 800 - frame.mouseX, y * 310 - frame.mouseY);
    const speed = now - lastPointer < 125 ? distance / Math.max(4, now - lastPointer) : .35;
    frame.mouseX = x * 800;
    frame.mouseY = y * 310;
    frame.force = Math.max(frame.force, clamp(.29 + speed * .44, .3, 1));
    viewGoalX = x * 2 - 1;
    viewGoalY = y * 2 - 1;
    lastPointer = now;
  });
  listen(windowElement, 'pointerleave', () => { viewGoalX = 0; viewGoalY = 0; });
  listen(windowElement, 'click', event => {
    if (event.target.closest('.sound-controls, .temple, .chime')) return;
    const bounds = windowElement.getBoundingClientRect();
    const y = (event.clientY - bounds.top) / bounds.height;
    if (!event.target.closest('.meadow') && y < .65) return;
    if (paused) { announce('Resume landscape motion to send a gust.'); return; }
    frame.gustX = event.detail === 0 ? .29 : clamp((event.clientX - bounds.left) / bounds.width);
    frame.gustAge = 0;
    announce('A gust travels through the meadow.');
  });

  for (const [selector, high] of [['.chime', true], ['.temple', false]]) {
    listen(root.querySelector(selector), 'click', () => {
      if (high) frame.chimeAge = 0;
      else if (!paused) { frame.gustX = .72; frame.gustAge = .16; }
      audio.strike(high);
      announce(audio.ambience ? (high ? 'The wind chime rings.' : 'The temple bell rings.') : 'Enable environmental sound to hear the bells.');
    });
  }
  for (const button of root.querySelectorAll('[data-sound]')) {
    const channel = button.dataset.sound;
    const ambient = channel === 'ambience';
    const caption = ambient ? 'Environmental sound' : 'Background music';
    const paintToggle = () => {
      button.setAttribute('aria-pressed', String(audio[channel]));
      const symbols = ambient ? ['mute', 'volume'] : ['music-off', 'music'];
      button.innerHTML = icon(symbols[Number(audio[channel])]);
      button.dataset.tooltip = `${caption} ${audio[channel] ? 'on' : 'off'}`;
    };
    paintToggle();
    listen(button, 'click', async () => {
      try { await audio.toggle(channel); }
      catch { announce(`${caption} could not start.`); }
      paintToggle();
    });
  }

  listen(motion, 'click', () => setPaused(!paused));
  listen(preference, 'change', event => setPaused(event.matches));
  listen(document, 'visibilitychange', updateLoop);
  period.textContent = target ? 'Moonlight' : 'Daylight';
  setPaused(paused);
  size();

  return {
    setNight,
    dispose() {
      events.abort();
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(raf);
      light?.dispose();
    }
  };
}

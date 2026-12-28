const palette = {
  h: '#242a25', H: '#45463c', s: '#b87752', S: '#dc9d6d', e: '#3d2c25',
  k: '#253f36', K: '#527162', f: '#e1ba87', p: '#414952', P: '#5a6570',
  w: '#e2ded1', b: '#292d32'
};

const portrait = [
  '....hhhh....',
  '...hHHHhh...',
  '..hHHHHhhh..',
  '..hHhhhhhh..',
  '..hhSSShhh..',
  '..hSSSSShh..',
  '..sSeSeSss..',
  '..sSSSSSs...',
  '...sSSSs....',
  '....sss.....',
  '...KKfKK....',
  '..KKKfKKK...',
  '..kKKKKKk...',
  '..kKKKKKk...',
  '..skKKKks...',
  '...kkkkk....',
  '...PPpPP....',
  '...Pp.pP....',
  '...Pp.pP....',
  '...ww.ww....',
  '..bbb.bbb...'
];

export function mountAvatar(button) {
  const canvas = button.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let waveTimer = 0;
  let blinkTimer = 0;
  let blinking = false;
  let waving = false;
  let step = 0;

  function pixel(x, y, color) {
    ctx.fillStyle = palette[color];
    ctx.fillRect(x, y, 1, 1);
  }

  function paint() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    portrait.forEach((row, y) => [...row].forEach((color, x) => {
      if (!palette[color] || (waving && x >= 8 && y >= 11 && y < 16)) return;
      pixel(x + 6, y + 4, blinking && color === 'e' ? 's' : color);
    }));
    if (!waving) return;
    const arm = step % 2 ? [[14,15,'K'],[15,14,'K'],[15,13,'k'],[16,12,'s'],[16,11,'S']]
      : [[14,15,'K'],[15,15,'K'],[16,14,'k'],[17,13,'s'],[18,12,'S']];
    arm.forEach(([x, y, color]) => pixel(x, y, color));
  }

  function blink() {
    if (!reduced.matches && !document.hidden && button.getBoundingClientRect().bottom > 0) {
      blinking = true;
      paint();
      setTimeout(() => { blinking = false; paint(); }, 125);
    }
    blinkTimer = setTimeout(blink, 3900 + Math.random() * 3300);
  }

  button.addEventListener('click', () => {
    clearInterval(waveTimer);
    waving = true;
    step = 0;
    paint();
    if (reduced.matches) {
      waveTimer = setTimeout(() => { waving = false; paint(); }, 650);
    } else {
      waveTimer = setInterval(() => {
        step++;
        if (step === 7) { clearInterval(waveTimer); waving = false; }
        paint();
      }, 110);
    }
  });
  window.addEventListener('pagehide', event => {
    if (!event.persisted) clearTimeout(blinkTimer);
  });
  paint();
  blinkTimer = setTimeout(blink, 4600);
}

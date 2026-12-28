const width = 800;
const height = 310;
const tau = 2 * Math.PI;

export const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const palettes = [
  [[61, 99, 50], [91, 124, 57], [120, 150, 72], [167, 175, 86], [215, 210, 133], [231, 221, 167]],
  [[75, 82, 47], [111, 103, 52], [146, 125, 58], [180, 142, 62], [220, 176, 105], [239, 198, 133]],
  [[30, 55, 68], [44, 72, 84], [63, 96, 107], [86, 120, 129], [133, 161, 170], [161, 183, 190]]
];

function grassColor(group, phase) {
  const step = phase * 2;
  const from = Math.min(1, Math.floor(step));
  return palettes[from][group].map((n, i) => Math.round(n + (palettes[from + 1][group][i] - n) * (step - from))).join(',');
}

export function createSceneLife(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const rand = randomSequence(118);
  const grass = [];
  for (let i = 0; i < 1950; i++) {
    const x = rand() * width;
    const y = 220 + Math.sqrt(rand()) * 95;
    const path = (0.70 - 0.16 * clamp((y / height - .73) / .27)) * width;
    if (Math.abs(x - path) < 16 + (y - 220) * .31 || (y < 235 && x > 460 && x < 670)) continue;
    const near = clamp((y - 220) / 90);
    const silver = rand() < .018 && (x < 220 || x > 690);
    grass.push({ x, y, silver, group: silver ? 5 : Math.floor(rand() * 5),
      length: (5 + rand() * 19 + Number(silver) * 18) * (.48 + near * .80),
      width: (.38 + rand() * .65) * (.6 + near * .6), lean: (rand() - .38) * 13,
      phase: rand() * tau, bend: .34 + rand() * .66, rank: rand() });
  }
  const grouped = Array.from({ length: 6 }, (_, i) => grass.filter(blade => blade.group === i));
  const fireflies = Array.from({ length: 23 }, () => ({ x: rand(), y: rand(), phase: rand() * tau, speed: rand() * .55 + .35 }));
  const leaves = Array.from({ length: 7 }, () => ({ delay: rand() * 36, y: rand(), phase: rand() * tau }));

  function meadow(frame) {
    const { time, phase, mouseX, mouseY, force, gustX, gustAge, quality } = frame;
    for (let group = 0; group < grouped.length; group++) {
      const color = grassColor(group, phase);
      ctx.fillStyle = `rgba(${color},${group === 5 ? .69 : .47})`;
      ctx.beginPath();
      for (const blade of grouped[group]) {
        if (blade.rank > quality) continue;
        const { x, y, length, width: root, lean, bend } = blade;
        const dx = x - mouseX;
        const dy = y - length * .42 - mouseY;
        const local = Math.max(0, 1 - (dx * dx + dy * dy) / 4750);
        const waveDistance = Math.abs(Math.abs(x - gustX * width) - gustAge * 205);
        const ripple = Math.max(0, 1 - waveDistance / 86) * Math.max(0, 1 - gustAge * .52);
        const wind = Math.sin(time * 2.15 - x * .025 + y * .048) * 2.5 + Math.sin(time * 1.05 + blade.phase) * 1.5;
        const deflect = clamp(dx / 14, -1, 1) * local * local * force * 19;
        const tip = lean + bend * (wind + deflect + Math.sign(x - gustX * width) * ripple * 16);
        const rise = length - Math.min(length * .37, Math.abs(tip) * .23);
        ctx.moveTo(x - root, y);
        ctx.quadraticCurveTo(x + tip * .26, y - rise * .61, x + tip, y - rise);
        ctx.quadraticCurveTo(x + tip * .50 + root, y - rise * .52, x + root, y);
        if (blade.silver) {
          for (let j = 0; j < 5; j++) {
            ctx.moveTo(x + tip - j * .68, y - rise + j * 1.1);
            ctx.quadraticCurveTo(x + tip + 4, y - rise - 1 + j * .55, x + tip + 7, y - rise - 4 + j * .84);
            ctx.lineTo(x + tip + 1, y - rise + j * .8);
          }
        }
      }
      ctx.fill();
    }
  }

  function birds(time, phase) {
    const flight = (time + 7) % 47;
    if (flight > 21 || phase > .65) return;
    const opacity = clamp(flight / 3) * clamp((21 - flight) / 4) * (1 - phase);
    ctx.strokeStyle = `rgba(33,49,62,${opacity * .72})`;
    ctx.lineWidth = .85;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const x = 13 + flight * 19 - i * 16;
      const y = 88 - flight * 1.5 + i * 6 + Math.sin(flight * .8 + i) * 2.5;
      const flap = Math.sin(flight * 7.2 - i * 2.1) * 2;
      ctx.moveTo(x - 4.3, y - 1 + flap);
      ctx.quadraticCurveTo(x - 2, y - 1.7, x, y);
      ctx.quadraticCurveTo(x + 2, y - 2, x + 4.3, y - .8 + flap);
    }
    ctx.stroke();
  }

  function driftingLeaves(time, phase) {
    ctx.fillStyle = `rgba(116,145,69,${.68 * (1 - phase * .8)})`;
    for (const leaf of leaves) {
      const age = (time + leaf.delay) % 36;
      if (age > 7) continue;
      const x = 770 - age * 45 - leaf.y * 76;
      const y = 110 + age * 10 + leaf.y * 99 + Math.sin(age * 2 + leaf.phase) * 7;
      ctx.globalAlpha = clamp(age) * clamp((7 - age) * .8);
      ctx.beginPath();
      ctx.ellipse(x, y, 2.6, .5 + Math.abs(Math.sin(age * 3.5)) * .6, age + leaf.phase, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function nightLights(time, phase) {
    if (phase < .56) return;
    for (const fly of fireflies) {
      const x = 36 + fly.x * 715 + Math.sin(time * fly.speed + fly.phase) * 18;
      const y = 213 + fly.y * 68 + Math.cos(time * .62 + fly.phase) * 8;
      const alpha = (phase - .56) * clamp((Math.sin(time * 1.5 * fly.speed + fly.phase) + .43) * 1.35);
      if (alpha < .02) continue;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 7);
      glow.addColorStop(0, `rgba(241,244,158,${alpha})`);
      glow.addColorStop(.27, `rgba(219,233,117,${alpha * .62})`);
      glow.addColorStop(1, 'rgba(211,230,104,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 7, y - 7, 14, 14);
      ctx.fillStyle = `rgba(252,251,193,${alpha * 1.6})`;
      ctx.fillRect(x - .65, y - .65, 1.3, 1.3);
    }
  }

  function butterfly(time, phase) {
    const age = (time + 20) % 38;
    if (phase > .5 || age > 9) return;
    const x = 76 + age * 32 + Math.sin(age * 2.3) * 16;
    const y = 235 - 17 * Math.sin(age * 1.3) + Math.cos(age * 5) * 3;
    const wing = 1.3 + Math.abs(Math.sin(age * 14)) * 2.8;
    const alpha = clamp(age * 2) * clamp(9 - age) * (1 - phase * 2);
    ctx.fillStyle = `rgba(249,224,148,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x - wing * .65, y - .9, wing, 1.6, -.65, 0, tau);
    ctx.ellipse(x + wing * .65, y - .9, wing, 1.6, .65, 0, tau);
    ctx.fill();
  }

  return frame => {
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    birds(frame.time, frame.phase);
    meadow(frame);
    driftingLeaves(frame.time, frame.phase);
    nightLights(frame.time, frame.phase);
    butterfly(frame.time, frame.phase);
  };
}

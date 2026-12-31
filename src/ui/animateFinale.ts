import type { PieceColor } from '../chess/chessTypes';
import { poseAt, finaleDurationMs } from './finaleArt';

const tau = Math.PI * 2;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

// All animation derives from elapsed time. Resizing only changes the projection.
export function animateFinale(stage: HTMLElement, canvas: HTMLCanvasElement, side: PieceColor,
  rate: number, origin: () => { x: number; y: number } | undefined) {
  const start = performance.now();
  const ctx = canvas.getContext('2d');
  const warm = side === 'w';
  const palette = warm ? ['#ffcb44', '#fff5be', '#ff5931'] : ['#4df9ee', '#fffabe', '#ffcb54'];
  let request = 0;
  let previous = -1;
  let revealed = false;
  function draw(now: number) {
    const ms = (now - start) * rate;
    const pose = poseAt(side, ms);
    if (pose !== previous) {
      stage.style.setProperty('--x', -(pose % 4) * 25 + '%');
      stage.style.setProperty('--y', -Math.floor(pose / 4) * 25 + '%');
      previous = pose;
    }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const unit = Math.min(w, h);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (!revealed || ms >= 3450) ctx?.clearRect(0, 0, w, h);
    if (ms < 650) {
      const { x, y } = origin() ?? { x: w / 2, y: h / 2 };
      const p = clamp((ms - 100) / 550);
      const radius = Math.hypot(w, h) * p ** 2;
      stage.style.clipPath = 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)';
      if (ctx && p > 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.shadowBlur = 12;
        ctx.shadowColor = palette[0];
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = palette[i];
          ctx.lineWidth = 4 - i;
          ctx.beginPath();
          ctx.arc(0, 0, radius + i * 10, 0, tau);
          ctx.stroke();
        }
        for (let i = 0; i < 70; i++) {
          const a = i * 2.4 + p * (warm ? 2 : .3);
          const r = radius + unit * .2 * Math.sin(i * 39) * p;
          ctx.fillStyle = palette[i % 3];
          ctx.fillRect(Math.sin(a)*r, Math.cos(a)*r, 4, 4);
        }
        ctx.restore();
      }
    } else if (!revealed) {
      revealed = true;
      stage.style.clipPath = 'none';
    }
    if (ctx && ms >= 3450) {
      ctx.save();
      ctx.globalAlpha = clamp((5550 - ms) / 500);
      for (const [delay, x, y] of [[0,.16,.19],[320,.83,.25],[810,.32,.12],[1230,.76,.16]]) {
        const t = (ms - 3450 - delay) / 880;
        if (t < 0 || t > 1) continue;
        ctx.save();
        ctx.translate(w*x, h*y);
        ctx.globalAlpha *= 1 - t*t;
        ctx.lineCap = 'round';
        for (let i = 0; i < 46; i++) {
          const a = tau * i / 46;
          const radius = unit * (warm ? .18 + .08*Math.sin(i*4) : .21);
          ctx.beginPath();
          ctx.strokeStyle = palette[i % 2];
          ctx.lineWidth = 2.6 - t;
          for (const u of [Math.max(0, t - .16), t]) {
            const r = radius * (1 - (1-u)**3);
            ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r + unit*.12*u*u);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      const t = (ms - 3450) / 2100;
      for (let i = 1; i <= 110; i++) {
        const x = w*((i*.618)%1) + Math.sin(12*t+i)*20;
        const y = h*(1.6*t - (i*.3817)%1);
        if (y < 0 || y > h) continue;
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(i+9*t);
        ctx.fillStyle = palette[i%3];
        ctx.fillRect(0,0,6*Math.cos(19*t+i),warm ? 12 : 7);
        ctx.restore();
      }
      ctx.restore();
    }
    if (ms < finaleDurationMs) request = requestAnimationFrame(draw);
  }
  request = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(request);
}

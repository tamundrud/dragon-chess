import { test, expect, openGame, expectTurn } from '../e2e/helpers.js';
import { pawnCaptures, playPawnCapture } from '../e2e/pawnFixtures.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { once } from 'node:events';
import path from 'node:path';

test.describe.configure({ timeout: 240_000 });

for (const capture of pawnCaptures) {
  test(`record ${capture.faction} pawn capture`, async ({ page }, info) => {
    const dir = path.resolve('docs/reviews/artifacts/batch6-videos');
    await mkdir(dir, { recursive: true });
    const name = `${info.project.name}-${capture.faction}`;
    await openGame(page, { pausedClock: true });
    const atlasResponses = ['hooligan', 'meathead'].map(faction =>
      page.waitForResponse(response => response.ok() && response.url().endsWith(`/art/batch6/${faction}.webp`)));
    await playPawnCapture(page, capture);
    await Promise.all(atlasResponses.map(async response => (await response).finished()));

    const ui = page.locator('#game-ui');
    await expect(ui).toHaveAttribute('data-attack-state', 'preparing');
    const phases = new Set();
    let contact = 0;
    let tailFrames = 0;
    async function* frames() {
      for (let frameIndex = 0; frameIndex < 65; frameIndex++) {
        await page.clock.runFor(frameIndex ? 67 : 16);
        const phase = await ui.getAttribute('data-attack-state');
        phases.add(phase);
        const frame = await page.screenshot({ scale: 'css' });
        if (phase === 'impact' && contact < 3 && info.project.name === 'phone-360-portrait') {
          await writeFile(path.join(dir, `${name}-contact-${++contact}.png`), frame);
        }
        yield frame;
        if (phase === 'idle' && ++tailFrames === 5) return;
      }
    }

    const encoder = spawn('ffmpeg', [
      '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '15', '-vcodec', 'png', '-i', '-',
      '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-threads', '2',
      '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', path.join(dir, `${name}.mp4`),
    ], { stdio: ['pipe', 'ignore', 'pipe'] });
    let errors = '';
    encoder.stderr.on('data', chunk => { errors += chunk; });
    const exit = once(encoder, 'close');
    try {
      await pipeline(frames(), encoder.stdin);
      const [code] = await exit;
      expect(code, errors).toBe(0);
    } finally {
      if (encoder.exitCode === null) encoder.kill();
    }
    expect([...phases]).toEqual(['preparing', 'attacking', 'impact', 'recovering', 'idle']);
    await expectTurn(page, capture.after);
  });
}

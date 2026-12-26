// Separate from timed trials. Force GC only after returning to the menu.
import {chromium} from '@playwright/test';
import {preview} from 'vite';

const server = await preview({preview:{host:'127.0.0.1', port:4198, strictPort:true}});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});
try {
  const page = await browser.newPage({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:2});
  const cdp = await page.context().newCDPSession(page);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:4198/', {waitUntil:'networkidle'});
  for (let round=1; round<=10; round++) {
    await page.evaluate(() => performance.clearResourceTimings());
    await page.tap('#new-game-btn');
    await page.locator('[data-game-ready=true]').waitFor();
    const row = await page.evaluate(() => {
      const ui = document.querySelector('#game-ui');
      let fiber = ui[Object.keys(ui).find(k => k.startsWith('__reactFiber$'))];
      for (; fiber; fiber=fiber.return) {
        for (let h=fiber.memoizedState; h; h=h.next) {
          const manager = h.memoizedState?.current;
          if (!manager?.game?.scene || !manager.controller?.getFen) continue;
          const { game, attackScene, boardScene, controller } = manager;
          const input = boardScene.getInputController();
          window.prior ??= [];
          window.prior.push([manager, boardScene, attackScene, game.textures].map(o => new WeakRef(o)));
          const textures = Object.entries(game.textures.list).filter(([key]) =>
            /^(fireworm-|knight-|flamehuffer)/.test(key));
          return {
            sceneCount:game.scene.getScenes().length,
            listeners:[controller.listeners.size, input.selectionListeners.size, input.moveListeners.size,
              game.scale.listenerCount('resize'), attackScene.input.keyboard.listenerCount('keydown-ESC')],
            battleKeys:textures.map(([key])=>key),
            battleBytes:textures.reduce((sum,[,t]) => sum+t.source.reduce((a,s)=>a+s.width*s.height*4,0),0),
          };
        }
      }
      throw Error('No manager');
    });
    const box = await page.locator('#phaser-container canvas').boundingBox();
    const size = Math.floor(Math.min(box.width*.94,box.height*.94,640)/8);
    for (const square of ['g1','f3','e7','e5','f3','e5']) {
      await page.touchscreen.tap(box.x+box.width/2+size*(square.charCodeAt(0)-100.5),
        box.y+box.height/2+size*(4.5-Number(square[1])));
    }
    await page.locator('[data-attack-state=preparing]').waitFor();
    await page.locator('[data-attack-state=idle]').waitFor();
    row.sheet = await page.evaluate(() => performance.getEntriesByType('resource')
      .filter(r => r.name.endsWith('/one_eye.webp')).map(r => [r.transferSize,r.encodedBodySize]));
    await page.tap('#back-menu-btn');
    await page.locator('#new-game-btn').waitFor();
    await page.waitForTimeout(500);
    await cdp.send('HeapProfiler.collectGarbage');
    const retained = await page.evaluate(() => [0,1,2,3].map(i => window.prior.filter(set=>set[i].deref()).length));
    const {jsEventListeners, nodes} = await cdp.send('Memory.getDOMCounters');
    const {result} = await cdp.send('Runtime.evaluate', {
      expression: 'getEventListeners(document).visibilitychange?.length ?? 0',
      includeCommandLineAPI:true, returnByValue:true,
    });
    console.log(JSON.stringify({round,...row,retained,jsEventListeners,nodes,visibility:result.value,errors}));
  }
} finally {
  await browser.close();
  await server.close();
}

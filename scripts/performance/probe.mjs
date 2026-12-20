// Runs in the page, outside the production bundle. All times use performance.now().
export function installProbe({ textures, plies }) {
  const now = () => performance.now();
  let game, manager, scene, previous, touches = 0;
  const frames = [];
  const m = { phases: {}, seen: [], moves: [] };
  window.sample = m;
  const ui = () => document.querySelector('#game-ui');
  const banner = () => document.querySelector('#game-status-banner .chess-faction-turn')?.textContent;
  function allocation() {
    const keys = Object.keys(game.textures.list);
    const pixels = keys.reduce((sum, key) => sum + game.textures.list[key].source
      .reduce((total, source) => total + source.width * source.height, 0), 0);
    return { keys: keys.length, rgbaBytes: pixels * 4 };
  }
  function visible(obj) {
    let opacity = 1;
    for (let parent = obj; parent; parent = parent.parentContainer) {
      if (!parent.visible) return false;
      opacity *= parent.alpha;
    }
    const b = obj.getBounds(), v = scene.cameras.main.worldView;
    return opacity > 0 && b.right > v.left && b.left < v.right && b.bottom > v.top && b.top < v.bottom;
  }
  function render() {
    try {
      if (!m.tap || m.complete) return;
      const time = now();
      if (previous) frames.push(time - previous);
      previous = time;
      if (!scene.stageContainer.visible || (m.both && m.skip)) return;
      const list = scene.cameras.main.renderList;
      if (list.includes(scene.skipButtonText) && visible(scene.skipButtonText)) {
        m.visual ??= time;
        const button = scene.skipContainer;
        if (button.input?.enabled && button.listenerCount('pointerdown') && scene.input.enabled &&
            button.input.hitArea.contains(button.width / 2, button.height / 2)) m.skip ??= time;
      }
      if (m.both) return;
      const drawn = list.filter(o => o.type === 'Image' &&
        (textures.includes(o.texture.key) || !m.seen.includes(o.texture.key)) && visible(o))
        .map(o => o.texture.key);
      for (const key of drawn) if (!m.seen.includes(key)) m.seen.push(key);
      if (drawn.includes(textures[0])) m.actor ??= time;
      if (textures.every(key => drawn.includes(key))) m.both = time;
    } catch (error) {
      m.probeError = String(error);
      game.events.off('postrender', render);
    }
  }
  function observe() {
    const el = ui();
    if (!m.start || !el || el.dataset.gameReady !== 'true') return;
    if (!m.ready) {
      m.ready = now();
      // React stores the existing manager ref on GameUI. No application debug API.
      let fiber = el[Object.keys(el).find(key => key.startsWith('__reactFiber$'))];
      for (; fiber && !manager; fiber = fiber.return) {
        for (let hook = fiber.memoizedState; hook; hook = hook.next) {
          const ref = hook.memoizedState?.current;
          if (ref?.game?.scene && ref.controller?.getFen) { manager = ref; break; }
        }
      }
      if (!manager) { m.probeError = 'GameUI manager unavailable'; return; }
      game = manager.game;
      scene = game.scene.getScene('AttackScene');
      m.initial = allocation();
      game.events.on('postrender', render);
    }
    if (!game || m.complete) return;
    const state = el.dataset.attackState;
    if (m.tap && state !== 'idle') m.phases[state] ??= now();
    const turn = banner();
    if (touches >= 2 && touches === 2 * (m.moves.length + 1) &&
        turn === (m.moves.length % 2 ? 'White to move' : 'Black to move')) {
      m.moves.push({ at: now(), fen: manager.controller.getFen() });
    }
    if (m.tap && m.moves.length === plies && state === 'idle') {
      m.complete = now();
      m.final = allocation();
      game.events.off('postrender', render);
    }
  }
  function pointer(event) {
    if (event.target.closest('#new-game-btn')) {
      performance.clearResourceTimings();
      m.start = now();
    } else if (m.ready && event.target.tagName === 'CANVAS' && !m.complete) {
      touches++;
      if (touches === 2 * plies && textures.length) m.tap = now();
    }
  }
  const observer = new MutationObserver(observe);
  observer.observe(document.body, { attributes: true, childList: true, characterData: true, subtree: true });
  document.addEventListener('pointerdown', pointer, true);
  window.finishProbe = () => {
    observer.disconnect();
    document.removeEventListener('pointerdown', pointer, true);
    game?.events.off('postrender', render);
    if (m.complete) {
      let state, beforeImpact = true;
      const check = new MutationObserver(() => {
        if (ui()?.dataset.attackState === 'impact') beforeImpact = false;
      });
      check.observe(ui(), { attributes: true });
      const track = event => {
        if (event.target.tagName === 'CANVAS') state = ui()?.dataset.attackState;
      };
      document.addEventListener('pointerdown', track, true);
      window.replayState = () => {
        check.disconnect();
        document.removeEventListener('pointerdown', track, true);
        return { state, beforeImpact, fen: manager.controller.getFen() };
      };
    }
    return { ...m, frames, origin: performance.timeOrigin,
      resources: performance.getEntriesByType('resource').map(r =>
        [new URL(r.name).pathname, r.startTime, r.responseEnd, r.encodedBodySize, r.transferSize]) };
  };
}

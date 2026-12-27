// Evaluated in the pinned page after GameUI reports ready. No source transforms.
export function observe({ mode, policy, plies }) {
  const ui = document.querySelector('#game-ui');
  let fiber = ui[Object.keys(ui).find(k=>k.startsWith('__reactFiber$'))];
  let manager;
  for (; fiber && !manager; fiber=fiber.return) {
    for (let hook=fiber.memoizedState; hook; hook=hook.next) {
      const ref = hook.memoizedState?.current;
      if (ref?.game?.scene && ref.controller?.getFen) { manager=ref; break; }
    }
  }
  const {game,controller,boardScene,attackScene:scene} = manager;
  const gl = game.renderer.gl;
  const ext = gl?.getExtension('WEBGL_debug_renderer_info');
  const now = ()=>performance.now();
  const d = window.detail = { renderer:gl ? ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'WebGL' : 'Canvas',
    canvas:[game.canvas.width,game.canvas.height], cpu:navigator.hardwareConcurrency };
  window.position = ()=>controller.getFen();
  if (policy !== 'A') {
    scene.warmMovedPiece = ()=>{};
    const warm = scene.warmCapture.bind(scene);
    // At this revision exposed-defender warming runs inside commitWithAudio.
    let committing=false;
    const commit=manager.commitWithAudio.bind(manager);
    manager.commitWithAudio=(...args)=>{
      committing=true;
      try { return commit(...args); } finally { committing=false; }
    };
    scene.warmCapture = context=>{
      if (policy==='C' && !committing) warm(context);
    };
  }
  if (mode === 'light') {
    let taps=0;
    document.addEventListener('pointerdown',e=>{
      if (e.target.tagName==='CANVAS' && ++taps===2*plies) d.tap=now();
    },true);
    new MutationObserver(()=>{
      if (d.tap && ui.dataset.attackState!=='idle') d.active=true;
      if (d.active && ui.dataset.attackState==='idle') d.idle ??= now();
    }).observe(ui,{attributes:true,attributeFilter:['data-attack-state']});
    return;
  }
  const loop=game.loop;
  // Diagnostic only. Wait on real Phaser frames without modifying either clock.
  window.afterCooldown = () => new Promise(resolve => {
    const check = () => {
      if (loop._coolDown > 0) return;
      game.events.off('postrender',check);
      resolve();
    };
    game.events.on('postrender',check);
  });
  Object.assign(d,{frames:[], installs:[], commits:[], smooth:loop.smoothStep,
    threshold:loop._min, target:loop._target, history:loop.deltaSmoothingMax});
  game.textures.on('addtexture',key=>d.installs.push([key,now()]));
  const wrap = (object,key,fn)=>{
    const original=object[key].bind(object);
    object[key]=(...args)=>fn(original,args);
  };
  wrap(scene.battleAssets,'ensureReady',(call,[assets,done])=>{
    d.prepare=now();
    return call(assets,available=>{
      d.available=available;
      d.prepared=now();
      done(available);
    });
  });
  for (const name of ['pawnPresenter','knightPresenter','firewormPresenter']) {
    wrap(scene[name],'playAttack',(call,[ctx,def,settings,phase,finish])=>{
      d.presenter=name;
      d.start=now();
      d.wallStart=Date.now();
      d.sceneStart=scene.time.now;
      return call(ctx,def,settings,state=>{
        if (state==='impact') d.impact=now();
        phase(state);
      },()=>{
        d.finish=now();
        d.wallFinish=Date.now();
        d.sceneFinish=scene.time.now;
        finish();
      });
    });
  }
  wrap(scene.time,'delayedCall',(call,args)=>{
    if (d.start && !d.finish) d.maxDelay=Math.max(d.maxDelay||0,args[0]);
    return call(...args);
  });
  game.events.on('prestep',(_,delta)=>{
    if (d.start && !d.finish) d.frames.push([now(),loop.rawDelta,delta,loop._coolDown,
      loop.inFocus && document.hasFocus() && !document.hidden,scene.time.timeScale]);
  });
  for (const [object,key,label] of [[controller,'setInputLocked','unlock'],
    [boardScene.getInputController(),'setLocked','boardUnlock']]) {
    wrap(object,key,(call,args)=>{
      const value=call(...args);
      if (d.prepare && !args[0]) d[label]=now();
      return value;
    });
  }
  wrap(controller,'commitMove',(call,args)=>{
    const result=call(...args);
    d.commits.push([now(),Boolean(result)]);
    return result;
  });
}

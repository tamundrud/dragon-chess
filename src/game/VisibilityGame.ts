import Phaser from 'phaser';

/**
 * Phaser 3.90's core VisibilityHandler does not expose its DOM callbacks.
 * Mirror the protected Game.start boot sequence so we can own just those
 * bindings. Recheck this override against core/Game.js on Phaser upgrades.
 */
export class VisibilityGame extends Phaser.Game {
  // Read-only in the public typings, assigned by the engine's start method.
  declare isRunning: boolean;

  private readonly lifetime = new AbortController();

  protected override start(): void {
    this.isRunning = true;
    this.config.postBoot(this);
    const step = this.renderer ? this.step : this.headlessStep;
    this.loop.start(step.bind(this));

    // A game dismissed during boot still needs a frame to run Phaser teardown.
    const { signal } = this.lifetime;
    if (signal.aborted) return;

    const { HIDDEN, VISIBLE, BLUR, FOCUS } = Phaser.Core.Events;
    const { events } = this;
    document.addEventListener('visibilitychange', () => {
      events.emit(document.hidden ? HIDDEN : VISIBLE);
    }, { signal });
    window.addEventListener('blur', () => events.emit(BLUR), { signal });
    window.addEventListener('focus', () => events.emit(FOCUS), { signal });
    if (this.config.autoFocus) window.focus();

    events.on(HIDDEN, this.onHidden, this);
    events.on(VISIBLE, this.onVisible, this);
    events.on(BLUR, this.onBlur, this);
    events.on(FOCUS, this.onFocus, this);
  }

  override destroy(removeCanvas: boolean, noReturn = false): void {
    // Stop forwarding immediately, before Phaser's deferred destruction frame.
    this.lifetime.abort();
    super.destroy(removeCanvas, noReturn);
  }
}

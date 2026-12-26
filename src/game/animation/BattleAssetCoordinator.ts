import type Phaser from 'phaser';
import { BattleImages } from './battleImages';
import type { CaptureAssets } from './captureAssets';
import { deferredArt } from './deferredArt';
import { frameFireworm } from './firewormAssets';
import { frameKnight, KNIGHTS } from './knightAssets';

type Cancel = () => void;

export class BattleAssetCoordinator {
  private images: BattleImages;
  private consumers = new Set<Cancel>();
  private speculative?: Cancel;
  private destroyed = false;

  constructor(private scene: Phaser.Scene) {
    this.images = new BattleImages(scene);
  }

  prepareRig(): void {
    if (!this.destroyed) frameFireworm(this.scene);
  }

  stopPrefetch(): void {
    this.speculative?.();
    this.speculative = undefined;
  }

  prefetch(assets: CaptureAssets, onlyIfIdle = false): Cancel {
    if (onlyIfIdle && this.speculative) return () => {};
    let finished = false;
    const previous = this.speculative;
    const next = this.request(assets, () => {
      finished = true;
      this.speculative = undefined;
    }, true);
    previous?.();
    if (!finished) this.speculative = next;
    return () => {
      if (this.speculative === next) this.stopPrefetch();
    };
  }

  ensureReady(assets: CaptureAssets, done: (available: boolean) => void): Cancel {
    // Subscribe first so shared requests survive promotion with a fresh deadline.
    const cancel = this.request(assets, done, false);
    this.stopPrefetch();
    return cancel;
  }

  private request({ drawables, images }: CaptureAssets, done: (ok: boolean) => void, speculative: boolean): Cancel {
    if (this.destroyed) return () => {};
    const { textures } = this.scene;
    const knights = KNIGHTS.filter(id => drawables.includes(`knight-${id}`));
    const validSheets = () => knights.every(id => !textures.exists(`knight-${id}`) || frameKnight(this.scene, id));
    const rigReady = !drawables.includes('fireworm-sheet') ||
      (textures.exists('fireworm-sheet') && textures.get('fireworm-sheet').has('flame'));
    if (!rigReady || !validSheets() || (drawables.includes('fireworm-raider') && !textures.exists('fireworm-raider'))) {
      done(false);
      return () => {};
    }
    const sources = deferredArt.filter(asset => drawables.includes(asset.key));
    const cancel = () => {
      if (this.consumers.delete(cancel)) release();
    };
    this.consumers.add(cancel);
    const release = this.images.load([...images, ...sources], available => {
      if (this.consumers.delete(cancel)) {
        done(available && validSheets() && drawables.every(key => textures.exists(key)));
      }
    }, speculative);
    return cancel;
  }

  cancel(): void {
    this.stopPrefetch();
    this.consumers.forEach(cancel => cancel());
  }

  destroy(): void {
    this.destroyed = true;
    this.cancel();
  }
}

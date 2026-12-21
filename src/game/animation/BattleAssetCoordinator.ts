import type Phaser from 'phaser';
import { BattleImages } from './battleImages';
import type { CaptureAssets } from './captureAssets';
import { frameFireworm } from './firewormAssets';
import { frameKnight, KNIGHTS } from './knightAssets';

type Cancel = () => void;

export class BattleAssetCoordinator {
  private images: BattleImages;
  private consumers = new Set<Cancel>();
  private invalid = new Set<string>();
  private destroyed = false;

  constructor(private scene: Phaser.Scene) {
    this.images = new BattleImages(scene);
  }

  prepareEager(): void {
    if (this.destroyed) return;
    this.invalid.clear();
    frameFireworm(this.scene);
    const { textures } = this.scene;
    if (!textures.exists('fireworm-sheet') || !textures.get('fireworm-sheet').has('flame')) {
      this.invalid.add('fireworm-sheet');
    }
    for (const id of KNIGHTS) {
      if (!frameKnight(this.scene, id)) this.invalid.add(`knight-${id}`);
    }
  }

  prefetch(assets: CaptureAssets): Cancel {
    return this.ensureReady(assets, () => {});
  }

  ensureReady(assets: CaptureAssets, done: (available: boolean) => void): Cancel {
    if (this.destroyed) return () => {};
    // Phaser still owns the entire boot queue. Never re-request a failed boot image here.
    if (!assets.eager.every(key => !this.invalid.has(key) && this.scene.textures.exists(key))) {
      done(false);
      return () => {};
    }
    const cancel = () => {
      if (this.consumers.delete(cancel)) release();
    };
    this.consumers.add(cancel);
    const release = this.images.load(assets.images, available => {
      if (this.consumers.delete(cancel)) done(available);
    });
    return cancel;
  }

  cancel(): void {
    this.consumers.forEach(cancel => cancel());
  }

  destroy(): void {
    this.destroyed = true;
    this.cancel();
  }
}

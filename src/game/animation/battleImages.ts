import type Phaser from 'phaser';

export interface BattleImage {
  key: string;
  url: string;
  timeoutMs?: number;
  optional?: boolean;
  priority?: HTMLImageElement['fetchPriority'];
  fallback?: string;
  install?: (textures: Phaser.Textures.TextureManager, image: HTMLImageElement) => void;
}

type Done = (ok: boolean) => void;
type Cancel = () => void;

/** A network request belongs to the scene. Deadlines and fallback policy belong to subscribers. */
export class BattleImages {
  private pending = new Map<string, { image: HTMLImageElement; listeners: Set<Done> }>();

  constructor(private scene: Phaser.Scene) {}

  load(assets: BattleImage[], done: Done, speculative = false): Cancel {
    const missing = assets.filter(asset => !this.scene.textures.exists(asset.key));
    const releases: Cancel[] = [];
    let remaining = missing.length;
    let active = true;
    const cancel = () => {
      active = false;
      releases.splice(0).forEach(release => release());
    };
    if (!remaining) done(true);
    for (const asset of missing) {
      if (!active) break;
      const release = this.subscribe(asset, speculative, ok => {
        if (!active) return;
        const failed = !ok && (!asset.optional || (asset.fallback && !this.scene.textures.exists(asset.fallback)));
        if (failed || --remaining === 0) {
          cancel();
          done(!failed);
        }
      });
      if (active) releases.push(release);
      else release();
    }
    return cancel;
  }

  private subscribe(asset: BattleImage, speculative: boolean, done: Done): Cancel {
    const { key, url, timeoutMs = 15000 } = asset;
    const current = this.pending.get(key);
    const request = current ?? { image: new Image(), listeners: new Set<Done>() };
    const { image, listeners } = request;
    if (!current || !speculative) {
      image.fetchPriority = speculative ? 'low' : asset.priority ?? 'auto';
    }
    const release = () => {
      clearTimeout(timer);
      if (!listeners.delete(notify)) return;
      if (!listeners.size && this.pending.get(key) === request) {
        this.pending.delete(key);
        image.onload = image.onerror = null;
        if (asset.install) image.removeAttribute('src');
        else image.src = '';
      }
    };
    const notify = (ok: boolean) => {
      if (!listeners.has(notify)) return;
      release();
      done(ok);
    };
    const timer = setTimeout(() => notify(false), timeoutMs);
    listeners.add(notify);
    if (!current) {
      this.pending.set(key, request);
      const settle = (ok: boolean) => {
        if (this.pending.get(key) !== request) return;
        this.pending.delete(key);
        image.onload = image.onerror = null;
        listeners.forEach(listener => listener(ok));
      };
      image.onerror = () => settle(false);
      image.onload = () => {
        if (this.pending.get(key) !== request) return;
        const textures = this.scene.textures;
        if (!textures.exists(key)) {
          try {
            if (asset.install) asset.install(textures, image);
            else textures.addImage(key, image);
          } catch {
            if (textures.exists(key)) textures.remove(key);
            settle(false);
            return;
          }
        }
        settle(textures.exists(key));
      };
      image.src = url;
    }
    return release;
  }
}

import type Phaser from 'phaser';
import { preloadFireworm } from './firewormAssets';
import { preloadKnights } from './knightAssets';

export function preloadBattle(scene: Phaser.Scene) {
  preloadFireworm(scene, 'webp');
  preloadKnights(scene);
}

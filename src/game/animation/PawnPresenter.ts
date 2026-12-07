import type Phaser from 'phaser';
import { resolveFirewormDefender, defenderFlipX } from './firewormDefender';
import { pawnAttacker, pawnDefender, pawnFacesLeft, pawnRookDefender, pawnTexture, PAWN_FOOTLINE, PAWN_FRAME_SIZE } from './pawnAssets';
import { ATTACK_ART_WIDTH } from './attackLayout';
import type { AttackContext, AttackDefinition, AttackLifecycleState, AttackPlaybackSettings, AttackPresenter } from './attackTypes';

const FLOOR = 462;
const START_X = 211;
const DEFENDER_X = 590;
const ACTOR_SCALE = 0.69;
const PAWN_ORIGIN = PAWN_FOOTLINE / PAWN_FRAME_SIZE;
const FACTIONS = {
  hooligan: {
    label: 'HOOLIGAN · PAWN', attack: 'Shield skid!', impact: 'Clack!', victory: 'Meant to do that!',
    contact: { x: 441, y: 277 }, step: 24, retreat: 35,
  },
  meathead: {
    label: 'MEATHEAD · PAWN', attack: 'Here comes the bump!', impact: 'Thump!', victory: 'Meathead wins!',
    contact: { x: 440, y: 221 }, step: 12, retreat: 24,
  },
};

/** Find the defender's visible edge at the actual strike height, including flipped atlas frames. */
function visibleLeftEdge(image: Phaser.GameObjects.Image, y: number): number {
  const { cutX, cutY, cutWidth, cutHeight, source } = image.frame;
  const row = Math.round((y - image.y) / image.scaleY + image.displayOriginY);
  if (row < 0 || row >= cutHeight) return -image.displayWidth * 0.23;
  const canvas = document.createElement('canvas');
  canvas.width = cutWidth;
  canvas.height = 1;
  const pixels = canvas.getContext('2d');
  if (!pixels || source.image instanceof Uint8Array) return -image.displayWidth * 0.23;

  pixels.drawImage(source.image, cutX, cutY + row, cutWidth, 1, 0, 0, cutWidth, 1);
  const { data } = pixels.getImageData(0, 0, cutWidth, 1);
  for (let x = 0; x < cutWidth; x++) {
    const pixel = image.flipX ? cutWidth - 1 - x : x;
    if (data[pixel * 4 + 3] >= 140) return (x - image.displayOriginX) * image.scaleX;
  }
  return -image.displayWidth * 0.23;
}

export class PawnPresenter implements AttackPresenter {
  private root: Phaser.GameObjects.Container | null = null;
  private timers: Phaser.Time.TimerEvent[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];
  private complete: (() => void) | null = null;

  constructor(
    private scene: Phaser.Scene,
    private parent: Phaser.GameObjects.Container,
    private status: Phaser.GameObjects.Text,
    private attackerLabel: Phaser.GameObjects.Text,
    private defenderLabel: Phaser.GameObjects.Text,
  ) {}

  playAttack(
    context: AttackContext,
    definition: AttackDefinition,
    settings: AttackPlaybackSettings,
    phase: (state: AttackLifecycleState) => void,
    onComplete: () => void,
  ): void {
    this.cleanup();
    this.complete = onComplete;
    const faction = pawnAttacker(context);
    if (!faction) {
      this.finish();
      return;
    }

    const style = FACTIONS[faction];
    const scene = this.scene;
    const root = this.root = scene.add.container(0, 0);
    this.parent.add(root);
    if (settings.presentation === 'arena') {
      root.add(scene.add.image(400, 300, 'fireworm-cove').setDisplaySize(800, 600));
    }
    const origins = settings.presentation === 'arena' ? undefined : settings.origins;
    const mirror = !!origins && pawnFacesLeft(context);
    if (mirror) root.setPosition(ATTACK_ART_WIDTH, 0).setScale(-1, 1);
    const localX = (x: number) => mirror ? ATTACK_ART_WIDTH - x : x;
    const target = scene.add.container(DEFENDER_X, FLOOR);
    const actor = scene.add.container(START_X, FLOOR);
    const art = scene.add.image(0, 0, pawnTexture(faction), 0).setOrigin(0.5, PAWN_ORIGIN).setScale(ACTOR_SCALE);
    actor.add(art);
    const contactY = (style.contact.y - PAWN_FOOTLINE) * ACTOR_SCALE;
    const contactReach = (style.contact.x - PAWN_FRAME_SIZE / 2) * ACTOR_SCALE;

    const defenderId = context.defenderCharacterId;
    const oppositePawn = pawnDefender(context);
    const fallback = resolveFirewormDefender(context, scene.textures.exists(`bishop-${defenderId}-ready`),
      scene.textures.exists(`batch5-${defenderId}-ready`));
    const illustratedPawn = oppositePawn && scene.textures.exists(pawnTexture(oppositePawn));
    const fireworm = fallback.type === 'r' && fallback.color === 'w' && defenderId === 'fireworm';
    const rook = pawnRookDefender(context);
    const rookTexture = rook && scene.textures.exists(`batch4-${rook}-ready`) ? `batch4-${rook}-ready` : undefined;
    const texture = illustratedPawn ? pawnTexture(oppositePawn) : fireworm ? 'fireworm-ready' : rookTexture ?? fallback.texture;
    let defenderHeight = fallback.type === 'r' ? 260 : 235;
    let targetEdge: number;
    if (texture) {
      const defenderArt = scene.add.image(0, 0, texture, illustratedPawn ? 0 : fallback.frame)
        .setOrigin(0.5, illustratedPawn ? PAWN_ORIGIN : 0.94)
        .setFlipX(defenderFlipX(fireworm || illustratedPawn ? 1 : fallback.facing ?? 1, START_X, DEFENDER_X));
      if (illustratedPawn) {
        defenderArt.setScale(oppositePawn === 'meathead' ? 0.65 : 0.59);
        defenderHeight = defenderArt.displayHeight * PAWN_ORIGIN;
      } else {
        defenderArt.setScale(defenderHeight / defenderArt.height);
      }
      target.add(defenderArt);
      targetEdge = visibleLeftEdge(defenderArt, contactY);
    } else {
      const center = -100;
      const radiusX = 71;
      const radiusY = 97.5;
      targetEdge = -radiusX * Math.sqrt(Math.max(0, 1 - ((contactY - center) / radiusY) ** 2));
      target.add(scene.add.ellipse(0, center, radiusX * 2, radiusY * 2, fallback.color === 'b' ? 0x345c75 : 0x93662d)
        .setStrokeStyle(3, 0xc6a477));
      target.add(scene.add.text(0, -100, fallback.type.toUpperCase(), {
        fontFamily: 'Georgia', fontSize: '72px', color: '#fff4da',
      }).setOrigin(0.5).setFlipX(mirror));
      defenderHeight = 196;
    }
    const dazed = scene.add.text(0, -defenderHeight, '✦  ·  ✦', {
      fontSize: '25px', color: '#ffe5a3', stroke: '#462b28', strokeThickness: 3,
    }).setOrigin(0.5).setVisible(false);
    target.add(dazed);
    const effects = scene.add.container(0, 0);
    root.add([target, actor, effects]);

    const contactX = DEFENDER_X + targetEdge;
    const strikeX = contactX - contactReach + 5;
    const at = (ms: number, fn: () => void) => {
      this.timers.push(scene.time.delayedCall(ms * settings.durationScale, fn));
    };
    const tween = (config: Phaser.Types.Tweens.TweenBuilderConfig & { duration: number }) => {
      const animation = scene.tweens.add({ ...config, duration: config.duration * settings.durationScale });
      this.tweens.push(animation);
      return animation;
    };
    const beat = (state: AttackLifecycleState, label: string) => {
      this.status.setText(label);
      phase(state);
    };

    this.attackerLabel.setText(style.label);
    this.defenderLabel.setText(illustratedPawn ? FACTIONS[oppositePawn].label
      : fireworm ? 'FIREWORM · ROOK' : fallback.label.replace('\nART PLACEHOLDER', ''));
    this.status.setText('Getting ready…');

    let approach: Phaser.Tweens.Tween | undefined;
    const impact = (quiet: boolean) => {
      approach?.stop();
      actor.setPosition(strikeX, FLOOR);
      art.setFrame(3);
      const spark = scene.add.star(contactX + 2, FLOOR + contactY, 5, 5, quiet ? 10 : 18, 0xffd986, 0.9);
      effects.add(spark);
      tween({ targets: spark, alpha: 0, duration: 185 });
      if (!quiet) tween({ targets: target, x: DEFENDER_X + 26, angle: 9, duration: 185, ease: 'Sine.easeOut' });
      beat('impact', style.impact);
    };
    const victory = (duration: number, quiet = false) => {
      art.setFrame(5);
      this.status.setText(style.victory);
      tween({ targets: target, alpha: 0, duration, ease: 'Sine.easeIn' });
      if (quiet) return;
      for (const [index, width] of [47, 34, 54].entries()) {
        const wisp = scene.add.ellipse(target.x + index * 12, FLOOR - 33 - index * 47, width, 9, 0xe0c7a9, 0.25)
          .setAngle(-25);
        effects.add(wisp);
        tween({ targets: wisp, x: wisp.x + 27, y: wisp.y - 28, scaleX: 1.7, alpha: 0, duration });
      }
    };

    if (settings.reducedMotion) {
      at(175, () => { art.setFrame(1); beat('attacking', style.attack); });
      at(370, () => impact(true));
      at(585, () => {
        art.setFrame(4);
        dazed.setVisible(true);
        beat('recovering', 'Whoops!');
      });
      at(825, () => victory(205, true));
      at(1080, () => this.finish());
      return;
    }

    if (origins) {
      for (const [piece, square, x] of [[actor, 'attacker', START_X], [target, 'defender', DEFENDER_X]] as const) {
        const point = origins()[square];
        piece.setPosition(localX(point.x), point.y).setScale(0.14);
        const progress = { value: 0 };
        tween({
          targets: progress, value: 1, duration: 270, ease: 'Sine.easeOut',
          onUpdate: () => {
            const start = origins()[square];
            const t = progress.value;
            const startX = localX(start.x);
            piece.setPosition(startX + (x - startX) * t, start.y + (FLOOR - start.y) * t).setScale(0.14 + 0.86 * t);
          },
        });
      }
    }
    const { anticipationDuration, strikeDuration, impactTime, totalDuration } = definition;
    at(anticipationDuration - 250, () => {
      art.setFrame(1);
      tween({ targets: actor, x: START_X - style.step, duration: 180, ease: 'Sine.easeOut' });
    });
    at(anticipationDuration, () => {
      art.setFrame(2);
      approach = tween({ targets: actor, x: strikeX - 5, duration: strikeDuration, ease: 'Quad.easeInOut' });
      for (const [index, radius] of [14, 19, 10].entries()) {
        const dust = scene.add.ellipse(actor.x - 45 - index * 17, FLOOR - 8 - index * 3, radius * 2, radius, 0xceae7e, 0.36);
        effects.add(dust);
        tween({ targets: dust, x: dust.x - 36, y: dust.y - 12, scaleX: 1.5, alpha: 0, duration: 300 });
      }
      beat('attacking', style.attack);
    });
    at(impactTime, () => impact(false));
    at(impactTime + 200, () => {
      art.setFrame(4);
      dazed.setVisible(true);
      tween({ targets: actor, x: strikeX - style.retreat, duration: 190, ease: 'Sine.easeOut' });
      beat('recovering', 'Whoops!');
    });
    at(totalDuration - 460, () => victory(245));
    at(totalDuration - 265, () => {
      if (origins) {
        const start = { x: actor.x, y: actor.y };
        const motion = { value: 0 };
        tween({ targets: motion, value: 1, duration: 235, ease: 'Sine.easeInOut', onUpdate: () => {
          const end = origins().destination;
          const t = motion.value;
          actor.setPosition(start.x + (localX(end.x) - start.x) * t, start.y + (end.y - start.y) * t).setScale(1 - 0.86 * t);
        } });
      }
      tween({ targets: root, alpha: 0, duration: 235, ease: 'Sine.easeIn' });
    });
    at(totalDuration, () => this.finish());
  }

  private finish(): void {
    const callback = this.complete;
    this.cleanup();
    callback?.();
  }

  skip(): void { this.finish(); }

  cleanup(): void {
    this.complete = null;
    this.timers.splice(0).forEach(timer => timer.remove(false));
    this.tweens.splice(0).forEach(tween => tween.remove());
    this.root?.destroy(true);
    this.root = null;
  }
}

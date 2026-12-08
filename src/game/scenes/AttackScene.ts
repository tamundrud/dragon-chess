import Phaser from 'phaser';
import { AttackContext, AttackDefinition, AttackLifecycleState, AttackPlaybackSettings, AttackPresenter } from '../animation/attackTypes';
import { AttackDirector } from '../animation/AttackDirector';
import { CharacterRegistry } from '../characters/CharacterRegistry';
import { AudioController } from '../audio/AudioController';
import { BoardScene } from './BoardScene';
import { KnightPresenter } from '../animation/KnightPresenter';
import { BishopPresenter } from '../animation/BishopPresenter';
import { Batch4Presenter } from '../animation/Batch4Presenter';
import { Batch5Presenter } from '../animation/Batch5Presenter';
import { PawnPresenter } from '../animation/PawnPresenter';
import { loadPawnAtlas, pawnAttacker, pawnDefender, pawnFacesLeft, pawnRookDefender, PAWN_DEFENDER_LOAD_MS } from '../animation/pawnAssets';
import { BATCH5, loadBatch5, type Batch5Id } from '../animation/batch5Assets';
import { BATCH4, loadBatch4, type Batch4Id } from '../animation/batch4Assets';
import { BISHOPS, loadBishop, type BishopId } from '../animation/bishopAssets';
import { KNIGHTS, preloadKnights, frameKnights } from '../animation/knightAssets';
import { FirewormPresenter } from '../animation/FirewormPresenter';
import { preloadFireworm, frameFireworm } from '../animation/firewormAssets';
import { FireDragonPresenter } from '../animation/FireDragonPresenter';
import { ATTACK_ART_WIDTH, ATTACK_ART_HEIGHT, fitAttackArtwork } from '../animation/attackLayout';

export class AttackScene extends Phaser.Scene implements AttackPresenter {
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private artworkContainer!: Phaser.GameObjects.Container;
  private stageContainer!: Phaser.GameObjects.Container;
  private statusText!: Phaser.GameObjects.Text;
  private attackerText!: Phaser.GameObjects.Text;
  private defenderText!: Phaser.GameObjects.Text;
  private skipContainer!: Phaser.GameObjects.Container;
  private skipButtonText!: Phaser.GameObjects.Text;
  private attackerContainer!: Phaser.GameObjects.Container;
  private defenderContainer!: Phaser.GameObjects.Container;
  private impactEffectContainer!: Phaser.GameObjects.Container;
  private firewormPresenter!: FirewormPresenter;
  private knightPresenter!: KnightPresenter;
  private bishopPresenter!: BishopPresenter;
  private batch4Presenter!: Batch4Presenter;
  private batch5Presenter!: Batch5Presenter;
  private pawnPresenter!: PawnPresenter;
  private cancelPawnLoads: (() => void)[] = [];
  private cancelBatch5Load: (() => void) | null = null;
  private cancelBatch5DefenderLoad: (() => void) | null = null;
  private cancelBatch4Load: (() => void) | null = null;
  private cancelBishopLoad: (() => void) | null = null;
  private fireDragonPresenter!: FireDragonPresenter;
  private cleanedUp = true;
  private firewormBoard = false;
  private firewormActive = false;
  private illustratedActive = false;
  private pawnAttacksLeft = false;
  private onCompleteCallback: (() => void) | null = null;

  constructor() {
    super({ key: 'AttackScene' });
  }

  public isPresentationReady(): boolean { return !this.cleanedUp; }

  preload(): void {
    preloadFireworm(this);
    preloadKnights(this);
    // Start the whole boot queue so image completion doesn't depend on a
    // scene update refilling Phaser's Android loader queue.
    this.load.maxParallelDownloads = Math.max(this.load.maxParallelDownloads, this.load.list.size);
  }

  create(): void {
    frameFireworm(this); frameKnights(this);
    this.cleanedUp = false;
    this.overlayGraphics = this.add.graphics();
    this.stageContainer = this.add.container(0, 0);
    this.stageContainer.setVisible(false);

    this.artworkContainer = this.add.container(0, 0);
    this.attackerContainer = this.add.container(0, 0);
    this.defenderContainer = this.add.container(0, 0);
    this.impactEffectContainer = this.add.container(0, 0);

    this.setupStageUI();
    this.scale.on('resize', this.handleResize, this);

    // Register this scene as the presenter for AttackDirector
    AttackDirector.getInstance().registerPresenter(this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleSceneCleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleSceneCleanup, this);
    this.input.keyboard?.on('keydown-ESC', this.handleSkipKey, this);
    this.input.keyboard?.on('keydown-SPACE', this.handleSkipKey, this);
  }

  private handleSkipKey(): void {
    if (this.stageContainer.visible) AttackDirector.getInstance().skip();
  }

  private setupStageUI(): void {
    const width = this.scale.width;
    const height = this.scale.height;

    this.statusText = this.add.text(width / 2, height * 0.22, '', {
      fontSize: '24px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#e0e0e0',
      align: 'center',
    }).setOrigin(0.5);

    this.attackerText = this.add.text(width * 0.25, height * 0.72, '', {
      fontSize: '18px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#d4af37',
      align: 'center',
    }).setOrigin(0.5);

    this.defenderText = this.add.text(width * 0.75, height * 0.72, '', {
      fontSize: '18px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#ef4444',
      align: 'center',
    }).setOrigin(0.5);

    // Interactive Skip Button
    const skipBg = this.add.graphics();
    skipBg.fillStyle(0x151515, 0.95);
    skipBg.fillRoundedRect(-60, -20, 120, 40, 8);
    skipBg.lineStyle(2, 0x444444, 1);
    skipBg.strokeRoundedRect(-60, -20, 120, 40, 8);

    this.skipButtonText = this.add.text(0, 0, 'SKIP >>', {
      fontSize: '14px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#888888',
    }).setOrigin(0.5);

    const skipContainer = this.skipContainer = this.add.container(width / 2, height * 0.85, [skipBg, this.skipButtonText]);
    skipContainer.setSize(120, 40);
    // Phaser offsets input by the container origin. Use the rectangle from setSize.
    skipContainer.setInteractive();
    
    skipContainer.on('pointerdown', (pointer: Phaser.Input.Pointer, localX: number, localY: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      AttackDirector.getInstance().skip();
    });

    this.artworkContainer.add([this.attackerContainer, this.defenderContainer, this.impactEffectContainer]);
    this.stageContainer.add([
      this.artworkContainer,
      this.statusText,
      this.attackerText,
      this.defenderText,
      skipContainer,
    ]);

    this.layoutStage(width, height);

    this.batch4Presenter = new Batch4Presenter(this, this.artworkContainer, this.statusText, this.attackerText, this.defenderText);
    this.batch5Presenter = new Batch5Presenter(this, this.artworkContainer, this.statusText, this.attackerText, this.defenderText);
    this.pawnPresenter = new PawnPresenter(this, this.artworkContainer, this.statusText, this.attackerText, this.defenderText);
    this.bishopPresenter = new BishopPresenter(this, this.artworkContainer, this.statusText, this.attackerText, this.defenderText);
    this.knightPresenter = new KnightPresenter(this, this.artworkContainer, this.statusText, this.attackerText, this.defenderText);
    this.firewormPresenter = new FirewormPresenter(this, this.artworkContainer, this.statusText, this.attackerText, this.defenderText);
    this.fireDragonPresenter = new FireDragonPresenter(
      this,
      this.artworkContainer,
      this.statusText,
      this.attackerText,
      this.defenderText
    );
  }

  public playAttack(
    context: AttackContext,
    definition: AttackDefinition,
    settings: AttackPlaybackSettings,
    onPhaseChange: (phase: AttackLifecycleState) => void,
    onComplete: () => void
  ): void {
    this.cleanUpAttackPresentation();
    this.onCompleteCallback = onComplete;
    this.stageContainer.setVisible(true);
    const bishopActive = BISHOPS.some(id => id === context.attackerCharacterId);
    const batch4Active = BATCH4.some(id => id === context.attackerCharacterId);
    const batch5Active = BATCH5.some(id => id === context.attackerCharacterId);
    const pawn = pawnAttacker(context);
    this.pawnAttacksLeft = !!pawn && settings.presentation !== 'arena' && pawnFacesLeft(context);
    const illustratedActive = this.illustratedActive = !!pawn || KNIGHTS.some(id => id === context.attackerCharacterId) || bishopActive || batch4Active || batch5Active;
    this.firewormActive = definition.id === 'fireworm_fireworks' || illustratedActive;
    this.firewormBoard = this.firewormActive && settings.presentation !== 'arena';
    this.layoutStage(this.scale.width, this.scale.height);
    this.drawOverlay();

    if (definition.id === 'fireworm_fireworks' || illustratedActive) {
      this.attackerContainer.setVisible(false);
      this.defenderContainer.setVisible(false);
      this.impactEffectContainer.setVisible(false);
      const board = this.scene.get('BoardScene') as BoardScene;
      const point = (square: string) => {
        const p = board.getSquareCenter(square);
        const layout = fitAttackArtwork(this.scale.width, this.scale.height);
        return { x:(p.x - layout.x) / layout.scale, y:(p.y - layout.y) / layout.scale };
      };
      const presenter = pawn ? this.pawnPresenter : batch5Active ? this.batch5Presenter : batch4Active ? this.batch4Presenter : bishopActive ? this.bishopPresenter : illustratedActive ? this.knightPresenter : this.firewormPresenter;
      const start = () => presenter.playAttack(context, definition, { ...settings,
        origins: () => ({
          attacker: point(context.moveFrom),
          defender: point(pawn ? context.defenderSquare ?? context.moveTo : context.moveTo),
          destination: point(context.moveTo),
        }),
      }, onPhaseChange, () => {
        const callback = this.onCompleteCallback;
        this.onCompleteCallback = null;
        this.cleanUpAttackPresentation();
        callback?.();
      });
      const bishopDefender = context.defenderPieceType === 'b' && BISHOPS.some(id => id === context.defenderCharacterId)
        ? context.defenderCharacterId as BishopId : undefined;
      const defenderCharacter = CharacterRegistry.getInstance().getById(context.defenderCharacterId);
      const batch5Defender = BATCH5.some(id => id === context.defenderCharacterId)
        && defenderCharacter?.pieceType === context.defenderPieceType
        && defenderCharacter.faction === (context.defenderColor === 'w' ? 'light' : 'dark')
        ? context.defenderCharacterId as Batch5Id : undefined;
      if (pawn || batch4Active || batch5Active || bishopActive || bishopDefender || batch5Defender) {
        this.statusText.setText('Getting ready…');
        this.attackerText.setText(CharacterRegistry.getInstance().getById(context.attackerCharacterId)?.displayName.toUpperCase() ?? 'ATTACKER');
        this.defenderText.setText('');
        const defendingPawn = pawn ? pawnDefender(context) : undefined;
        const defendingRook = pawn ? pawnRookDefender(context) : undefined;
        const defenderLoadBudget = pawn ? PAWN_DEFENDER_LOAD_MS : undefined;
        let attackerReady = !(pawn || batch4Active || batch5Active || bishopActive);
        let pawnDefenderReady = !defendingPawn && !defendingRook;
        let bishopReady = !(bishopActive || bishopDefender);
        let batch5DefenderReady = !batch5Defender;
        let started = false;
        const startWhenReady = () => {
          if (!started && attackerReady && pawnDefenderReady && bishopReady && batch5DefenderReady) { started = true; start(); }
        };
        if (bishopActive || bishopDefender) {
          this.cancelBishopLoad = loadBishop(this, bishopActive ? context.attackerCharacterId as BishopId : null, available => {
            this.cancelBishopLoad = null;
            if (bishopActive && !available) { this.skip(); return; }
            bishopReady = true;
            if (bishopActive) attackerReady = true;
            startWhenReady();
          }, bishopDefender, defenderLoadBudget);
        }
        if (batch5Defender) {
          this.cancelBatch5DefenderLoad = loadBatch5(this, batch5Defender, () => {
            this.cancelBatch5DefenderLoad = null;
            batch5DefenderReady = true;
            startWhenReady();
          }, true, defenderLoadBudget);
        }
        const loaded = (available: boolean) => {
          this.cancelBatch4Load = null; this.cancelBatch5Load = null;
          if (!available) { this.skip(); return; }
          attackerReady = true;
          startWhenReady();
        };
        const pawnDefenderLoaded = () => {
          pawnDefenderReady = true;
          startWhenReady();
        };
        if (defendingPawn) {
          this.cancelPawnLoads.push(loadPawnAtlas(this, defendingPawn, pawnDefenderLoaded, defenderLoadBudget));
        } else if (defendingRook) {
          this.cancelPawnLoads.push(loadBatch4(this, defendingRook, pawnDefenderLoaded, {
            readyOnly: true, timeoutMs: defenderLoadBudget,
          }));
        }
        if (pawn) this.cancelPawnLoads.push(loadPawnAtlas(this, pawn, loaded));
        else if (batch5Active) this.cancelBatch5Load = loadBatch5(this, context.attackerCharacterId as Batch5Id, loaded);
        else if (batch4Active) this.cancelBatch4Load = loadBatch4(this, context.attackerCharacterId as Batch4Id, loaded);
        else startWhenReady();
      } else start();
      return;
    }

    if (definition.id === 'fire_stream_attack' || context.attackerCharacterId === 'fire_dragon') {
      this.attackerContainer.setVisible(false);
      this.defenderContainer.setVisible(false);
      this.impactEffectContainer.setVisible(false);
      this.fireDragonPresenter.playAttack(context, definition, settings, onPhaseChange, () => {
        this.cleanUpAttackPresentation();
        if (this.onCompleteCallback) {
          const cb = this.onCompleteCallback;
          this.onCompleteCallback = null;
          cb();
        }
      });
      return;
    }

    this.attackerContainer.setVisible(true);
    this.defenderContainer.setVisible(true);
    this.impactEffectContainer.setVisible(true);

    const charReg = CharacterRegistry.getInstance();
    const attacker = charReg.getById(context.attackerCharacterId);
    const defender = charReg.getById(context.defenderCharacterId);

    const attackerName = attacker ? attacker.displayName : 'Attacker';
    const defenderName = defender ? defender.displayName : 'Defender';

    const width = ATTACK_ART_WIDTH;
    const height = ATTACK_ART_HEIGHT;

    this.attackerText.setText(`Attacker: ${attackerName}\n[ TEMPORARY ATTACKER ART ]`);
    this.defenderText.setText(`Defender: ${defenderName}\n[ TEMPORARY DEFENDER ART ]`);

    // Create Temporary Attacker Graphic
    this.attackerContainer.setPosition(width * 0.25, height * 0.48);
    this.attackerContainer.setScale(1);
    this.attackerContainer.setAlpha(1);
    this.attackerContainer.setAngle(0);
    this.attackerContainer.removeAll(true);

    const attBg = this.add.graphics();
    attBg.fillStyle(attacker?.faction === 'light' ? 0xd4af37 : 0x4a5568, 0.95);
    attBg.fillRoundedRect(-55, -55, 110, 110, 16);
    attBg.lineStyle(3, 0xffffff, 0.8);
    attBg.strokeRoundedRect(-55, -55, 110, 110, 16);
    const attText = this.add.text(0, 0, `[ ${attacker?.pieceType?.toUpperCase() || 'P'} ]`, {
      fontSize: '28px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#ffffff',
      align: 'center',
    }).setOrigin(0.5);
    this.attackerContainer.add([attBg, attText]);

    // Create Temporary Defender Graphic
    this.defenderContainer.setPosition(width * 0.75, height * 0.48);
    this.defenderContainer.setScale(1);
    this.defenderContainer.setAlpha(1);
    this.defenderContainer.setAngle(0);
    this.defenderContainer.removeAll(true);

    const defBg = this.add.graphics();
    defBg.fillStyle(0xef4444, 0.95);
    defBg.fillRoundedRect(-55, -55, 110, 110, 16);
    defBg.lineStyle(3, 0xffffff, 0.8);
    defBg.strokeRoundedRect(-55, -55, 110, 110, 16);
    const defText = this.add.text(0, 0, `[ ${defender?.pieceType?.toUpperCase() || 'P'} ]`, {
      fontSize: '28px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#ffffff',
      align: 'center',
    }).setOrigin(0.5);
    this.defenderContainer.add([defBg, defText]);

    // Play initial audio
    if (definition.soundCueIds && definition.soundCueIds[0]) {
      AudioController.getInstance().playSound(definition.soundCueIds[0]);
    }

    const prepMs = Math.max(100, Math.floor(definition.anticipationDuration * settings.durationScale));
    const strikeMs = Math.max(100, Math.floor(definition.strikeDuration * settings.durationScale));
    const impactMs = Math.max(150, Math.floor(definition.impactTime * settings.durationScale * 0.5));
    const recoveryMs = Math.max(150, Math.floor(definition.recoveryDuration * (settings.reducedMotion ? 0.5 : settings.durationScale)));

    // Phase 1: Preparing
    onPhaseChange('preparing');
    this.statusText.setText(`⚡ PREPARING: ${definition.displayName.toUpperCase()} (ANTICIPATION)`);
    if (!settings.reducedMotion) {
      this.tweens.add({
        targets: this.attackerContainer,
        x: width * 0.22,
        scaleX: 1.15,
        scaleY: 1.15,
        duration: prepMs,
        ease: 'Quad.easeOut',
      });
      this.tweens.add({
        targets: this.defenderContainer,
        scaleX: 0.95,
        scaleY: 0.95,
        duration: prepMs,
        yoyo: true,
      });
    }

    // Schedule Phase 2: Attacking
    this.time.delayedCall(prepMs, () => {
      onPhaseChange('attacking');
      this.statusText.setText(`🔥 LAUNCHING STRIKE (MOVEMENT)!`);
      if (definition.soundCueIds && definition.soundCueIds[1]) {
        AudioController.getInstance().playSound(definition.soundCueIds[1]);
      }
      if (!settings.reducedMotion) {
        this.tweens.add({
          targets: this.attackerContainer,
          x: width * 0.62,
          duration: strikeMs,
          ease: 'Power2.easeIn',
        });
      }
    });

    // Schedule Phase 3: Impact
    this.time.delayedCall(prepMs + strikeMs, () => {
      onPhaseChange('impact');
      this.statusText.setText(`💥 DIRECT IMPACT!`);
      if (definition.soundCueIds && definition.soundCueIds[2]) {
        AudioController.getInstance().playSound(definition.soundCueIds[2]);
      }
      if (definition.screenShake && !settings.reducedMotion) {
        this.cameras.main.shake(250, 0.02);
      }
      this.spawnImpactEffect(width * 0.68, height * 0.48);

      if (!settings.reducedMotion) {
        this.tweens.add({
          targets: this.defenderContainer,
          x: width * 0.88,
          angle: 180,
          scaleX: 0.2,
          scaleY: 0.2,
          alpha: 0,
          duration: impactMs,
          ease: 'Power2.easeOut',
        });
      } else {
        this.tweens.add({
          targets: this.defenderContainer,
          alpha: 0,
          duration: impactMs,
        });
      }
    });

    // Schedule Phase 4: Recovering
    this.time.delayedCall(prepMs + strikeMs + impactMs, () => {
      onPhaseChange('recovering');
      this.statusText.setText(`✨ RECOVERING...`);
      if (!settings.reducedMotion) {
        this.tweens.add({
          targets: this.attackerContainer,
          x: width * 0.35,
          scaleX: 1,
          scaleY: 1,
          duration: recoveryMs,
          ease: 'Back.easeOut',
        });
      }
    });

    // Schedule Phase 5: Completing
    this.time.delayedCall(prepMs + strikeMs + impactMs + recoveryMs, () => {
      this.cleanUpAttackPresentation();
      if (this.onCompleteCallback) {
        const cb = this.onCompleteCallback;
        this.onCompleteCallback = null;
        cb();
      }
    });
  }

  public skip(): void {
    this.firewormPresenter?.cleanup();
    this.knightPresenter?.cleanup();
    this.bishopPresenter?.cleanup();
    this.batch4Presenter?.cleanup();
    this.batch5Presenter?.cleanup();
    if (this.fireDragonPresenter) {
      this.fireDragonPresenter.cleanup();
    }
    this.time.removeAllEvents();
    this.tweens.killAll();
    this.cleanUpAttackPresentation();
    if (this.onCompleteCallback) {
      const cb = this.onCompleteCallback;
      this.onCompleteCallback = null;
      cb();
    }
  }

  public cleanup(): void {
    this.onCompleteCallback = null;
    if (this.cleanedUp) return;
    if (this.fireDragonPresenter) {
      this.fireDragonPresenter.cleanup();
    }
    this.time.removeAllEvents();
    this.tweens.killAll();
    this.cleanUpAttackPresentation();
  }

  private cleanUpAttackPresentation(): void {
    this.cancelPawnLoads.splice(0).forEach(cancel => cancel());
    this.pawnPresenter?.cleanup();
    this.cancelBishopLoad?.();
    this.cancelBishopLoad = null;
    this.cancelBatch4Load?.();
    this.cancelBatch4Load = null;
    this.cancelBatch5Load?.();
    this.cancelBatch5Load = null;
    this.cancelBatch5DefenderLoad?.();
    this.cancelBatch5DefenderLoad = null;
    this.firewormPresenter?.cleanup();
    this.knightPresenter?.cleanup();
    this.bishopPresenter?.cleanup();
    this.batch4Presenter?.cleanup();
    this.batch5Presenter?.cleanup();
    if (this.fireDragonPresenter) {
      this.fireDragonPresenter.cleanup();
    }
    this.stageContainer.setVisible(false);
    this.overlayGraphics.clear();
    if (this.attackerContainer) this.attackerContainer.removeAll(true);
    if (this.defenderContainer) this.defenderContainer.removeAll(true);
    if (this.impactEffectContainer) this.impactEffectContainer.removeAll(true);
    this.cameras.main?.resetFX();
    this.cameras.main?.setZoom(1);
    this.cameras.main?.setAngle(0);
  }

  private spawnImpactEffect(x: number, y: number): void {
    this.impactEffectContainer.setPosition(x, y);
    this.impactEffectContainer.removeAll(true);
    this.impactEffectContainer.setAlpha(1);
    this.impactEffectContainer.setScale(1);

    const burst = this.add.graphics();
    burst.fillStyle(0xffaa00, 0.9);
    burst.fillCircle(0, 0, 40);
    burst.lineStyle(4, 0xffffff, 1);
    burst.strokeCircle(0, 0, 60);

    const label = this.add.text(0, 0, '💥 IMPACT !', {
      fontSize: '14px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.impactEffectContainer.add([burst, label]);

    this.tweens.add({
      targets: this.impactEffectContainer,
      scaleX: 2.5,
      scaleY: 2.5,
      alpha: 0,
      duration: 350,
      ease: 'Quad.easeOut',
    });
  }

  private drawOverlay(): void {
    this.overlayGraphics.clear();
    this.overlayGraphics.fillStyle(0x080808, this.firewormBoard ? 0.28 : 0.9);
    this.overlayGraphics.fillRect(0, 0, this.scale.width, this.scale.height);
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.cameras.main.setViewport(0, 0, gameSize.width, gameSize.height);
    this.stageContainer.setPosition(0, 0);
    this.layoutStage(gameSize.width, gameSize.height);
    if (this.stageContainer.visible) {
      this.drawOverlay();
    }
  }

  private layoutStage(width: number, height: number): void {
    const artwork = fitAttackArtwork(width, height);
    this.artworkContainer.setPosition(artwork.x, artwork.y);
    this.artworkContainer.setScale(artwork.scale);
    const compact = width < 600;
    const statusFontSize = compact ? 16 : 24;
    // Rotation can briefly report a near-zero width. Keep room for the labels'
    // emoji glyphs, and update font/wrap together so neither renders with stale
    // dimensions from the previous layout.
    this.statusText.setStyle({
      fontSize: statusFontSize,
      wordWrap: { width: Math.max(width * 0.9, statusFontSize * 2), useAdvancedWrap: true },
    });
    this.statusText.setPosition(width / 2, this.firewormActive ? Math.max(statusFontSize, artwork.y + 28 * artwork.scale) : height * 0.22);
    this.statusText.setStroke('#080808', this.firewormActive ? 4 : 0);
    for (const [text, side] of [[this.attackerText, 0.25], [this.defenderText, 0.75]] as const) {
      const x = this.pawnAttacksLeft ? 1 - side : side;
      const fontSize = this.illustratedActive ? Math.max(10, Math.min(compact ? 12 : 18, 16 * artwork.scale)) : compact ? 12 : 18;
      text.setStyle({
        fontSize,
        wordWrap: { width: Math.max(this.illustratedActive ? 330 * artwork.scale : width * 0.44, fontSize * 2), useAdvancedWrap: true },
      });
      const artX = this.illustratedActive && width > height ? (x === 0.25 ? 85 : 715) : (x === 0.25 ? 170 : 620);
      text.setPosition(this.firewormActive ? artwork.x + artX * artwork.scale : width * x,
        this.firewormActive ? Math.min(height * 0.78, artwork.y + 548 * artwork.scale) : height * 0.72);
    }
    this.skipContainer.setPosition(width / 2, height * 0.9);
  }

  private handleSceneCleanup(): void {
    if (this.cleanedUp) return;
    AttackDirector.getInstance().unregisterPresenter(this);
    this.cleanup();
    this.cleanedUp = true;
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.handleSceneCleanup, this);
    this.events.off(Phaser.Scenes.Events.DESTROY, this.handleSceneCleanup, this);
    this.scale.off('resize', this.handleResize, this);
    this.input.keyboard?.off('keydown-ESC', this.handleSkipKey, this);
    this.input.keyboard?.off('keydown-SPACE', this.handleSkipKey, this);
  }

  destroy(): void {
    this.handleSceneCleanup();
  }
}

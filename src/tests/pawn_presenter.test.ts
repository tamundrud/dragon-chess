import { expect, it, vi } from 'vitest';
import { AttackRegistry } from '../game/animation/AttackRegistry';
import type { AttackPlaybackSettings } from '../game/animation/attackTypes';
import { AttackScene } from '../game/scenes/AttackScene';

it('passes the actual en passant squares into the illustrated scene after a resize', () => {
  const scene = new AttackScene();
  const scale = { width: 800, height: 600 };
  const center = vi.fn((square: string) => ({
    x: square === 'e5' ? 480 : 400,
    y: square === 'd6' ? 200 : 280,
  }));
  let origins: AttackPlaybackSettings['origins'];
  const element = { setVisible: vi.fn(), setText: vi.fn(), removeAll: vi.fn() };
  Object.assign(scene, {
    scale,
    scene: { get: () => ({ getSquareCenter: center }) },
    textures: { exists: () => true },
    cameras: { main: null },
    overlayGraphics: { clear: vi.fn() },
    stageContainer: element,
    attackerContainer: element,
    defenderContainer: element,
    impactEffectContainer: element,
    statusText: element,
    attackerText: element,
    defenderText: element,
    layoutStage: vi.fn(),
    drawOverlay: vi.fn(),
    pawnPresenter: {
      cleanup: vi.fn(),
      playAttack: vi.fn((_context, _definition, settings: AttackPlaybackSettings) => { origins = settings.origins; }),
    },
  });
  const definition = AttackRegistry.getInstance().getById('hooligan_shield_skid')!;
  scene.playAttack({
    moveFrom: 'e5', moveTo: 'd6', defenderSquare: 'd5',
    attackerCharacterId: 'viking_warrior', defenderCharacterId: 'rival_generic',
    defenderPieceType: 'p', defenderColor: 'b', attackDefinitionId: definition.id,
  }, definition, { durationScale: 1, reducedMotion: false }, vi.fn(), vi.fn());

  expect(origins?.()).toEqual({
    attacker: { x: 480, y: 280 }, defender: { x: 400, y: 280 }, destination: { x: 400, y: 200 },
  });
  expect(center.mock.calls.map(([square]) => square)).toEqual(['e5', 'd5', 'd6']);

  scale.width = 400;
  scale.height = 800;
  center.mockImplementation(square => ({
    x: square === 'e5' ? 220 : 181,
    y: square === 'd6' ? 360 : 399,
  }));
  expect(origins?.()).toEqual({
    attacker: { x: 440, y: 298 }, defender: { x: 362, y: 298 }, destination: { x: 362, y: 220 },
  });
});

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkMedia, inventory, validate, type Entry } from '../../scripts/package/inventory';
import { installationEntries, shellEntries } from '../../scripts/package/plugin';
import { battleUrls, audioUrls, boardUrls } from '../../scripts/package/gameplay';

describe('production package', () => {
  it('covers all roster combinations, board frames and audio including loops', () => {
    expect(new Set(battleUrls()).size).toBe(52);
    expect(boardUrls()).toHaveLength(2);
    expect(audioUrls()).toHaveLength(36);
  });

  it('is order independent and binds equal-length content changes to the release', () => {
    const root = mkdtempSync(join(tmpdir(), 'o2-'));
    const files: Entry[] = [
      { url: '/index.html', category: 'shell' },
      { url: '/manifest.webmanifest', category: 'manifest' },
    ];
    try {
      const path = join(root, 'index.html');
      writeFileSync(path, 'one');
      expect(() => inventory(root, files)).toThrow(/Missing/);
      writeFileSync(join(root, 'manifest.webmanifest'), '{}');
      const first = inventory(root, files);
      expect(first.totalBytes).toBe(5);
      expect(inventory(root, [...files].reverse())).toEqual(first);
      writeFileSync(path, 'two');
      const second = inventory(root, files);
      expect(second.resources[0].sha256).not.toBe(first.resources[0].sha256);
      expect(second.releaseId).not.toBe(first.releaseId);
      writeFileSync(path, '');
      expect(() => inventory(root, files)).toThrow(/Empty/);
      writeFileSync(join(root, 'proof.js'), 'x');
      expect(() => inventory(root, files)).toThrow(/unexpected/);
    } finally {
      rmSync(root, { recursive: true });
    }
  });

  it.each(['a.webp', 'a.png', 'a.mp3'])('rejects broken media %s', url => {
    expect(() => checkMedia(url, Buffer.from('garbage'))).toThrow();
  });

  it.each(['https://example.org/art.webp', '//evil', '/art/fireworm/ready.png',
    '/art/knights/../rig.png', '/art/batch4/a.webp?v=1', '/art/batch6/%2e.webp',
    '/assets/audio/PROVENANCE.md'])('rejects %s', url => {
    expect(() => validate([{ url, category: 'battle' }])).toThrow(/Invalid/);
  });

  it('rejects duplicate declarations and tampered installation metadata', () => {
    const manifest = readFileSync('public/manifest.webmanifest', 'utf8');
    const entries = installationEntries(manifest);
    expect(() => validate([...entries, entries[0]])).toThrow(/Duplicate/);
    expect(() => installationEntries(manifest.replace('/icons/', '//other/'))).toThrow();
    expect(() => installationEntries(manifest.replace('maskable', '192'))).toThrow();
  });

  it('rejects external shell and CSS references', () => {
    const html = readFileSync('index.html', 'utf8').replace('/src/main.tsx', '/assets/index-123.js')
      .replace('</head>', '<link rel="stylesheet" href="/assets/index-123.css"></head>');
    expect(() => shellEntries(html + '<style>body{background:url(//other)}</style>', () => '')).toThrow();
    expect(() => shellEntries(html, () => 'body{background:image-set("//other" 1x)}')).toThrow();
    expect(() => shellEntries(html.replace('/assets/', 'https://other/'), () => '')).toThrow();
    expect(() => validate(shellEntries(html, () => 'body{background:url(//external/a)}'))).toThrow();
  });
});

import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';
import type { Plugin } from 'vite';
import { audioUrls, battleUrls, boardUrls } from './gameplay';
import { inventory, validate, type Entry } from './inventory';

export function shellEntries(html: string, read: (url: string) => string) {
  const doc = new JSDOM(html).window.document;
  const link = (rel: string) => doc.querySelector(`link[rel="${rel}"]`)?.getAttribute('href');
  const css = link('stylesheet');
  const js = doc.querySelector('script[type="module"]')?.getAttribute('src');
  assert(css?.endsWith('.css') && js?.endsWith('.js'));
  const manifest = '/manifest.webmanifest';
  assert.equal(link('manifest'), manifest);
  assert.equal(link('apple-touch-icon'), '/icons/apple.png');
  assert.equal(link('icon'), '/icons/192.png');
  assert(!doc.querySelector('base,[srcset],style,[style],object,iframe,[poster],script:not([src]),meta[http-equiv]'));
  const references = [...doc.querySelectorAll('[src],[href]')].map(node =>
    node.getAttribute('src') ?? node.getAttribute('href'));
  assert.deepEqual(references.sort(), [css, js, manifest, link('icon'), link('apple-touch-icon')].sort());
  const entries: Entry[] = ['/index.html', js, css].map(url => ({ url, category: 'shell' }));
  validate(entries);
  const styles = read(css);
  assert(!/@import\b|image-set\(/i.test(styles));
  for (const match of styles.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)) {
    entries.push({ url: match[1], category: 'environment' });
  }
  return entries;
}

export function installationEntries(text: string): Entry[] {
  const manifest = JSON.parse(text);
  const icons = ['192', '512', 'maskable'].map(name => ({
    src: '/icons/' + name + '.png', sizes: name === '192' ? '192x192' : '512x512',
    type: 'image/png', purpose: name === 'maskable' ? 'maskable' : 'any',
  }));
  assert.deepEqual(manifest, {
    name: 'Dragon Chess', short_name: 'Dragon Chess', id: '/', start_url: '/', scope: '/',
    display: 'standalone', theme_color: '#15303b', background_color: '#15303b', icons,
  });
  return [
    { url: '/manifest.webmanifest', category: 'manifest' },
    { url: '/icons/apple.png', category: 'icon' },
    ...icons.map(({ src }) => ({ url: src, category: 'icon' as const })),
  ];
}

export function productionPackage(): Plugin {
  return {
    name: 'dragon-chess-package',
    apply: 'build',
    enforce: 'post',
    writeBundle({ dir }) {
      assert(dir);
      const read = (url: string) => readFileSync(join(dir, url), 'utf8');
      const entries = shellEntries(read('/index.html'), read);
      entries.push(...installationEntries(readFileSync('public/manifest.webmanifest', 'utf8')));
      for (const url of boardUrls()) entries.push({ url, category: 'board' });
      for (const url of battleUrls()) entries.push({ url, category: 'battle' });
      for (const url of audioUrls()) entries.push({ url, category: 'audio' });
      validate(entries);
      for (const { url, category } of entries) {
        if (category === 'shell') continue;
        const dest = join(dir, url);
        mkdirSync(dirname(dest), { recursive: true });
        copyFileSync('public' + url, dest);
      }
      const result = inventory(dir, entries);
      const types = readFileSync('src/offline/media.json', 'utf8');
      const worker = readFileSync('scripts/package/worker.js', 'utf8');
      writeFileSync(join(dir, 'sw.js'), `const release = ${JSON.stringify(result)};\nconst types = ${types};\n${worker}`);
      writeFileSync(join(dir, 'inventory.json'), JSON.stringify(result, null, 2) + '\n');
    },
  };
}

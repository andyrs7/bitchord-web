import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
const root = new URL('../',import.meta.url);
test('offline shell has every referenced local asset, including imported JS', () => {
  const context = vm.createContext({self:{addEventListener(){} }});
  vm.runInContext(fs.readFileSync(new URL('sw.js',root),'utf8') + '\nglobalThis.shell = SHELL;',context);
  for(const file of context.shell) assert.ok(fs.existsSync(new URL(file === './' ? './index.html' : file,root)), file);
  for(const name of ['index.html','app.js']) {
    const source = fs.readFileSync(new URL(name,root),'utf8');
    const references = [...source.matchAll(/(?:src=|href=|from )['"](\.\/[^'"`]+)['"]/g)];
    for(const match of references) assert.ok(fs.existsSync(new URL(match[1],root)),match[1]);
  }
});
test('manifest works within a GitHub Pages project subdirectory', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('manifest.webmanifest',root)));
  const base = 'https://example.github.io/bitchord-web/';
  for(const key of ['id','start_url','scope']) assert.equal(new URL(manifest[key],base).pathname,'/bitchord-web/');
  for(const icon of manifest.icons) {
    const png = fs.readFileSync(new URL(icon.src,root));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`,icon.sizes);
  }
});
test('HTML has unique IDs and accessible import / title controls', () => {
  const html = fs.readFileSync(new URL('index.html',root),'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const id of ['url','title']) assert.match(html,new RegExp(`for="${id}"`));
  assert.match(html,/<button[^>]*id="import"/);
  assert.match(html,/viewport-fit=cover/);
});

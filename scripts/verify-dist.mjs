import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';

const dist = resolve('apps/starter/dist');
const html = await readFile(resolve(dist, 'index.html'), 'utf8');
const config = JSON.parse(
  await readFile(resolve(dist, 'client.config.json'), 'utf8')
);
assert.ok(
  !config.auth || config.auth.mode === 'demo',
  'Pages et le conteneur embarquent une configuration de démonstration explicite.'
);
assert.match(
  html,
  /http-equiv="Content-Security-Policy"/i,
  'Le document doit conserver sa politique de sécurité.'
);
const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(
  (match) => match[1]
);
assert.ok(assets.some((asset) => asset.endsWith('.js')));
assert.ok(assets.some((asset) => asset.endsWith('.css')));
for (const asset of assets) {
  assert.match(
    asset,
    /^\.\/assets\/[\w.-]+\.(?:js|css)$/,
    'Les ressources doivent fonctionner sous un sous-chemin.'
  );
  const file = resolve(dist, asset);
  assert.ok(
    relative(dist, file).startsWith('assets' + sep) &&
      (await stat(file)).isFile()
  );
}
const names = await readdir(dist, { recursive: true });
assert.ok(
  names.every((name) => !/(^|[\\/])\.env(?:$|\.)|\.map$/i.test(name)),
  'L’artefact public est dépourvu de fichiers d’environnement et de sourcemaps.'
);
console.log(
  'Artefact BankUI vérifié : démonstration, ressources relatives et absence de sourcemaps.'
);

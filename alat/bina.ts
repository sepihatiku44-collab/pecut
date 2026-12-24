// Bina laman siap ke dalam dist/: node alat/bina.ts   (tambah --pantau untuk pelayan pembangunan di http://localhost:8000)
import { createHash } from 'node:crypto';
import { cpSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as esbuild from 'esbuild';
import { PAPAN } from '../src/teras/config.ts';

const pantau = process.argv.includes('--pantau');
const akar = join(import.meta.dirname, '..'),
  dist = join(akar, 'dist');

rmSync(dist, { recursive: true, force: true });
cpSync(join(akar, 'laman'), dist, { recursive: true });

const pilihan: esbuild.BuildOptions = {
  entryPoints: [join(akar, 'src/main.ts')],
  outdir: dist,
  entryNames: pantau ? 'app' : 'app-[hash]',
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: !pantau,
  sourcemap: pantau,
  legalComments: 'inline',
  metafile: true,
};

if (pantau) {
  isi('index.html', { __PAPAN__: `${PAPAN.url} ws: http:` });
  rmSync(join(dist, 'sw.js')); // tanpa simpanan luar talian semasa membangun
  const ctx = await esbuild.context(pilihan);
  await ctx.watch();
  await ctx.serve({ servedir: dist, port: 8000 });
  console.log('Buka http://localhost:8000. Muat semula selepas menyimpan fail dalam src/.');
} else {
  const { metafile } = await esbuild.build(pilihan);
  const app = relative(dist, join(process.cwd(), Object.keys(metafile!.outputs)[0]));
  isi('index.html', { 'src="app.js"': `src="${app}"`, __PAPAN__: PAPAN.url });

  // sw.js menyenaraikan setiap fail, dan versinya ialah cap jari kandungan: berubah hanya jika laman berubah
  const fail = readdirSync(dist, { recursive: true, encoding: 'utf8' })
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => statSync(join(dist, f)).isFile() && f !== 'sw.js' && !f.startsWith('lesen/'))
    .sort();
  const cap = createHash('sha256');
  for (const f of fail) cap.update(f).update(readFileSync(join(dist, f)));
  isi('sw.js', { __VERSI__: cap.digest('hex').slice(0, 12), __FAIL__: JSON.stringify(['./', ...fail]) });

  const saiz = [...fail, 'sw.js'].reduce((n, f) => n + statSync(join(dist, f)).size, 0);
  console.log(`dist/ siap: ${app}, ${fail.length + 1} fail, ${Math.round(saiz / 1024)} KB`);
}

/** Ganti teks dalam fail dist/. Ralat jika teks tiada, supaya binaan tidak rosak secara senyap. */
function isi(nama: string, ganti: Record<string, string>) {
  let s = readFileSync(join(dist, nama), 'utf8');
  for (const [a, b] of Object.entries(ganti)) {
    if (!s.includes(a)) throw new Error(`"${a}" tiada dalam ${nama}`);
    s = s.replace(a, () => b);
  }
  writeFileSync(join(dist, nama), s);
}

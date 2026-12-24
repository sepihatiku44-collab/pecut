// Kongsi skor: lukis kad bergambar kereta, kemudian buka menu kongsi telefon atau muat turun.
import { baiki } from '../kereta/rosak.ts';
import { CARS } from '../kereta/senarai.ts';
import { potret } from '../paparan/potret.ts';
import { D, G, modDrift, papar } from '../teras/keadaan.ts';
import { $, num } from '../teras/util.ts';

const TAJUK = { biasa: 'Endless', harian: 'Daily challenge', masa: 'Time attack', drift: 'Drift', touge: 'Touge' };
export function kad(): HTMLCanvasElement {
  const c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    tulis = (t: string, y: number, px: number, warna: string, besar = true) => {
      x.font = besar ? `italic 800 ${px}px "Saira Extra Condensed", system-ui` : `600 ${px}px "Saira Condensed", system-ui`;
      x.fillStyle = warna;
      x.fillText(t, 540, y);
    };
  c.width = 1080;
  c.height = 1350;
  const g = x.createLinearGradient(0, 0, 0, 1350);
  g.addColorStop(0, '#3b2358');
  g.addColorStop(0.55, '#a5486b');
  g.addColorStop(0.56, '#24103a');
  g.addColorStop(1, '#24103a');
  x.fillStyle = g;
  x.fillRect(0, 0, 1080, 1350);
  baiki();
  x.drawImage(potret(1080, 700), 0, 170);
  x.textAlign = 'center';
  tulis('Speed', 170, 150, '#fff');
  tulis(CARS[papar.viewing].name, 905, 72, '#fff');
  tulis(num(G.score), 1080, 210, '#ffd23a');
  tulis(
    `${TAJUK[G.jenis]}  ·  ${num(G.dist)} m  ·  ${modDrift() ? `${D.kiraan} corners` : `${G.nearN} near misses`}`,
    1150,
    40,
    '#fff',
    false,
  );
  tulis('Can you beat it?', 1250, 64, '#38d6e8');
  tulis(location.host + location.pathname, 1310, 34, '#fffc', false);
  return c;
}
$('kongsi').onclick = async () => {
  const b = $<HTMLButtonElement>('kongsi');
  b.disabled = true;
  try {
    const isi = await new Promise<Blob | null>((siap) => kad().toBlob(siap, 'image/png'));
    if (!isi) return;
    const fail = new File([isi], 'speed-score.png', { type: 'image/png' }),
      data = {
        files: [fail],
        text: `I scored ${num(G.score)} in Speed. Can you beat it? ${location.origin}${location.pathname}`,
      };
    if (navigator.canShare?.(data)) await navigator.share(data);
    else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(isi);
      a.download = fail.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    }
  } catch {
    /* pemain menutup menu kongsi */
  } finally {
    b.disabled = false;
  }
};

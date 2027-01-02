// The start screen's picture at a chosen moment: ?w=960, and draw({ t: 3, woke: 2 }) on the console. It draws nothing by itself.
import { Cover } from '../../game/ui/cover/Cover';
const c = document.querySelector('canvas')!,
  w = +(new URLSearchParams(location.search).get('w') ?? 960);
c.width = w;
c.height = (w * 9) / 16;
const cover = new Cover(c);
await cover.ready();
Object.assign(window, {
  draw: (m = {}) => {
    cover.draw({ t: 3, woke: 3, exact: true, ...m });
    return c.toDataURL('image/png');
  },
});
cover.draw({ t: 3, woke: 3 });
document.body.dataset.ok = '1';

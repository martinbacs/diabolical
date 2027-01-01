import { afterEach, expect, it, vi } from 'vitest';
import { load, newer } from '../engine/core/load';
afterEach(() => vi.unstubAllGlobals());
it('a file that fails once is asked for again, a missing one is not', async () => {
  let n = 0;
  vi.stubGlobal('fetch', async () => {
    if (++n < 3) throw new Error('lost');
    return new Response('x');
  });
  expect(await (await load('a', 0)).text()).toBe('x');
  expect(n).toBe(3);
  n = 0;
  vi.stubGlobal('fetch', async () => {
    n++;
    return new Response('', { status: 404 });
  });
  await expect(load('a', 0)).rejects.toThrow('did not load');
  expect(n).toBe(1);
});
it('knows a newer page by its script', () => {
  const page = (s: string) => `<script type="module" crossorigin src="./assets/index-${s}.js"></script>`;
  expect(newer('./assets/index-a.js', page('a'))).toBe(false);
  expect(newer('./assets/index-a.js', page('b'))).toBe(true);
  expect(newer('./assets/index-a.js', 'a sign-in page')).toBe(false);
  expect(newer(null, page('b'))).toBe(false);
});

/** Fetches a file of the game, trying three times, because one lost connection among a hundred files should not stop it. A file that is gone for good fails at once. */
export async function load(url: string, wait = 400): Promise<Response> {
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise(r => setTimeout(r, wait * i));
    const r = await fetch(url).catch(() => null);
    if (r?.ok) return r;
    if (r?.status === 404) break;
  }
  throw new Error('A sculpture file did not load. Check the connection and start again.');
}
/** The script that a built page runs has its content in its name, so another name in the page on the server means a newer version. */
export function newer(mine: string | null | undefined, page: string): boolean {
  return !!mine && /<script[^>]+type="module"/.test(page) && !page.includes(mine);
}
/** Is there a newer version on the server than the one in this tab? False when that can't be told. */
export async function outdated(): Promise<boolean> {
  const mine = document.querySelector('script[type=module][src]')?.getAttribute('src');
  if (!mine) return false;
  const r = await fetch(location.href.split('#')[0], { cache: 'no-store' }).catch(() => null);
  return !!r?.ok && newer(mine, await r.text());
}

// A full-screen switch: a button and the F key. The browser keeps Esc as the way out.
export function fullscreen(view: HTMLElement, button: HTMLButtonElement) {
  if (!document.fullscreenEnabled) {
    button.hidden = true;
    return;
  }
  const flip = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await view.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      button.textContent = 'Full screen is blocked here';
      button.disabled = true;
    }
  };
  button.onclick = () => {
    button.blur();
    flip();
  };
  addEventListener('keydown', e => {
    if (
      e.code !== 'KeyF' ||
      e.repeat ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      button.disabled ||
      (e.target as HTMLElement).closest?.('input:not([type=range]):not([type=checkbox]),select,textarea,dialog')
    )
      return;
    e.preventDefault();
    flip();
  });
}

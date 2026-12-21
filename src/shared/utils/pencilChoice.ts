/**
 * Marks a pencil choice as freshly picked so its circle draws in (see
 * `.pencil-choice[data-picked]` in pencil.css). Choices that are already
 * selected when a dialog or panel opens never get the mark, so they show
 * their circle at once instead of all drawing together.
 *
 * Runs in the capture phase, before React handles the click and selects the
 * choice, so the mark is in place when the circle first appears.
 */
export function installPencilChoiceDraw() {
  if (typeof document === 'undefined') return;

  document.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const choice = target.closest('.pencil-choice');
      if (!choice) return;
      const selected =
        choice.getAttribute('aria-checked') === 'true' ||
        choice.getAttribute('aria-pressed') === 'true';
      if (!selected) choice.setAttribute('data-picked', '');
    },
    true,
  );

  document.addEventListener('animationend', (event) => {
    if (event.animationName !== 'pencil-sweep') return;
    if (event.target instanceof Element) event.target.removeAttribute('data-picked');
  });
}

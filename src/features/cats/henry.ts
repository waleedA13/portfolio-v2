const AWAKE_SECONDS = 3;
const LINES = ['Zzz. Learning rate: zero.', 'Five more epochs.', 'I converged on this spot years ago.', 'Nami does the running. I do the resting.'];

export function createSleepingHenry(button: HTMLButtonElement) {
  const bubble = button.querySelector<HTMLElement>('.cat-says')!;
  let next = 0;
  let timer = 0;

  button.addEventListener('click', () => {
    button.toggleAttribute('data-awake', true);
    bubble.textContent = LINES[next++ % LINES.length];
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      button.removeAttribute('data-awake');
      bubble.textContent = '';
    }, AWAKE_SECONDS * 1000);
  });
}

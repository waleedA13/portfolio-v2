import { describeTrip, hoursText, share } from './trip-view.ts';

export function createTripPreview(root: HTMLElement) {
  const slider = root.querySelector<HTMLInputElement>('input')!;
  const bufferText = root.querySelector<HTMLElement>('[data-buffer]')!;
  const result = root.querySelector<HTMLElement>('[data-result]')!;
  const rows = [...root.querySelectorAll<HTMLElement>('[data-name]')];

  function show() {
    const buffer = Number(slider.value);
    const trip = describeTrip(buffer);
    bufferText.textContent = hoursText(buffer);
    slider.setAttribute('aria-valuetext', hoursText(buffer));
    result.textContent = trip.text;
    for (const row of rows) {
      row.toggleAttribute('data-picked', row.dataset.name === trip.flight || row.dataset.name === trip.hotel);
      if (row.dataset.lands) {
        const lands = Number(row.dataset.lands);
        row.style.setProperty('--length', `${share(lands + buffer) - share(lands)}%`);
      }
    }
  }

  slider.addEventListener('input', show);
  // Browsers can restore an old slider position after a reload.
  show();
}

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');

function brightness(hex: string) {
  const channels = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(a: string, b: string) {
  const [light, dark] = [brightness(a), brightness(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const tones = [...css.matchAll(/([^{}]+)\{([^{}]*--color-page:[^{}]*)\}/g)].map(([, selector, body]) => ({
  name: selector.trim().replace(/\s+/g, ' '),
  colors: Object.fromEntries([...body.matchAll(/--color-([\w-]+): (#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex])),
}));

test('each theme has three tones, and a quieter carpet for small screens', () => assert.equal(tones.length, 8));

for (const { name, colors } of tones) {
  test(`text is readable: ${name}`, () => {
    for (const ink of ['text', 'text-soft', 'text-faint', 'nami', 'henry']) {
      for (const paper of ['page', 'surface']) {
        const ratio = contrast(colors[ink], colors[paper]);
        assert.ok(ratio >= 4.5, `${ink} on ${paper} is ${ratio.toFixed(2)}`);
      }
    }
    assert.ok(contrast(colors.control, colors.page) >= 3, 'control outline');
  });
}

/** Lamps and lit cables are a pixel or two wide, so text can cross them. Everything larger has to pass. */
const SMALL = ['light', 'light-peak', 'lamp', 'warm', 'warning', 'steel-lit'];

test('headings are readable on every large area of the scene', () => {
  const scenes = [...css.matchAll(/\{([^{}]*--art-sky:[^{}]*)\}/g)].map(([, body]) => [...body.matchAll(/--art-([\w-]+): (#[0-9a-f]{6})/g)]);
  assert.equal(scenes.length, 2);
  const text = [tones[0].colors.text, tones[3].colors.text];
  scenes.forEach((colors, theme) => {
    for (const [, name, hex] of colors.filter(([, name]) => !SMALL.includes(name))) {
      const ratio = contrast(text[theme], hex);
      assert.ok(ratio >= 4.5, `text on ${name} is ${ratio.toFixed(2)}`);
    }
  });
});

test('the focus ring on the cat tree stands out from the sky', () => {
  const rings = [...css.matchAll(/--art-sky: (#[0-9a-f]{6});[^}]*--color-ring: (#[0-9a-f]{6})/g)];
  assert.equal(rings.length, 2);
  for (const [, sky, ring] of rings) assert.ok(contrast(ring, sky) >= 3, `${ring} on ${sky}`);
});

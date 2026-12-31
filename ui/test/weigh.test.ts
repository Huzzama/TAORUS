// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { weigh } from '../../shared/weigh';

it('counts what a page holds, also inside its own elements, and says nothing about it', () => {
  document.body.innerHTML = '<div id="a"></div><img src="https://example.org/secret-title.jpg"><img src="https://example.org/secret-title.jpg"><canvas width="1024" height="1024"></canvas>';
  const inside = document.querySelector('#a')!.attachShadow({ mode: 'open' });
  inside.innerHTML = '<img src="https://example.org/two.jpg">';
  for (const i of [...document.images, ...inside.querySelectorAll('img')]) { Object.defineProperty(i, 'naturalWidth', { value: 1024 }); Object.defineProperty(i, 'naturalHeight', { value: 512 }); Object.defineProperty(i, 'currentSrc', { value: i.src }); }
  const w = weigh();
  expect(w).toMatchObject({ pictures: 2, pictureMb: 4, canvases: 1, canvasMb: 4 });
  expect(Object.values(w).every((v) => typeof v === 'number')).toBe(true);
});

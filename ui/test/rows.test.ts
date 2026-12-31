// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { wholeRows } from '../src/lib/rows';

let stop: () => void;
const play = vi.fn(), heart = vi.fn();
beforeEach(() => {
  document.body.innerHTML = `<ul>
    <li id="a"><button class="hit"></button><span id="cover"><img id="img"></span><span id="gap"></span><button id="heart"><svg id="icon"></svg></button><a id="link">Artist</a></li>
    <li id="b"><span id="plain">No main button</span></li></ul>
    <div role="row" id="c"><span><button data-main id="main"></button></span><span id="title">Title</span></div>`;
  document.querySelectorAll('.hit, [data-main]').forEach((e) => e.addEventListener('click', play));
  document.querySelector('#heart')!.addEventListener('click', heart);
  stop = wholeRows();
});
afterEach(() => { stop(); play.mockClear(); heart.mockClear(); });
const click = (id: string, detail = 1) => document.querySelector(id)!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail }));

it('plays from anywhere on a row, once', () => {
  for (const at of ['#cover', '#img', '#gap', '#a', '#title', '#c', '.hit', '#main']) { play.mockClear(); click(at); expect(play, at).toHaveBeenCalledTimes(1); }
});
it('leaves what a row carries alone', () => {
  for (const at of ['#heart', '#icon', '#link', '#plain']) click(at);
  expect(play).not.toHaveBeenCalled();
  expect(heart).toHaveBeenCalledTimes(2);
});
it('takes a double click for one', () => {
  click('#gap'); click('#gap', 2); click('.hit', 2);
  expect(play).toHaveBeenCalledTimes(1);
});

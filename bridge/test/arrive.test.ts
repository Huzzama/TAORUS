// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { start, type Adapter } from '../src/runtime';

let said: string[] = [];
const page = (arrived?: () => boolean) => ({ arrived, status: () => ({ account: 'unknown', attention: null }), playback: () => ({}), queue: () => ({}), picture: () => null, handle: async () => ({ type: 'done' }) }) as unknown as Adapter;
beforeEach(() => {
  vi.useFakeTimers(); said = [];
  for (const k of ['__taorus', '__taorusSeen', '__taorusHere', '__taorusWeigh']) Object.defineProperty(window, k, { value: undefined, configurable: true, writable: true });
  Object.assign(window, { __TAURI_INTERNALS__: { invoke: async (_: string, a: { message: { type: string } }) => { said.push(a.message.type); } } });
});
afterEach(() => vi.useRealTimers());

it('speaks at once when nothing comes before the service', () => {
  start(page());
  expect(said[0]).toBe('hello');
});

it('says nothing until the service is there', () => {
  let there = false;
  start(page(() => there));
  vi.advanceTimersByTime(3000);
  expect(said).toEqual([]);
  there = true;
  vi.advanceTimersByTime(60);
  expect(said.slice(0, 2)).toEqual(['hello', 'status']);
});

it('speaks up when somebody has to help', () => {
  start(page(() => false));
  vi.advanceTimersByTime(8_100);
  expect(said.slice(0, 2)).toEqual(['hello', 'status']);
});

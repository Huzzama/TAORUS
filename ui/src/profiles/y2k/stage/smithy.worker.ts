// Makes the shapes beside the interface, so that nothing waits for them.
import { MAKE, type Name } from './objects';
self.onmessage = ({ data }: MessageEvent<Name>) => {
  const s = MAKE[data]();
  self.postMessage({ name: data, shape: s }, { transfer: [s.position.buffer, s.normal.buffer, s.more.buffer, s.index.buffer] });
};

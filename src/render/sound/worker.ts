import { makeSound, SOUND_NAMES } from './sounds';

/** Computes all sounds beside the game, so that no picture has to wait for them. */
const port = self as unknown as Pick<Worker, 'postMessage'>;
for (const name of SOUND_NAMES) {
  const data = makeSound(name);
  port.postMessage({ name, data }, [data.buffer]);
}

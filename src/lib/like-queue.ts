import { MAX_LIKES_PER_REQUEST } from "./likes";

const IDLE_MS = 1000;
const MAX_WAIT_MS = 3000;

type LikeQueueOptions = {
  send: (count: number) => Promise<number>;
  onSaved: (total: number, count: number) => void;
  onFailed: (count: number) => void;
};

export function createLikeQueue({ send, onSaved, onFailed }: LikeQueueOptions) {
  let queued = 0;
  let firstQueuedAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function sendCount(count: number) {
    try {
      onSaved(await send(count), count);
    } catch {
      onFailed(count);
    }
  }

  async function flush() {
    clearTimeout(timer);
    const sending: Promise<void>[] = [];
    while (queued > 0) {
      const count = Math.min(queued, MAX_LIKES_PER_REQUEST);
      queued -= count;
      sending.push(sendCount(count));
    }
    await Promise.all(sending);
  }

  function add() {
    if (queued === 0) firstQueuedAt = Date.now();
    queued += 1;
    clearTimeout(timer);
    const remaining = firstQueuedAt + MAX_WAIT_MS - Date.now();
    timer = setTimeout(flush, Math.max(0, Math.min(IDLE_MS, remaining)));
  }

  return { add, flush };
}

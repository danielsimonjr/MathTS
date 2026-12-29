interface Answer<T> {
  value: T;
  transfer?: ArrayBuffer[];
}

type Reply<T> = { id: number; value: T } | { id: number; error: string };

/** Install a typed handler inside a module worker. Only plain data crosses the channel. */
export function serve<Input, Output>(
  handle: (input: Input) => Answer<Output> | Promise<Answer<Output>>
) {
  self.onmessage = async ({ data }: MessageEvent<{ id: number; input: Input }>) => {
    const { id, input } = data;
    try {
      const { value, transfer } = await handle(input);
      self.postMessage({ id, value }, { transfer });
    } catch (error) {
      self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
    }
  };
}

interface Pending<T> {
  resolve(value: T): void;
  reject(reason: Error): void;
  timer: ReturnType<typeof setTimeout>;
}

/** Spawn lazily and discard a worker that has expired, crashed, or been cancelled. */
export class WorkerChannel<Input, Output> {
  private worker?: Worker;
  private serial = 0;
  private readonly pending = new Map<number, Pending<Output>>();

  constructor(
    private url: URL,
    private timeout = 30_000
  ) {}

  get busy() {
    return this.pending.size > 0;
  }

  get started() {
    return !!this.worker;
  }

  private start() {
    const worker = new Worker(this.url, { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Reply<Output>>) => {
      const job = this.pending.get(data.id);
      if (!job) return;
      this.pending.delete(data.id);
      clearTimeout(job.timer);
      if ('error' in data) job.reject(new Error(data.error));
      else job.resolve(data.value);
    };
    worker.onerror = worker.onmessageerror = () => {
      if (this.worker === worker) this.stop('The workbench worker stopped.');
    };
    return worker;
  }

  async request(input: Input): Promise<Output> {
    if (this.pending.size >= 32) throw new Error('Too many pending requests. Try again shortly.');
    const worker = (this.worker ??= this.start());
    const id = ++this.serial;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.stop('The workbench request timed out.'), this.timeout);
      this.pending.set(id, { resolve, reject, timer });
      try {
        worker.postMessage({ id, input });
      } catch (error) {
        this.pending.delete(id);
        clearTimeout(timer);
        reject(error);
      }
    });
  }

  stop(reason: string) {
    this.worker?.terminate();
    this.worker = undefined;
    for (const job of this.pending.values()) {
      clearTimeout(job.timer);
      job.reject(new Error(reason));
    }
    this.pending.clear();
  }
}

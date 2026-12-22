// KeysFusion (local archive only): trigger and watch the cloud → local sync.
// The sync runs in the separate umami-local-sync container (scripts/sync-incremental.sh). This app
// only shares its logs/ directory, mounted at KF_SYNC_DIR:
//   sync.request  written here to ask for a run; the sync container polls for it and deletes it
//   .sync.lock    present while the script runs (created by the script)
//   sync.log      the script's log; its last "sync done" line is the last successful run
// Without KF_SYNC_DIR (e.g. the Vercel deployment) the feature is off and the button hidden.
import { open, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const LOG_TAIL_BYTES = 32 * 1024;
const LINE_TIME = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z) (.*)$/;

export interface KfSyncStatus {
  enabled: boolean;
  /** When the pending request was written, if the sync container has not picked it up yet. */
  requestedAt?: string;
  running?: boolean;
  lastStartAt?: string;
  lastDoneAt?: string;
  lastDoneText?: string;
  /** Lines logged after the last start (merge counts, or the error if the run failed). */
  lastRunLines?: string[];
}

const dir = () => process.env.KF_SYNC_DIR;

export const kfSyncEnabled = () => !!dir();

async function mtime(file: string): Promise<string | undefined> {
  try {
    return (await stat(file)).mtime.toISOString();
  } catch {
    return undefined;
  }
}

async function readTail(file: string): Promise<string[]> {
  let handle: Awaited<ReturnType<typeof open>> | undefined;
  try {
    handle = await open(file, 'r');
    const { size } = await handle.stat();
    const length = Math.min(size, LOG_TAIL_BYTES);
    const buffer = Buffer.alloc(length);
    await handle.read(buffer, 0, length, size - length);
    const lines = buffer.toString('utf8').split('\n').filter(Boolean);
    return size > length ? lines.slice(1) : lines;
  } catch {
    return [];
  } finally {
    await handle?.close();
  }
}

export async function getKfSyncStatus(): Promise<KfSyncStatus> {
  const base = dir();
  if (!base) return { enabled: false };

  const [requestedAt, lockAt, lines] = await Promise.all([
    mtime(path.join(base, 'sync.request')),
    mtime(path.join(base, '.sync.lock')),
    readTail(path.join(base, 'sync.log')),
  ]);

  let lastStart = -1;
  let lastDone = -1;
  lines.forEach((line, index) => {
    const text = LINE_TIME.exec(line)?.[2] ?? '';
    if (text.startsWith('sync start')) lastStart = index;
    if (text.startsWith('sync done')) lastDone = index;
  });

  const at = (index: number) => (index >= 0 ? LINE_TIME.exec(lines[index])?.[1] : undefined);

  return {
    enabled: true,
    requestedAt,
    running: !!lockAt,
    lastStartAt: at(lastStart),
    lastDoneAt: at(lastDone),
    lastDoneText: lastDone >= 0 ? LINE_TIME.exec(lines[lastDone])?.[2] : undefined,
    lastRunLines: lastStart >= 0 ? lines.slice(lastStart + 1).slice(-6) : [],
  };
}

export async function requestKfSync(): Promise<void> {
  const base = dir();
  if (!base) throw new Error('KF_SYNC_DIR is not set');
  await writeFile(path.join(base, 'sync.request'), `${new Date().toISOString()}\n`, 'utf8');
}

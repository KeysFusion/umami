// KeysFusion (local archive only): status and trigger for the cloud → local sync. See src/lib/kf-sync.ts.
import { getKfSyncStatus, kfSyncEnabled, requestKfSync } from '@/lib/kf-sync';
import { parseRequest } from '@/lib/request';
import { badRequest, json, unauthorized } from '@/lib/response';

export async function GET(request: Request) {
  const { error } = await parseRequest(request);

  if (error) {
    return error();
  }

  return json(await getKfSyncStatus());
}

export async function POST(request: Request) {
  const { auth, error } = await parseRequest(request);

  if (error) {
    return error();
  }

  if (!auth?.user?.isAdmin) {
    return unauthorized();
  }

  if (!kfSyncEnabled()) {
    return badRequest({ message: 'Sync is not available on this server.' });
  }

  await requestKfSync();

  return json(await getKfSyncStatus());
}

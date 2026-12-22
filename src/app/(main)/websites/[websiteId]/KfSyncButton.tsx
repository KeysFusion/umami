'use client';
// KeysFusion (local archive only): "Sync" button that asks the umami-local-sync container to pull
// the latest cloud data now. Hidden when the server has no KF_SYNC_DIR (e.g. on Vercel).
import { Button, Icon, Text, Tooltip, TooltipTrigger, useToast } from '@umami/react-zen';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useApi, useLocale } from '@/components/hooks';
import { RefreshCw } from '@/components/icons';
import type { KfSyncStatus } from '@/lib/kf-sync';

const POLL_MS = 3000;
/** The sync container checks for a request every 5 seconds; give up waiting after this long. */
const TIMEOUT_MS = 10 * 60 * 1000;

export function KfSyncButton() {
  const { get, post, useQuery } = useApi();
  const { locale } = useLocale();
  const zh = !!locale?.startsWith('zh');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [pendingSince, setPendingSince] = useState<number | null>(null);
  const startedRef = useRef(false);

  const { data, refetch } = useQuery<KfSyncStatus>({
    queryKey: ['kf-sync'],
    queryFn: () => get('/kf-sync'),
    refetchInterval: pendingSince ? POLL_MS : false,
    refetchOnWindowFocus: true,
  });

  const busy = !!pendingSince || !!data?.running;

  useEffect(() => {
    if (!pendingSince || !data) return;
    if (data.running || data.requestedAt) {
      startedRef.current = true;
      return;
    }
    const doneAfterClick = data.lastDoneAt && Date.parse(data.lastDoneAt) >= pendingSince - 1000;
    const timedOut = Date.now() - pendingSince > TIMEOUT_MS;

    if (doneAfterClick) {
      setPendingSince(null);
      const merged = data.lastRunLines?.find(line => line.includes('merged into local'));
      toast(merged ? merged.replace(/^\S+ /, '') : zh ? '同步完成' : 'Sync finished');
      queryClient.invalidateQueries();
    } else if ((startedRef.current && !data.running) || timedOut) {
      // The run ended without a "sync done" line, or the request was never picked up.
      setPendingSince(null);
      const last = data.lastRunLines?.at(-1)?.replace(/^\S+ /, '');
      toast(
        timedOut && !startedRef.current
          ? zh
            ? '同步容器没有响应，请检查 umami-local-sync 是否在运行'
            : 'The sync container did not respond'
          : `${zh ? '同步失败' : 'Sync failed'}${last ? `: ${last}` : ''}`,
      );
    }
  }, [data, pendingSince]);

  if (!data?.enabled) {
    return null;
  }

  const handlePress = async () => {
    startedRef.current = false;
    setPendingSince(Date.now());
    try {
      await post('/kf-sync');
      await refetch();
    } catch (e: any) {
      setPendingSince(null);
      toast(`${zh ? '无法发起同步' : 'Could not start sync'}${e?.message ? `: ${e.message}` : ''}`);
    }
  };

  const lastDone = data.lastDoneAt ? new Date(data.lastDoneAt).toLocaleString(locale) : '—';

  return (
    <TooltipTrigger delay={0}>
      <Button onPress={handlePress} isDisabled={busy}>
        <Icon className={busy ? 'animate-spin' : undefined}>
          <RefreshCw />
        </Icon>
        <Text>{busy ? (zh ? '同步中…' : 'Syncing…') : zh ? '同步' : 'Sync'}</Text>
      </Button>
      <Tooltip>
        <Text>{`${zh ? '从云端同步最新数据。上次完成：' : 'Pull the latest cloud data. Last finished: '}${lastDone}`}</Text>
      </Tooltip>
    </TooltipTrigger>
  );
}

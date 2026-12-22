import { Column, Grid, Icon, Row, Text } from '@umami/react-zen';
import type { ReactNode } from 'react';
import { DateDistance } from '@/components/common/DateDistance';
import { Favicon } from '@/components/common/Favicon';
import { TypeIcon } from '@/components/common/TypeIcon';
import {
  useApi,
  useFormat,
  useLocale,
  useMessages,
  useRegionNames,
  useSessionDataQuery,
} from '@/components/hooks';
import {
  AppWindow,
  Building2,
  Calendar,
  Clock,
  Cpu,
  Earth,
  Fingerprint,
  Globe,
  KeyRound,
  Languages,
  Landmark,
  Laptop,
  MapPin,
  Share2,
  ShoppingBag,
} from '@/components/icons';
import type { KfSessionOrder } from '@/lib/kf-orders';
import { isKfKey } from '@/lib/kf';
import { Network } from '@/components/svg';
import { decodePunycodeDomain } from '@/lib/format';

// KeysFusion: visitor traits written by the storefront Worker as session data (kf_* keys).
const KF_LABELS = {
  zh: { orders: '订单', ip: 'IP', network: '运营商', timezone: '浏览器时区', platform: '平台', languages: '浏览器语言', ua: 'User-Agent', cores: '核' },
  en: { orders: 'Orders', ip: 'IP', network: 'Network', timezone: 'Browser time zone', platform: 'Platform', languages: 'Browser languages', ua: 'User-Agent', cores: 'cores' },
};

export function SessionInfo({ data, websiteId }: { data: any; websiteId?: string }) {
  const { locale } = useLocale();
  const { data: sessionData } = useSessionDataQuery(websiteId, websiteId ? data?.id : undefined);
  const { get, useQuery } = useApi();
  const { data: orders } = useQuery<KfSessionOrder[]>({
    queryKey: ['session:kf-orders', { websiteId, sessionId: data?.id }],
    queryFn: () => get(`/websites/${websiteId}/sessions/${data?.id}/kf-orders`),
    enabled: Boolean(websiteId && data?.id),
  });
  const kf: Record<string, any> = {};
  for (const row of sessionData ?? []) {
    // Only the Worker's visitor-trait keys; other kf_* keys (e.g. kf_order_id written by the data hub) are not traits.
    if (isKfKey(row?.dataKey)) kf[row.dataKey] = row.stringValue ?? row.numberValue;
  }
  const kfLabels = locale?.startsWith('zh') ? KF_LABELS.zh : KF_LABELS.en;
  const num = (value: unknown) => (value === undefined || value === null ? '' : String(Number(value)));
  const network = [kf.kf_as_org, kf.kf_asn ? `AS${num(kf.kf_asn)}` : ''].filter(Boolean).join(' · ');
  const platform = [kf.kf_platform, kf.kf_cores ? `${num(kf.kf_cores)} ${kfLabels.cores}` : '']
    .filter(Boolean)
    .join(' · ');
  const hasKf = Object.keys(kf).length > 0;
  const { t, labels } = useMessages();
  const { formatValue } = useFormat();
  const { getRegionName } = useRegionNames(locale);
  const distinctId =
    data?.distinctIds?.length > 1
      ? `${data.distinctIds.length} linked IDs`
      : data?.distinctId?.trim();
  const stitchedSessionCount = data?.stitchedSessionCount;

  return (
    <Grid columns="repeat(auto-fit, minmax(200px, 1fr)" gap>
      <Info label={t(labels.distinctId)} icon={<KeyRound />}>
        {distinctId ? <span style={{ overflowWrap: 'anywhere' }}>{distinctId}</span> : '—'}
      </Info>

      <Info label={t(labels.lastSeen)} icon={<Calendar />}>
        <DateDistance date={new Date(data.lastAt)} />
      </Info>

      <Info label={t(labels.firstSeen)} icon={<Calendar />}>
        <DateDistance date={new Date(data.firstAt)} />
      </Info>

      <Info
        label={t(labels.referrer)}
        icon={data?.referrerDomain ? <Favicon domain={data.referrerDomain} /> : <Share2 />}
      >
        {data?.referrerDomain && (
          <Text truncate title={data.referrerDomain}>
            <a href={`https://${data.referrerDomain}`} target="_blank" rel="noreferrer noopener">
              {decodePunycodeDomain(data.referrerDomain)}
            </a>
          </Text>
        )}
      </Info>

      <Info
        label={t(labels.country)}
        icon={data?.country ? <TypeIcon type="country" value={data.country} /> : <Earth />}
      >
        {data?.country && formatValue(data.country, 'country')}
      </Info>

      <Info label={t(labels.region)} icon={<MapPin />}>
        {getRegionName(data?.region)}
      </Info>

      <Info label={t(labels.city)} icon={<Landmark />}>
        {data?.city}
      </Info>

      <Info
        label={t(labels.browser)}
        icon={data?.browser ? <TypeIcon type="browser" value={data.browser} /> : <AppWindow />}
      >
        {data?.browser && formatValue(data.browser, 'browser')}
      </Info>

      <Info
        label={t(labels.os)}
        icon={
          data?.os ? (
            <TypeIcon type="os" value={data.os.toLowerCase().replaceAll(/\W/g, '-')} />
          ) : (
            <Cpu />
          )
        }
      >
        {data?.os && formatValue(data.os, 'os')}
      </Info>

      <Info
        label={t(labels.device)}
        icon={data?.device ? <TypeIcon type="device" value={data.device} /> : <Laptop />}
      >
        {data?.device && formatValue(data.device, 'device')}
      </Info>

      {!!orders?.length && (
        <Info label={kfLabels.orders} icon={<ShoppingBag />}>
          <Row gap="3" wrap="wrap">
            {orders.map(order =>
              order.url ? (
                <a
                  key={order.orderId}
                  href={order.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  title={new Date(order.firstSeenAt).toLocaleString(locale)}
                >
                  #{order.orderId} ↗
                </a>
              ) : (
                <span key={order.orderId}>#{order.orderId}</span>
              ),
            )}
          </Row>
        </Info>
      )}

      {hasKf && (
        <>
          <Info label={kfLabels.ip} icon={<Globe />}>
            {kf.kf_ip && <span style={{ overflowWrap: 'anywhere' }}>{kf.kf_ip}</span>}
          </Info>

          <Info label={kfLabels.network} icon={<Building2 />}>
            {network && <span style={{ overflowWrap: 'anywhere' }}>{network}</span>}
          </Info>

          <Info label={kfLabels.timezone} icon={<Clock />}>
            {kf.kf_tz}
          </Info>

          <Info label={kfLabels.platform} icon={<Cpu />}>
            {platform}
          </Info>

          <Info label={kfLabels.languages} icon={<Languages />}>
            {kf.kf_langs && <span style={{ overflowWrap: 'anywhere' }}>{kf.kf_langs}</span>}
          </Info>

          <Info label={kfLabels.ua} icon={<Fingerprint />} fullWidth>
            {kf.kf_ua && <span style={{ overflowWrap: 'anywhere' }}>{kf.kf_ua}</span>}
          </Info>
        </>
      )}

      {distinctId && stitchedSessionCount > 1 && (
        <Info label="Linked sessions" icon={<Network />}>
          {stitchedSessionCount}
        </Info>
      )}
    </Grid>
  );
}

const Info = ({
  label,
  icon,
  children,
  fullWidth,
}: {
  label: string;
  icon?: ReactNode;
  children: ReactNode;
  fullWidth?: boolean;
}) => {
  return (
    <Column gap="2" minWidth="0" style={fullWidth ? { gridColumn: '1 / -1' } : undefined}>
      <Text weight="bold">{label}</Text>
      <Row alignItems="center" gap>
        {icon && <Icon>{icon}</Icon>}
        {children || '—'}
      </Row>
    </Column>
  );
};

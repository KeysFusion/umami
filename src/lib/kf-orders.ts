// KeysFusion: WooCommerce orders placed in a session, read from its thank-you page views
// (/checkout/order-received/<order id>/). The order key in the query string is never read.
// KF_WC_ORDER_URL turns an order id into a link to the WooCommerce admin, e.g.
//   https://keysfusion.com/wp-admin/admin.php?page=wc-orders&action=edit&id={id}   (HPOS)
// Without it the ids are returned without links.
import prisma from '@/lib/prisma';

export interface KfSessionOrder {
  orderId: string;
  firstSeenAt: string;
  url?: string;
}

const ORDER_ID = /^\d{1,12}$/;

export function kfOrderUrl(orderId: string): string | undefined {
  const template = process.env.KF_WC_ORDER_URL?.trim();
  if (!template || !template.includes('{id}') || !/^https:\/\//.test(template)) return undefined;
  return template.replace('{id}', encodeURIComponent(orderId));
}

export async function getKfSessionOrders(
  websiteId: string,
  sessionId: string,
): Promise<KfSessionOrder[]> {
  const rows: Array<{ orderId: string; firstSeenAt: Date }> = await prisma.rawQuery(
    `
    select
      substring(url_path from '^/checkout/order-received/([0-9]+)') as "orderId",
      min(created_at) as "firstSeenAt"
    from website_event
    where website_id = {{websiteId::uuid}}
      and session_id = {{sessionId::uuid}}
      and url_path like '/checkout/order-received/%'
    group by 1
    order by 2
    `,
    { websiteId, sessionId },
    'getKfSessionOrders',
  );

  return rows
    .filter(row => row.orderId && ORDER_ID.test(row.orderId))
    .map(row => ({
      orderId: row.orderId,
      firstSeenAt: new Date(row.firstSeenAt).toISOString(),
      url: kfOrderUrl(row.orderId),
    }));
}

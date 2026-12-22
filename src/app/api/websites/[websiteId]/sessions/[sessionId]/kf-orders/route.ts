// KeysFusion: WooCommerce orders placed in this session. See src/lib/kf-orders.ts.
import { getKfSessionOrders } from '@/lib/kf-orders';
import { parseRequest } from '@/lib/request';
import { json, unauthorized } from '@/lib/response';
import { canViewWebsiteSection } from '@/permissions';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ websiteId: string; sessionId: string }> },
) {
  const { auth, error } = await parseRequest(request);

  if (error) {
    return error();
  }

  const { websiteId, sessionId } = await params;

  if (!(await canViewWebsiteSection(auth, websiteId, 'sessions'))) {
    return unauthorized();
  }

  return json(await getKfSessionOrders(websiteId, sessionId));
}

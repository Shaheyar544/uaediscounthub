import { AmazonCreatorsAPI } from '@/lib/amazon-creators-api';
import { AdminAuthError } from '@/utils/auth/admin';
import { requireAdmin } from '@/utils/auth/require-admin';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');
  if (!query) {
    return Response.json(
      { error: 'Query parameter q is required' },
      { status: 400 }
    );
  }
  try {
    await requireAdmin();
    const products = await AmazonCreatorsAPI.searchItems(query);
    return Response.json({ products });
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error('[Amazon search] Request failed:', error);
    return Response.json(
      { error: 'Amazon search request failed.' },
      { status: 502 }
    );
  }
}

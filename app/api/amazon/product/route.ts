import { AmazonCreatorsAPI } from '@/lib/amazon-creators-api';
import { AdminAuthError } from '@/utils/auth/admin';
import { requireAdmin } from '@/utils/auth/require-admin';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const asin = searchParams.get('asin');
  if (!asin) {
    return Response.json(
      { error: 'ASIN parameter is required' },
      { status: 400 }
    );
  }
  try {
    await requireAdmin();
    const product = await AmazonCreatorsAPI.getProduct(asin);
    if (!product) {
      return Response.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }
    return Response.json({ product });
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error('[Amazon product] Request failed:', error);
    return Response.json(
      { error: 'Amazon product request failed.' },
      { status: 502 }
    );
  }
}

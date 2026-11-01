// app/components/just-for-you-server.tsx (Server Component)
import { connectDB } from '@/lib/mongo';
import { Product } from '@/lib/models/product';
import { JustForYouClient } from './just-for-you-client';

interface JustForYouProduct {
  _id: string;
  name: string;
  category: string;
  images: string[];
  salePrice: number;
  regularPrice: number;
  createdAt?: string | Date;
}

// ✅ Fetch products on the server
async function getJustForYouProducts(limit: number = 8) {
  try {
    await connectDB();
    
    const products = await Product.find({ isShopProduct: { $ne: true } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    
    return products.map((product) => ({
      _id: product._id.toString(),
      name: product.name,
      category: product.category,
      images: Array.isArray(product.images) ? product.images.filter(Boolean) : [],
      salePrice: product.salePrice || 0,
      regularPrice: product.regularPrice || 0,
      createdAt: product.createdAt,
    }));
  } catch (error) {
    console.error('Failed to fetch Just for You products:', error);
    return [];
  }
}

interface JustForYouProps {
  title?: string;
  limit?: number;
}

export async function JustForYou({ 
  title = 'Just for You', 
  limit = 8 
}: JustForYouProps) {
  // ✅ Fetch data on the server
  const products = await getJustForYouProducts(limit);

  // ✅ If no products, show fallback
  if (!products || products.length === 0) {
    return (
      <div className="mt-10">
        <h2 className="mb-4 text-xl sm:text-2xl font-medium">{title}</h2>
        <p className="text-sm text-slate-500">No products available for you right now.</p>
      </div>
    );
  }

  // ✅ Pass data to client component for interactivity
  return <JustForYouClient products={products} title={title} />;
}
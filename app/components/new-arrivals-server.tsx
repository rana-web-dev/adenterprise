// app/components/new-arrivals-server.tsx (Server Component)
import { connectDB } from '@/lib/mongo';
import { Product } from '@/lib/models/product';
import { NewArrivalsClient } from './new-arrivals-client';

interface NewArrivalProduct {
  _id: string;
  name: string;
  category: string;
  images: string[];
  salePrice: number;
  regularPrice: number;
  createdAt?: string | Date;
}

// ✅ Fetch products on the server
async function getNewArrivals(limit: number = 8) {
  try {
    await connectDB();
    
    const products = await Product.find({ isShopProduct: { $ne: true } })
      .sort({ createdAt: -1 }) // Newest first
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
    console.error('Failed to fetch new arrivals:', error);
    return [];
  }
}

interface NewArrivalsProps {
  title?: string;
  limit?: number;
}

export async function NewArrivalsCarousel({ 
  title = 'New Arrivals', 
  limit = 8 
}: NewArrivalsProps) {
  // ✅ Fetch data on the server
  const products = await getNewArrivals(limit);

  // ✅ If no products, show fallback
  if (!products || products.length === 0) {
    return (
      <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-medium">{title}</h2>
        </div>
        <p className="text-sm text-slate-500">No new arrivals available right now.</p>
      </div>
    );
  }

  // ✅ Pass data to client component for interactivity
  return <NewArrivalsClient products={products} title={title} />;
}
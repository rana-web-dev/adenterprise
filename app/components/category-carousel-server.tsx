// app/components/category-carousel-server.tsx (Server Component)
import { connectDB } from '@/lib/mongo';
import { Category } from '@/lib/models/category';
import { CategoryCarouselClient } from './category-carousel-client';

interface CategoryRecord {
  _id: string;
  name: string;
  imageUrl?: string;
}

// ✅ Fetch categories from MongoDB
async function getCategories() {
  try {
    await connectDB();
    
    // ✅ No active filter - just get all categories
    const categories = await Category.find({})
      .sort({ createdAt: -1 }) // Sort by newest first
      .lean();
    
    console.log('Categories found:', categories.length); // ✅ Debug log
    
    return categories.map((cat) => ({
      _id: cat._id.toString(),
      name: cat.name,
      imageUrl: cat.image?.url || '',
    }));
  } catch (error) {
    console.error('Failed to fetch categories:', error);
    return [];
  }
}

interface CategoryCarouselProps {
  title?: string;
}

export async function CategoryCarousel({ title = 'Featured Categories' }: CategoryCarouselProps) {
  // ✅ Fetch data on the server
  const categories = await getCategories();

  // ✅ If no categories, show fallback
  if (!categories || categories.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">{title}</h2>
        </div>
        <p className="text-sm text-slate-500">No featured categories available right now.</p>
      </div>
    );
  }

  // ✅ Pass data to client component for interactivity
  return <CategoryCarouselClient categories={categories} title={title} />;
}
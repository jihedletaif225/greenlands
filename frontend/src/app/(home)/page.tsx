export const dynamic = "force-static";
// src/app/page.tsx
import BrowsingHistoryList from '@/components/shared/browsing-history-list'
import { HomeCard } from '@/components/shared/home/home-card';
import { HomeCarousel } from '@/components/shared/home/home-carousel';
import ProductSlider from '@/components/shared/product/product-slider';
import { Card, CardContent } from '@/components/ui/card';
import {
  fetchCategories,
  getProductsByTag,
  getProductsForCard,
} from '@/lib/actions/product.actions';

import { carousels } from '@/lib/data';

// Server Component for Home Page
export default async function HomePage() {
  // Fetch all data in parallel
  const [
    todaysDeals,
    bestSellingProducts,
    allCategories,
    newArrivals,
    featureds,
  ] = await Promise.all([
    getProductsByTag({ tag: 'todays-deal' }),
    getProductsByTag({ tag: 'best-seller' }),
    fetchCategories(), // Using the new fetchCategories function
    getProductsForCard({ tag: 'new-arrival' }),
    getProductsForCard({ tag: 'featured' }),
  ]);

  const categories = (allCategories || []).slice(0, 4);
  // Create the simplified bestSellers array from the full product data
  const bestSellers = bestSellingProducts.slice(0, 4).map((product) => ({
    name: product.title,
    image: product.images?.[0]?.image_url || '/placeholder.jpg',
    href: `/products/${product.slug}`,
  }));

  // Structure the data for the HomeCard component
  const cards = [
    {
      title: 'Categories to explore',
      link: { text: 'See More', href: '/search' },
      items: categories.map((category) => ({
        name: category.name, // display name
        slug: category.slug, // ensure slug is available
        image: category.image_url || `/images/${category.slug}.jpg`,
        href: `/search?category=${category.slug}`,
      })),
    },
    {
      title: 'Explore New Arrivals',
      items: newArrivals,
      link: { text: 'View All', href: '/search?tag=new-arrival' },
    },
    {
      title: 'Discover Best Sellers',
      items: bestSellers,
      link: { text: 'View All', href: '/search?tag=best-seller' },
    },
    {
      title: 'Featured Products',
      items: featureds,
      link: { text: 'Shop Now', href: '/search?tag=featured' },
    },
  ];

  return (
    <>
      <HomeCarousel items={carousels} />
      <div className='md:p-4 md:space-y-4 bg-border'>
        <HomeCard cards={cards} />
         <Card className='w-full rounded-none'>
          <CardContent className='p-4 items-center gap-3'>
            <ProductSlider title={"Today's Deals"} products={todaysDeals} />
          </CardContent>
        </Card>
        <Card className='w-full rounded-none'>
          <CardContent className='p-4 items-center gap-3'>
            <ProductSlider
              title={'Best Sellers'}
              products={bestSellingProducts}
              hideDetails
            />
          </CardContent>
        </Card>
      </div>
      <div className='p-4 bg-background'>
        <BrowsingHistoryList />
      </div>
    </>
  );
}
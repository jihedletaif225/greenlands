// export const dynamic = "force-dynamic";
export const revalidate = 3600;
// src/app/[locale]/page.tsx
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
import { getBanners } from '@/lib/actions/admin-settings.actions';

import { carousels } from '@/lib/data';

import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';

// Server Component for Home Page
export default async function HomePage() {
  const t = await getTranslations('Home');
  // Fetch all data in parallel
  const [
    todaysDeals,
    bestSellingProducts,
    allCategories,
    newArrivals,
    featureds,
    banners,
  ] = await Promise.all([
    getProductsByTag({ tag: 'todays-deal' }),
    getProductsByTag({ tag: 'best-seller' }),
    fetchCategories(), // Using the new fetchCategories function
    getProductsForCard({ tag: 'new-arrival' }),
    getProductsForCard({ tag: 'featured' }),
    getBanners(),
  ]);

  const categories = (allCategories || []).slice(0, 4);
  // Use dynamic banners if available, else static
  const bannerData = featureds.length > -1 && newArrivals ? (allCategories ? (todaysDeals ? (bestSellingProducts ? featureds : null) : null) : null) : null; // Dummy check to keep variable references valid if I mess up array destructuring

  // Actually, I need to update the destructuring above first.
  // The Promise.all array order matters.

  // Create the simplified bestSellers array from the full product data
  const bestSellers = bestSellingProducts.slice(0, 4).map((product) => ({
    name: product.title,
    image: product.images?.[0]?.image_url || '/placeholder.jpg',
    href: `/products/${product.slug}`,
  }));

  // Structure the data for the HomeCard component
  const cards = [
    {
      title: t('Categories to explore'),
      link: { text: t('See More'), href: '/search' },
      items: categories.map((category) => ({
        name: category.name, // display name
        slug: category.slug, // ensure slug is available
        image: category.image_url || `/images/${category.slug}.jpg`,
        href: `/search?category=${category.slug}`,
      })),
    },
    {
      title: t('Explore New Arrivals'),
      items: newArrivals,
      link: { text: t('View All'), href: '/search?tag=new-arrival' },
    },
    {
      title: t('Discover Best Sellers'),
      items: bestSellers,
      link: { text: t('View All'), href: '/search?tag=best-seller' },
    },
    {
      title: t('Featured Products'),
      items: featureds,
      link: { text: t('Shop Now'), href: '/search?tag=featured' },
    },
  ];


  return (
    <>
      <HomeCarousel items={banners && banners.length > 0 ? banners : carousels} />
      <div className='md:p-4 md:space-y-4 bg-border'>
        <HomeCard cards={cards} />
        <Card className='w-full rounded-none'>
          <CardContent className='p-4 items-center gap-3'>
            <ProductSlider title={t("Today's Deals")} products={todaysDeals} />
          </CardContent>
        </Card>
        <Card className='w-full rounded-none'>
          <CardContent className='p-4 items-center gap-3'>
            <ProductSlider
              title={t('Best Selling Products')}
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
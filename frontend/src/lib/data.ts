
// src/lib/data.ts

import { ICarousel } from '@/types'

export const carousels: ICarousel[] = [
  {
    titleKey: 'Most Popular Shoes For Sale',
    buttonKey: 'Shop Now',
    image: '/images/banner3.jpg',
    url: '/search?category=shoes',
    isPublished: true,
  },
  {
    titleKey: 'Best Sellers in T-Shirts',
    buttonKey: 'Shop Now',
    image: '/images/banner1.jpg',
    url: '/search?category=t-shirts',
    isPublished: true,
  },
  {
    titleKey: 'Best Deals on Wrist Watches',
    buttonKey: 'See More',
    image: '/images/banner2.jpg',
    url: '/search?category=wrist-watches',
    isPublished: true,
  },
]

export const headerMenus = [
  {
    name: 'Today\'s Deals',
    href: '/search?tag=todays-deal',
  },
  {
    name: 'Best Sellers',
    href: '/search?tag=best-seller',
  },
  {
    name: 'New Arrivals',
    href: '/search?tag=new-arrival',
  },
  {
    name: 'Featured Products',
    href: '/search?tag=featured',
  },
]
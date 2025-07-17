// src/app/cart/page.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import useCartStore from '@/hooks/use-cart-store';
import ProductPrice from '@/components/shared/product/product-price';
import BrowsingHistoryList from '@/components/shared/browsing-history-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { SHIPPING_CONFIG } from '@/lib/constants';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function CartPage() {
  const {
    items,
    updateItem,
    removeItem,
  } = useCartStore();
  const router = useRouter();
  const itemsPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div>
      <div className='grid grid-cols-1 md:grid-cols-4  md:gap-4'>
        {items.length === 0 ? (
          <Card className='col-span-4 rounded-none'>
            <CardHeader className='text-3xl'>
              {/* Removed t('Cart.Your Shopping Cart is empty') */}
              Your Shopping Cart is empty
            </CardHeader>
            <CardContent>
              {/* Removed t.rich('Cart.Continue shopping on', ...) */}
              Continue shopping on <Link href='/'>Store</Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className='col-span-3'>
              <Card className='rounded-none'>
                <CardHeader className='text-3xl pb-0'>
                  {/* Removed t('Cart.Shopping Cart') */}
                  Shopping Cart
                </CardHeader>
                <CardContent className='p-4'>
                  <div className='flex justify-end border-b mb-4'>
                    {/* Removed t('Cart.Price') */}
                    Price
                  </div>

                  {items.map((item) => (
                    <div
                      key={item.id}
                      className='flex flex-col md:flex-row justify-between py-4 border-b gap-4'
                    >
                      <Link href={`/products/${item.product.slug ?? item.product.id}`}>
                        <div className='relative w-40 h-40'>
                          <Image
                            src={item.image || '/placeholder.png'}
                            alt={item.name}
                            fill
                            sizes='20vw'
                            style={{ objectFit: 'contain' }}
                          />
                        </div>
                      </Link>

                      <div className='flex-1 space-y-4'>
                        <Link
                          href={`/products/${item.product.slug ?? item.product.id}`}
                          className='text-lg hover:no-underline'
                        >
                          {item.name}
                        </Link>
                        {/* <div>
                          {item.variants.color && (
                            <p className='text-sm'>
                              <span className='font-bold'>Color:</span> {item.variants.color}
                            </p>
                          )}
                          {item.variants.size && (
                            <p className='text-sm'>
                              <span className='font-bold'>Size:</span> {item.variants.size}
                            </p>
                          )}
                        </div> */}
                        <div className='flex gap-2 items-center'>
                          <Select
                            value={item.quantity.toString()}
                            onValueChange={(value) =>
                              updateItem({
                                product_id: item.product.id,
                                name: item.name,
                                slug: item.product.slug,
                                price: item.price,
                                image: item.image || '',
                                stock: item.product.stock,
                                category: item.product.category?.name || '',
                                size: item.size,
                                color: item.color,
                                sku: item.sku,
                              }, Number(value))
                            }
                          >
                            <SelectTrigger className='w-auto'>
                              <SelectValue>
                                {/* Removed t('Cart.Quantity') */}
                                Quantity: {item.quantity}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent position='popper'>
                              {Array.from({ length: item.product.stock }, (_, i) => (
                                <SelectItem key={i + 1} value={`${i + 1}`}>
                                  {i + 1}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            variant='outline'
                            onClick={() => removeItem({
                              product_id: item.product.id,
                              name: item.name,
                              slug: item.product.slug,
                              price: item.price,
                              image: item.image || '',
                              stock: item.product.stock,
                              category: item.product.category?.name || '',
                              size: item.size,
                              color: item.color,
                              sku: item.sku,
                            })}
                          >
                            {/* Removed t('Cart.Delete') */}
                            Delete
                          </Button>
                        </div>
                      </div>
                      <div>
                        <p className='text-right'>
                          {item.quantity > 1 && (
                            <>
                              {item.quantity} x
                              <ProductPrice price={item.price} plain />
                              <br />
                            </>
                          )}
                          <span className='font-bold text-lg'>
                            <ProductPrice
                              price={item.price * item.quantity}
                              plain
                            />
                          </span>
                        </p>
                      </div>
                    </div>
                  ))}

                  <div className='flex justify-end text-lg my-2'>
                    {/* Removed t('Cart.Subtotal') */}
                    Subtotal (
                    {items.reduce((acc, item) => acc + item.quantity, 0)}{' '}
                    {/* Removed t('Cart.Items') */}
                    Items):{' '}
                    <span className='font-bold ml-1'>
                      <ProductPrice price={itemsPrice} plain />
                    </span>{' '}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div>
              <Card className='rounded-none'>
                <CardContent className='py-4 space-y-4'>
                  {itemsPrice < SHIPPING_CONFIG.FREE_SHIPPING_MIN_PRICE ? (
                    <div className='flex-1'>
                      Add{' '}
                      <span className='text-green-700'>
                        <ProductPrice
                          price={SHIPPING_CONFIG.FREE_SHIPPING_MIN_PRICE - itemsPrice}
                          plain
                        />
                      </span>{' '}
                      of eligible items to your order to qualify for FREE Shipping
                    </div>
                  ) : (
                    <div className='flex-1'>
                      <span className='text-green-700'>
                        Your order qualifies for FREE Shipping
                      </span>{' '}
                      Choose this option at checkout
                    </div>
                  )}
                  <div className='text-lg'>
                    Subtotal (
                    {items.reduce((acc, item) => acc + item.quantity, 0)}{' '}
                    items):{' '}
                    <span className='font-bold'>
                      <ProductPrice price={itemsPrice} plain />
                    </span>{' '}
                  </div>
                  <Button
                    onClick={() => router.push('/checkout')}
                    className='rounded-full w-full'
                  >
                    Proceed to Checkout
                  </Button>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
      <BrowsingHistoryList className='mt-10' />
    </div>
  );
}
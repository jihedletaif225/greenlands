import Link from 'next/link'
import Rating from './rating'
import ProductPrice from './product-price'
import { Product } from '@/types'
import { useTranslations } from 'next-intl'

interface ProductCardInfoProps {
    product: Product;
    variant: 'search' | 'carousel' | 'grid' | 'affiliate';
    currencySymbol: string;
    commissionInfo: { rate: string; amount: number } | null;
}

export function ProductCardInfo({ product, variant, currencySymbol, commissionInfo }: ProductCardInfoProps) {
    const tAffiliate = useTranslations('Affiliate')

    return (
        <div className="space-y-greenland-sm">
            <Link
                href={`/products/${product.slug ?? product.id}`}
                className="greenland-product-title"
            >
                {product.title}
            </Link>

            <div className="greenland-product-rating">
                <Rating
                    rating={product.avgRating || 0}
                    count={product.reviewsCount || 0}
                    colorClass="text-yellow-400 fill-yellow-400"
                    size={4}
                />
            </div>

            <div className={variant === 'affiliate' ? "mt-greenland-sm" : "m-greenland"}>
                <ProductPrice
                    isDeal={product.tags?.includes('todays-deal')}
                    price={product.currentPrice}
                    listPrice={product.salePrice ? product.price : undefined}
                    forListing
                    hidePromotions={variant === 'affiliate'}
                />
            </div>

            {variant === 'affiliate' && commissionInfo && (
                <div className="bg-greenland-bg-light border border-greenland-border-light rounded-lg p-greenland-lg mb-greenland">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center">
                            <div className="w-8 h-8 bg-brand-primary/10 rounded-full flex items-center justify-center mr-greenland">
                                <span className="text-brand-primary font-bold text-greenland-base">%</span>
                            </div>
                            <div>
                                <div className="text-greenland-lg font-bold text-brand-primary">
                                    {tAffiliate('Earn Commission', { rate: commissionInfo.rate })}
                                </div>
                                <div className="text-greenland-sm text-greenland-text-secondary">
                                    ~{currencySymbol}{commissionInfo.amount.toFixed(2)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

import Image from 'next/image'
import Link from 'next/link'
import { Product, ProductImage as ProductImageType } from '@/types'

export const IMAGE_CLASS_BY_VARIANT = {
    search: 'greenland-product-image-search',
    carousel: 'greenland-product-image-carousel',
    grid: 'greenland-product-image-grid',
    affiliate: 'greenland-product-image-affiliate',
}

interface ProductCardImageProps {
    product: Product;
    variant: 'search' | 'carousel' | 'grid' | 'affiliate';
}

export function ProductCardImage({ product, variant }: ProductCardImageProps) {
    const getImageUrl = (image: ProductImageType | string | undefined): string => {
        if (!image) return '/placeholder.svg'
        if (typeof image === 'string') return image
        return image.imageUrl
    }

    return (
        <Link href={`/products/${product.slug ?? product.id}`} className="block p-greenland">
            <div className={IMAGE_CLASS_BY_VARIANT[variant]}>
                <Image
                    src={getImageUrl(product.images?.[0])}
                    alt={product.title}
                    fill
                    className="object-contain p-greenland-xs"
                    sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                />
            </div>
        </Link>
    )
}

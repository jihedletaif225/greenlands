
//\src\components\products\AffiliateProductCard.tsx
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Product } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatPercentage } from '@/utils/formatters';
import { Copy, Check, ExternalLink, DollarSign, Percent, ImageOff } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

// Define the props (no changes from your version)
interface AffiliateProductLoadedProps {
  isLoading?: false;
  product: Product;
  affiliateCode: string | null;
  copiedLinkProductId: number | null;
  onGetAffiliateLink: (product: Product) => void;
}

interface AffiliateProductLoadingProps {
  isLoading: true;
  product?: undefined;
  affiliateCode?: undefined;
  copiedLinkProductId?: undefined;
  onGetAffiliateLink?: undefined;
}

type AffiliateProductCardProps = AffiliateProductLoadedProps | AffiliateProductLoadingProps;

const AffiliateProductCard: React.FC<AffiliateProductCardProps> = (props) => {
  if (props.isLoading) {
    return (
      <div className="bg-white dark:bg-slate-800/50 rounded-xl shadow-md overflow-hidden animate-pulse h-full flex flex-col border border-transparent dark:border-slate-700/50">
        <Skeleton className="aspect-[16/10] w-full bg-slate-200 dark:bg-slate-700" />
        <div className="p-4 flex-grow flex flex-col">
          <Skeleton className="h-5 w-4/5 mb-1.5 rounded bg-slate-200 dark:bg-slate-700" />
          <Skeleton className="h-5 w-3/5 mb-3 rounded bg-slate-200 dark:bg-slate-700" />
          <Skeleton className="h-6 w-1/2 mb-4 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="mt-auto space-y-2 pt-3">
            <Skeleton className="h-5 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
            <Skeleton className="h-4 w-3/5 rounded bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
        <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row gap-2.5">
          <Skeleton className="h-9 w-full sm:flex-1 rounded-md bg-slate-200 dark:bg-slate-700" />
          <Skeleton className="h-9 w-full sm:flex-1 rounded-md bg-slate-200 dark:bg-slate-700" />
        </div>
      </div>
    );
  }

  const { product, affiliateCode, copiedLinkProductId, onGetAffiliateLink } = props;
  const productPageUrl = `/products/${product.slug || product.id}`;

  const calculateCommission = (): { amount: string; rate: string } | null => {
    const commissionRateString = product.affiliate_commission_rate;
    if (commissionRateString) {
      const rate = parseFloat(commissionRateString);
      if (rate > 0) {
        const priceToUse = (product.sale_price && parseFloat(product.sale_price) < parseFloat(product.price))
          ? product.sale_price
          : product.price;
        const price = parseFloat(priceToUse);
        if (!isNaN(price)) {
          const commissionAmount = price * rate;
          return {
            amount: formatCurrency(commissionAmount.toString()),
            rate: formatPercentage(rate)
          };
        }
      }
    }
    return null;
  };

  const commissionInfo = calculateCommission();
  const primaryImage = product.images?.[0];
  const imageUrl = primaryImage?.image_url || primaryImage?.image;

  return (
    <div
      key={product.id}
      className={`group/card bg-slate-100 dark:bg-slate-800/50 rounded-xl shadow-lg overflow-hidden flex flex-col h-full 
                  transition-all duration-300 ease-out hover:shadow-xl hover:-translate-y-1 
                  border border-slate-200/80 dark:border-slate-700/70 hover:border-indigo-300 dark:hover:border-indigo-600`}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-slate-200 dark:border-slate-700">
        <Link
          href={productPageUrl}
          className="block w-full h-full group/image"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`View product: ${product.title}`}
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={primaryImage?.alt_text || product.title}
              fill
              sizes="(max-width: 640px) 90vw, (max-width: 768px) 45vw, (max-width: 1024px) 30vw, 23vw"
              className="object-cover transition-transform duration-300 ease-out group-hover/image:scale-105"
              priority={false}
              placeholder="blur"
              blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
            />
          ) : (
            <div className="w-full h-full bg-slate-100 dark:bg-slate-700/60 flex items-center justify-center text-slate-400 dark:text-slate-500">
              <ImageOff className="w-16 h-16" aria-label="Placeholder image" />
            </div>
          )}
        </Link>
      </div>

      <div className="p-4 flex-grow flex flex-col">
        <div className="mb-1.5 min-h-[3.5rem]"> {/* Approx 2 lines for text-lg */}
          <h3
            className={`text-md sm:text-lg font-semibold text-slate-700 dark:text-slate-200 group-hover/card:text-indigo-700 dark:group-hover/card:text-indigo-400 transition-colors duration-200 line-clamp-2`}
            title={product.title}
          >
            {product.title}
          </h3>
        </div>

        <div className="flex items-center text-xl sm:text-2xl font-bold mb-3">
          <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 mr-1 flex-shrink-0 text-indigo-600 dark:text-indigo-500" />
          {product.sale_price && parseFloat(product.sale_price) < parseFloat(product.price) ? (
            <>
              <span className="text-red-600 dark:text-red-500">{formatCurrency(product.sale_price)}</span>
              <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 line-through ml-2">{formatCurrency(product.price)}</span>
            </>
          ) : (
            <span className="text-slate-800 dark:text-slate-100">{formatCurrency(product.price)}</span>
          )}
        </div>

        <div className="space-y-1.5 mt-auto pt-2.5">
          {product.affiliate_enabled && (
            <Badge
              variant="outline"
              className="text-xs font-medium py-1 px-2.5 border-green-600/50 bg-green-50/70 text-green-700 dark:text-green-300 dark:border-green-500/60 dark:bg-green-700/30 rounded-full"
            >
              Affiliate Enabled
            </Badge>
          )}
          {commissionInfo && product.affiliate_enabled && (
            <div className="flex items-center text-xs sm:text-sm text-green-700 dark:text-green-400">
              <Percent className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 flex-shrink-0" />
              <span className="font-medium">
                Comm: {commissionInfo.rate}
                <span className="text-slate-500 dark:text-slate-400"> (Est. {commissionInfo.amount})</span>
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row gap-2.5">
        {product.affiliate_enabled && affiliateCode && (
          <Button
            onClick={() => onGetAffiliateLink(product)}
            size="sm"
            className={`w-full sm:flex-1 transition-all duration-150 focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900
              ${copiedLinkProductId === product.id
                ? 'bg-green-500 hover:bg-green-600 text-white focus-visible:ring-green-400'
                : `bg-indigo-600 hover:bg-indigo-700 text-white focus-visible:ring-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-600`
              }`
            }
            disabled={!affiliateCode || copiedLinkProductId === product.id}
          >
            {copiedLinkProductId === product.id ? <Check className="mr-1.5 h-4 w-4 flex-shrink-0" /> : <Copy className="mr-1.5 h-4 w-4 flex-shrink-0" />}
            <span className="truncate">{copiedLinkProductId === product.id ? 'Link Copied!' : 'Copy Affiliate Link'}</span>
          </Button>
        )}
        <Button
          asChild
          variant="outline"
          size="sm"
          className={`w-full sm:flex-1 text-slate-700 border-slate-300/80 hover:bg-slate-50 hover:text-indigo-700 hover:border-indigo-400
                     dark:text-slate-300 dark:border-slate-600/80 dark:hover:bg-slate-700/50 dark:hover:text-indigo-400 dark:hover:border-indigo-500
                     focus-visible:ring-2 focus-visible:ring-indigo-500 dark:focus-visible:ring-offset-slate-900 transition-all duration-150`}
        >
          <Link
            href={productPageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center w-full" // Ensure link takes full button space
          >
            <span className="truncate">View Product</span>
            <ExternalLink className="ml-1.5 h-4 w-4 flex-shrink-0" /> {/* ml-1.5 if text is present, adjust as needed */}
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default AffiliateProductCard;
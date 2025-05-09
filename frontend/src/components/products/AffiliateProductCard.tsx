
// c:\Projects\greenLands\frontend\src\components\products\AffiliateProductCard.tsx
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Product } from '@/types/api'; // Import the Product type
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatPercentage } from '@/utils/formatters'; // Adjust path if needed
import { Copy, Check, ExternalLink, DollarSign, Percent } from 'lucide-react';

interface AffiliateProductCardProps {
  product: Product;
  affiliateCode: string | null; // Affiliate code for the current user
  copiedLinkProductId: number | null;
  onGetAffiliateLink: (product: Product) => void; // Callback function now takes the Product object
}

const AffiliateProductCard: React.FC<AffiliateProductCardProps> = ({
  product,
  affiliateCode,
  copiedLinkProductId,
  onGetAffiliateLink,
}) => {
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
            amount: formatCurrency(commissionAmount.toString()), // Ensure string for formatCurrency
            rate: formatPercentage(rate)
          };
        }
      }
    }
    return null;
  };

  const commissionInfo = calculateCommission();
  const primaryImage = product.images?.[0];

  return (
    <Card key={product.id} className="overflow-hidden flex flex-col transition-shadow hover:shadow-lg h-full">
      <CardHeader className="p-0 border-b relative">
        <Link href={productPageUrl} className="block aspect-square w-full group" target="_blank" rel="noopener noreferrer" aria-label={`View product: ${product.title}`}>
          <Image
            src={primaryImage?.image_url || primaryImage?.image || '/images/placeholder.png'} // Fallback to direct image if image_url is null
            alt={primaryImage?.alt_text || product.title}
            fill
            sizes="(max-width: 640px) 90vw, (max-width: 768px) 45vw, (max-width: 1024px) 30vw, 23vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300 ease-in-out"
            priority={false} // Set to true for above-the-fold images if needed
          />
        </Link>
      </CardHeader>
      <CardContent className="p-4 flex-grow flex flex-col">
        <CardTitle className="text-lg font-semibold leading-tight mb-2 truncate" title={product.title}>
          <Link href={productPageUrl} className="hover:text-primary transition-colors" target="_blank" rel="noopener noreferrer">
            {product.title}
          </Link>
        </CardTitle>

        <div className="flex items-baseline text-xl font-bold mb-3">
          <DollarSign className="h-5 w-5 mr-1 text-primary flex-shrink-0" />
          {product.sale_price && parseFloat(product.sale_price) < parseFloat(product.price) ? (
            <>
              <span className="text-destructive">{formatCurrency(product.sale_price)}</span>
              <span className="text-sm text-muted-foreground line-through ml-2">{formatCurrency(product.price)}</span>
            </>
          ) : (
            <span className="text-foreground">{formatCurrency(product.price)}</span>
          )}
       </div>

        {/* Pushes commission info to bottom of content before footer */}
        <div className="space-y-1.5 mt-auto pt-2">
          {product.affiliate_enabled && (
            <Badge variant="outline" className="text-xs font-medium py-1 px-2.5">
              Affiliate Enabled
            </Badge>
          )}
          {commissionInfo && product.affiliate_enabled && (
            <div className="flex items-center text-sm text-green-600 dark:text-green-400">
              <Percent className="h-4 w-4 mr-1.5 flex-shrink-0" />
              <span className="font-medium">
                Commission: {commissionInfo.rate}
                <span className="text-gray-500 dark:text-gray-400"> (Est. {commissionInfo.amount})</span>
              </span>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="p-4 border-t flex flex-col sm:flex-row gap-2">
        {product.affiliate_enabled && (
          <Button
            onClick={() => onGetAffiliateLink(product)}
            className={`w-full sm:flex-1 ${copiedLinkProductId === product.id ? 'bg-green-600 hover:bg-green-700 text-white' : ''}`}
            size="sm"
            disabled={!affiliateCode || copiedLinkProductId === product.id}
          >
            {copiedLinkProductId === product.id ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
            {copiedLinkProductId === product.id ? 'Link Copied!' : 'Copy Affiliate Link'}
          </Button>
        )}
        <Button asChild variant="outline" size="sm" className="w-full sm:flex-1">
          <Link href={productPageUrl} target="_blank" rel="noopener noreferrer">
            View Product
            <ExternalLink className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
};

export default AffiliateProductCard;

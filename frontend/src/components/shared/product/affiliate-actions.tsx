import { Button } from '@/components/ui/button'
import { Check, ExternalLink, Link2 } from 'lucide-react'
import Link from 'next/link'
import { Product } from '@/types'
import { useTranslations } from 'next-intl'

interface AffiliateActionsProps {
    product: Product;
    copied: boolean;
    onCopyAction: () => void;
}

export function AffiliateActions({ product, copied, onCopyAction }: AffiliateActionsProps) {
    const tAffiliate = useTranslations('Affiliate')

    return (
        <div className="flex gap-2">
            <Button
                onClick={onCopyAction}
                size="sm"
                className={`flex-1 font-bold transition-all duration-200 hover:scale-105 active:scale-95 ${copied
                    ? 'bg-brand-primary hover:bg-brand-secondary text-white shadow-sm'
                    : 'bg-greenland-yellow hover:bg-greenland-yellow/90 text-greenland-text-primary shadow-sm hover:shadow-md'
                    }`}
                disabled={copied}
            >
                {copied ? (
                    <>
                        <Check className="mr-2 h-4 w-4" />
                        {tAffiliate('Link Copied')}
                    </>
                ) : (
                    <>
                        <Link2 className="mr-2 h-4 w-4" />
                        {tAffiliate('Copy Affiliate Link')}
                    </>
                )}
            </Button>
            <Button
                asChild
                variant="outline"
                size="sm"
                className="flex-shrink-0 border-greenland-border hover:border-greenland-blue hover:text-greenland-blue bg-white"
            >
                <Link
                    href={`/products/${product.slug ?? product.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center"
                >
                    <ExternalLink className="h-4 w-4" />
                </Link>
            </Button>
        </div>
    )
}

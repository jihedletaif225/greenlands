import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { CategoryBreadcrumb } from '@/types'
import { useTranslations } from 'next-intl'

export default function ProductBreadcrumbs({
    breadcrumbs
}: {
    breadcrumbs: CategoryBreadcrumb[]
}) {
    const t = useTranslations()

    if (!breadcrumbs || breadcrumbs.length === 0) return null

    return (
        <nav aria-label="Breadcrumb" className="text-greenland-xs text-greenland-text-secondary mb-greenland-sm">
            <ol className="flex items-center flex-wrap">
                <li className='flex items-center'>
                    <Link href="/" className="hover:underline hover:text-greenland-link-hover transition-colors">
                        {t('Common.Home')}
                    </Link>
                </li>
                {breadcrumbs.map((crumb) => (
                    <li key={crumb.slug} className="flex items-center">
                        <ChevronRight className="h-3 w-3 text-greenland-text-secondary mx-1" />
                        <Link
                            href={`/search?category=${crumb.slug}`}
                            className="hover:underline hover:text-greenland-link-hover transition-colors"
                        >
                            {crumb.name}
                        </Link>
                    </li>
                ))}
            </ol>
        </nav>
    )
}

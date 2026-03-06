import { Skeleton } from "@/components/ui/skeleton"

export default function ProductCardSkeleton() {
    return (
        <div className="greenland-product-card grid-variant flex flex-col h-full overflow-hidden">
            {/* Image Skeleton */}
            <div className="greenland-product-image-grid">
                <Skeleton className="h-full w-full rounded-sm" />
            </div>

            {/* Content Skeleton */}
            <div className="flex flex-1 flex-col justify-between px-greenland-lg pb-greenland pt-greenland">
                {/* Title Lines */}
                <div className="space-y-1">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                </div>

                {/* Rating Skeleton */}
                <div className="flex items-center gap-1 mt-1">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-3 w-8" />
                </div>

                {/* Price Skeleton */}
                <div className="mt-1">
                    <Skeleton className="h-6 w-24" />
                    <Skeleton className="h-3 w-16 mt-1" />
                </div>

                {/* Stock Status Skeleton */}
                <Skeleton className="h-3 w-20 mt-auto" />

                {/* Button Skeleton */}
                <Skeleton className="h-8 w-full rounded-full mt-greenland-sm" />
            </div>
        </div>
    )
}

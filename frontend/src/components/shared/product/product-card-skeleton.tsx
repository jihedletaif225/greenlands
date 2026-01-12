import { Skeleton } from "@/components/ui/skeleton"

export default function ProductCardSkeleton() {
    return (
        <div className="amazon-product-card flex flex-col h-full overflow-hidden border border-[#d5d9d9] bg-amazon-background rounded-[4px]">
            {/* Image Skeleton */}
            <div className="p-4 bg-[#f7f7f7] flex items-center justify-center aspect-square">
                <Skeleton className="h-40 w-40 rounded-sm" />
            </div>

            {/* Content Skeleton */}
            <div className="p-3 flex flex-col gap-2 flex-1">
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
                <Skeleton className="h-8 w-full rounded-full mt-2" />
            </div>
        </div>
    )
}


import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export default function Loading() {
    return (
        <div>
            {/* Breadcrumb Skeleton */}
            <Skeleton className="h-5 w-64 mb-4" />

            <section>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
                    {/* Image Gallery Skeleton (Left Column) */}
                    <div className="col-span-2">
                        <div className="flex gap-4">
                            {/* Thumbnails */}
                            <div className="flex flex-col gap-2">
                                {[...Array(4)].map((_, i) => (
                                    <Skeleton key={i} className="w-16 h-16 rounded-md" />
                                ))}
                            </div>
                            {/* Main Image */}
                            <Skeleton className="flex-1 aspect-square rounded-md" />
                        </div>
                    </div>

                    {/* Product Info Skeleton (Middle Column) */}
                    <div className="flex w-full flex-col gap-4 md:p-5 col-span-2">
                        <div className="flex flex-col gap-4">
                            {/* Brand/Category Tag */}
                            <Skeleton className="h-6 w-32 rounded-full" />

                            {/* Title */}
                            <div className="space-y-2">
                                <Skeleton className="h-8 w-full" />
                                <Skeleton className="h-8 w-3/4" />
                            </div>

                            <Separator className="bg-gray-200" />

                            {/* Price & Rating */}
                            <div className="flex flex-col gap-2">
                                <Skeleton className="h-10 w-40" />
                                <Skeleton className="h-5 w-32" />
                            </div>
                        </div>

                        {/* Variants */}
                        <div className="space-y-3 mt-4">
                            <Skeleton className="h-6 w-20" />
                            <div className="flex gap-2">
                                {[...Array(3)].map((_, i) => (
                                    <Skeleton key={i} className="h-10 w-24 rounded-md" />
                                ))}
                            </div>
                        </div>

                        <Separator className="bg-gray-200 my-4" />

                        {/* Description Lines */}
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-full" />
                            <Skeleton className="h-5 w-full" />
                            <Skeleton className="h-5 w-4/5" />
                            <Skeleton className="h-5 w-full" />
                        </div>
                    </div>

                    {/* Buy Box Skeleton (Right Column) */}
                    <div>
                        <Card>
                            <CardContent className="p-4 flex flex-col gap-4">
                                <Skeleton className="h-8 w-32" />
                                <Skeleton className="h-6 w-24" />
                                <Skeleton className="h-10 w-full rounded-full" />
                                <Skeleton className="h-10 w-full rounded-full" />
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </section>
        </div>
    );
}

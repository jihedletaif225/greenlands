
// c:\Projects\greenLands\frontend\src\components\products\ProductCardSkeleton.tsx
import React from 'react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton'; // Corrected path

export const ProductCardSkeleton: React.FC = () => {
  return (
    <Card className="overflow-hidden flex flex-col h-full animate-pulse"> {/* Added h-full and animate-pulse */}
      <CardHeader className="p-0 border-b">
        <Skeleton className="aspect-square w-full" />
      </CardHeader>
      <CardContent className="p-4 flex-grow flex flex-col"> {/* Added flex flex-col */}
        <Skeleton className="h-5 w-4/5 mb-2 rounded" /> {/* Title Placeholder */}
        <Skeleton className="h-6 w-1/2 mb-3 rounded" /> {/* Price Placeholder */}
        
        {/* Commission/Badges Placeholder - Pushed to bottom */}
        <div className="space-y-2 mt-auto pt-2">
          <Skeleton className="h-5 w-28 rounded-full" /> {/* Affiliate Enabled Badge Placeholder */}
          <Skeleton className="h-4 w-3/5 rounded" />      {/* Commission Text Placeholder */}
        </div>
      </CardContent>
      <CardFooter className="p-4 border-t flex flex-col sm:flex-row gap-2"> {/* Added border-t and layout classes */}
        {/* Button Placeholders */}
        <Skeleton className="h-9 w-full sm:flex-1 rounded" />   {/* Copy Link Button Placeholder */}
        <Skeleton className="h-9 w-full sm:flex-1 rounded" />   {/* View Product Button Placeholder */}
      </CardFooter>
    </Card>
  );
};

export default ProductCardSkeleton;

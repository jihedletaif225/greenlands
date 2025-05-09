
// src/app/products/[id]/page.tsx
'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import api from '@/utils/axios'; // Your configured Axios instance
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner'; // Your loading component
import { ShoppingCartIcon, ChevronLeftIcon, StarIcon, MinusIcon, PlusIcon, CheckCircleIcon, ImageOffIcon } from 'lucide-react'; // Using Lucide for consistency
import { useCart } from '@/contexts/CartContext';
// Correctly import the types defined in src/types/index.ts
import { Product as ProductDetail, ProductImage } from '@/types/api'; // Renamed Product to ProductDetail for clarity here, or use Product directly
import { Button } from '@/components/ui/button'; // Assuming you have a Button component

// --- Constants ---
const PLACEHOLDER_IMAGE_PATH = '/placeholder-image.png'; // Ensure this image exists in public/images
const CLOUDINARY_HOSTNAME = 'res.cloudinary.com'; // For image URL validation

export default function ProductDetailPage() {
  // --- Hooks ---
  const params = useParams();
  const router = useRouter();
  const { addToCart } = useCart();

  // --- State ---
  // Use the specific ProductDetail type for the product state
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [selectedImageAlt, setSelectedImageAlt] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [addedToCart, setAddedToCart] = useState<boolean>(false); // State for feedback

  // --- Memoized Values ---
  // Derive productId safely from params
  const productId = useMemo(() => {
    const idParam = params?.id;
    // Ensure it's a string and potentially validate if it's a number format if needed
    return typeof idParam === 'string' && idParam.trim() !== '' ? idParam : undefined;
  }, [params]);

  // Format price using Intl API
  const formattedPrice = useMemo(() => {
    if (!product?.price) return '';
    try {
      const priceNum = parseFloat(product.price);
      return isNaN(priceNum) ? 'N/A' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(priceNum); // Using USD, adjust if needed
    } catch { return 'N/A'; }
  }, [product?.price]);

  // --- Callback Hooks ---
  // Helper to validate image URLs
  const isValidImageUrl = useCallback((url: string | null | undefined): url is string => {
    return typeof url === 'string' && url.startsWith('https://') && url.includes(CLOUDINARY_HOSTNAME);
  }, []);

  // Filter valid images from the product data
  const validImages = useMemo(() => {
      // Ensure product and product.images exist and filter based on valid URLs
      return product?.images?.filter(img => isValidImageUrl(img.image_url)).sort((a, b) => a.order - b.order) ?? [];
  }, [product?.images, isValidImageUrl]);

  // Fetch product data from the API
  const fetchProduct = useCallback(async () => {
    if (!productId) {
      setError('Product ID is missing or invalid.');
      setIsLoading(false);
      return;
    }
    console.log(`[FETCH ${productId}] Starting fetch...`);
    setIsLoading(true);
    setError(null);
    setProduct(null);
    setSelectedImageUrl(null);
    setAddedToCart(false); // Reset feedback

    try {
      // Use the specific ProductDetail type for the API response generic
      const response = await api.get<ProductDetail>(`/products/${productId}/`);
      const fetchedProduct = response.data;
      console.log(`[FETCH ${productId}] Raw API Response received.`);

      // Basic validation of fetched data structure
      if (!fetchedProduct || typeof fetchedProduct !== 'object' || !fetchedProduct.id) {
        throw new Error('Invalid product data format received from API.');
      }

      // Ensure images is an array, default to empty if not
      if (!Array.isArray(fetchedProduct.images)) {
         console.warn(`[FETCH ${productId}] API 'images' field is not an array. Received:`, fetchedProduct.images);
         fetchedProduct.images = [];
      }
      // Note: Filtering valid images is now handled by the `validImages` useMemo hook

      console.log(`[FETCH ${productId}] Data seems valid. Setting product state.`);
      setProduct(fetchedProduct); // Set the full ProductDetail state

      // Set the initial selected image using the filtered validImages
      const initialValidImages = fetchedProduct.images?.filter(img => isValidImageUrl(img.image_url)) ?? [];
      if (initialValidImages.length > 0 && initialValidImages[0].image_url) {
        setSelectedImageUrl(initialValidImages[0].image_url);
        setSelectedImageAlt(initialValidImages[0].alt_text || `Image 1 for ${fetchedProduct.title}`);
        console.log(`[FETCH ${productId}] Initial selected image set: ${initialValidImages[0].image_url}`);
      } else {
         console.warn(`[FETCH ${productId}] No valid images found to set initial selection.`);
         setSelectedImageUrl(null);
         setSelectedImageAlt('No image available');
      }

    } catch (err: any) {
      console.error(`[FETCH ${productId}] Failed:`, err);
      let message = 'Could not load product details.';
      if (err.response) {
        message = err.response.status === 404 ? 'Product not found.' : `API Error ${err.response.status}`;
      } else if (err.request) message = 'Network error.';
      else if (err instanceof Error) message = err.message;
      setError(message);
      setProduct(null); // Clear product on error
      setSelectedImageUrl(null);
    } finally {
      setIsLoading(false);
      console.log(`[FETCH ${productId}] Finished. Loading: ${false}`);
    }
  // productId should be stable due to useMemo, isValidImageUrl is stable due to useCallback
  }, [productId, isValidImageUrl]);

  // --- Effect Hooks ---
  // Trigger fetch when productId changes
  useEffect(() => {
    if (productId) {
      fetchProduct();
    } else if (params) {
        // Handle case where params exist but id is missing/invalid early
        setError("Invalid Product ID in URL.");
        setIsLoading(false);
    }
    // Intentionally excluding fetchProduct from dependency array if it causes infinite loops,
    // relying on productId changing to trigger refetch. If fetchProduct itself depended
    // on other changing state/props, it would need to be included.
  }, [productId, params]); // Removed fetchProduct to prevent potential loops if not stable

  // --- Event Handlers ---
  // Handle errors loading images (main or thumbnail)
  const handleImageError = useCallback((event: React.SyntheticEvent<HTMLImageElement, Event>) => {
    const target = event.currentTarget;
    console.error(`[IMAGE ERROR ${productId}] Failed to load image. Attempted URL: ${target.src}`);
    target.onerror = null; // Prevent infinite loops
    target.src = PLACEHOLDER_IMAGE_PATH;
    target.srcset = ""; // Clear srcset as well
    target.alt = 'Image failed to load';
    target.classList.add('opacity-60', 'border-2', 'border-red-500', 'bg-red-50');

    // If the *currently selected* main image fails, update state to reflect placeholder
    if (target.dataset.isMainImage === 'true') {
        setSelectedImageUrl(PLACEHOLDER_IMAGE_PATH); // Use placeholder path
        setSelectedImageAlt('Image failed to load');
    }
  }, [productId]); // productId is stable

  // Handle clicking on a thumbnail image
  const handleThumbnailClick = useCallback((image: ProductImage) => { // Use correct ProductImage type
    // Check URL validity again just in case
    if (image.image_url && isValidImageUrl(image.image_url)) {
        console.log(`[THUMB CLICK ${productId}] Selected: ${image.image_url}`);
        setSelectedImageUrl(image.image_url); // image_url is correct from ProductImage type
        setSelectedImageAlt(image.alt_text || `Image ${image.order ?? image.id} for ${product?.title}`);
    } else {
        console.warn(`[THUMB CLICK ${productId}] Clicked invalid image:`, image);
    }
  }, [productId, product?.title, isValidImageUrl]); // Dependencies for values used inside

  // Handle changing the quantity input
  const handleQuantityChange = useCallback((amount: number) => {
      setQuantity(prev => {
          const newQuantity = prev + amount;
          if (newQuantity < 1) return 1; // Minimum quantity is 1
          // Check against stock (product.stock is now type-safe)
          if (product && product.stock !== null && newQuantity > product.stock) return product.stock; // Maximum is stock
          return newQuantity;
      });
      setAddedToCart(false); // Reset feedback if quantity changes after adding
  }, [product]); // Depends on product state for stock check

  // Handle clicking the "Add to Cart" button
  const handleAddToCart = useCallback(() => {
    if (product) {
      addToCart(product, quantity); // Pass the full ProductDetail object
      setAddedToCart(true); // Set feedback state
      // Automatically remove feedback after a delay
      const timer = setTimeout(() => setAddedToCart(false), 3000); // Hide after 3 seconds
      // Cleanup timer if component unmounts or button is clicked again quickly
      return () => clearTimeout(timer);
    } else {
      console.error("Cannot add to cart: Product data not loaded.");
      // Optionally show an error toast/notification
    }
  }, [product, quantity, addToCart]); // Depends on product, quantity, and addToCart function

  // --- Render Logic ---

  // Loading State
  if (isLoading) {
    return <GlobalLoadingSpinner />;
  }

  // Error State
  if (error) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-semibold text-destructive mb-4">Error Loading Product</h1>
        <p className="text-muted-foreground mb-6">{error}</p>
        <div className="flex justify-center gap-4">
          <Button asChild variant="outline">
            <Link href="/">Go Home</Link>
          </Button>
        {productId && !error.toLowerCase().includes('product id') && (
            <Button onClick={fetchProduct} variant="default">Retry</Button>
        )}
        </div>
      </div>
    );
  }

  // Not Found State (product is null after loading and no error)
  if (!product) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-semibold text-foreground mb-4">Product Not Found</h1>
        <p className="text-muted-foreground mb-6">The product data could not be loaded or does not exist.</p>
        <Button asChild variant="link">
          <Link href="/">Go Home</Link>
        </Button>
      </div>
    );
  }

  // --- Main Product Display ---
  console.log(`[RENDER ${productId}] Rendering product details. Selected Image URL: ${selectedImageUrl}`);
  return (
    <div className="bg-background text-foreground min-h-screen py-8 antialiased">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <div className="mb-4">
          <Button
            onClick={() => router.back()}
            variant="link"
            className="text-sm p-0 h-auto text-primary hover:text-primary/80"
          >
            <ChevronLeftIcon className="mr-1 h-4 w-4" /> Back to results
          </Button>
        </div>

        {/* Main Product Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-8 xl:gap-12">

          {/* --- Column 1: Image Gallery (lg:col-span-4) --- */}
          <div className="lg:col-span-4 flex flex-col md:flex-row lg:flex-col gap-4">
             {/* Thumbnails */}
             {validImages.length > 1 && (
                <div className="flex flex-row md:flex-col lg:flex-row flex-wrap md:flex-nowrap lg:flex-nowrap gap-2 justify-center md:justify-start lg:justify-center order-2 md:order-1 lg:order-1 md:w-20 lg:w-auto">
                    {validImages.map((img) => ( // img is inferred as ProductImage here
                        <button
                            key={img.id}
                            onClick={() => handleThumbnailClick(img)}
                            className={`relative aspect-square w-16 h-16 md:w-full lg:w-16 rounded-md border-2 overflow-hidden focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring transition-all duration-150 ease-in-out ${
                            selectedImageUrl === img.image_url ? 'border-primary' : 'border-border hover:border-primary/50'
                            }`}
                            aria-label={`View image ${img.order ?? img.id}`}
                        >
                            {/* Ensure image_url is checked */}
                            {img.image_url && (
                                <Image
                                    src={img.image_url}
                                    alt={img.alt_text || `Thumbnail ${img.order ?? img.id}`}
                                    fill // `fill` is good here
                                    sizes="64px"
                                    className="object-contain"
                                    onError={handleImageError}
                                    loading="lazy"
                                />
                            )}
                        </button>
                    ))}
                </div>
             )}

            {/* Main Image Viewer */}
            <div className="relative aspect-[4/3] w-full order-1 md:order-2 lg:order-2 border border-border rounded-lg overflow-hidden bg-muted/30 flex items-center justify-center shadow-inner">
              {selectedImageUrl && selectedImageUrl !== PLACEHOLDER_IMAGE_PATH ? (
                <Image
                  key={selectedImageUrl} // Re-mount image when src changes
                  src={selectedImageUrl}
                  alt={selectedImageAlt}
                  fill
                  sizes="(max-width: 768px) 90vw, (max-width: 1024px) 40vw, 30vw"
                  className="object-contain p-1"
                  priority // Load main image eagerly
                  onError={handleImageError}
                  data-is-main-image="true" // Mark for error handling
                  onLoad={(e) => console.log(`[IMAGE OK ${productId}] Main image loaded: ${(e.target as HTMLImageElement).src}`)}
                />
              ) : (
                // Placeholder if no valid image selected or initial image failed
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 text-muted-foreground/70">
                   <ImageOffIcon className="h-16 w-16 mb-3 opacity-50" />
                   <span className="text-sm italic">
                       {validImages.length > 0 ? 'Image failed to load' : 'No image available'}
                   </span>
                </div>
              )}
            </div>
          </div>

          {/* --- Column 2: Product Info (lg:col-span-4) --- */}
          <div className="lg:col-span-4 space-y-4 md:space-y-5">
            {/* Category */}
            {product.category && (
               <Link href={`/products?category__slug=${product.category.slug}`} className="text-sm text-primary hover:text-primary/80 hover:underline font-medium">
                 {product.category.name}
               </Link>
            )}

            {/* Title */}
            <h1 className="text-2xl md:text-3xl font-semibold text-foreground">{product.title}</h1>

            {/* Ratings Placeholder */}
            <div className="flex items-center space-x-2">
               <div className="flex text-yellow-400">
                <StarIcon className="w-5 h-5 fill-current" /><StarIcon className="w-5 h-5 fill-current" /><StarIcon className="w-5 h-5 fill-current" /><StarIcon className="w-5 h-5 fill-current" /><StarIcon className="w-5 h-5 text-muted-foreground/30 fill-current" />
              </div>
              <a href="#reviews" className="text-sm text-primary hover:text-primary/80 hover:underline">(See Reviews)</a>
            </div>

             <hr className="border-border"/>

            {/* Price */}
            <div className="flex items-baseline space-x-2">
                <span className="text-sm text-muted-foreground">Price:</span>
                <span className="text-2xl font-semibold text-destructive">{formattedPrice}</span>
            </div>

            {/* Stock Status - uses product.stock (type-safe) */}
            <div>
              {product.stock && product.stock > 5 ? (
                <p className="text-base font-medium text-green-600 dark:text-green-500">In Stock.</p>
              ) : product.stock && product.stock > 0 ? (
                 <p className="text-base font-medium text-orange-500 dark:text-orange-400">Only {product.stock} left - order soon.</p>
              ) : (
                <p className="text-base font-medium text-destructive">Currently unavailable.</p>
              )}
            </div>

             <hr className="border-border"/>
          </div>

          {/* --- Column 3: Actions (Cart, Buy Now) (lg:col-span-2) --- */}
          <div className="lg:col-span-2">
            <div className="border border-border rounded-lg p-4 space-y-4 shadow-md bg-card">
                {/* Price */}
                <div className="text-xl font-semibold text-destructive">{formattedPrice}</div>

                {/* Delivery Info Placeholder */}
                <div className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Delivery:</span> Get it by <span className="font-semibold text-green-600 dark:text-green-500">[Estimated Date]</span>
                </div>
                <div className="text-xs text-gray-500">Ships from [Your Store Name]</div>
                <div className="text-xs text-gray-500">Sold by [Your Store Name]</div>

                {/* Stock Status */}
                <div>
                  {product.stock > 0 ? (
                    <p className="text-sm font-medium text-green-600 dark:text-green-500">In Stock</p>
                  ) : (
                    <p className="text-sm font-medium text-destructive">Out of Stock</p>
                  )}
                </div>

                {/* Quantity Selector */}
                {product.stock > 0 && (
                    <div className="flex items-center space-x-2">
                        <label htmlFor="quantity-action" className="text-sm font-medium text-foreground">Qty:</label>
                        <div className="inline-flex items-center border border-border rounded-md text-sm bg-background shadow-sm">
                            <Button onClick={() => handleQuantityChange(-1)} disabled={quantity <= 1} variant="outline" size="icon" className="rounded-r-none h-8 w-8" aria-label="Decrease quantity"><MinusIcon className="w-4 h-4"/></Button>
                            <input
                                id="quantity-action"
                                type="number"
                                value={quantity}
                                onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    // Basic validation within input handler
                                    if (!isNaN(val)) {
                                        if (val < 1) setQuantity(1);
                                        else if (product && product.stock !== null && val > product.stock) setQuantity(product.stock);
                                        else setQuantity(val);
                                    } else if (e.target.value === '') {
                                        setQuantity(1); // Default to 1 if input is cleared
                                    }
                                    setAddedToCart(false); // Reset feedback on manual quantity change
                                }}
                                min={1}
                                max={product.stock ?? undefined} // Use product.stock (type-safe)
                                className="w-10 h-8 text-center border-y border-border focus:outline-none focus:ring-1 focus:ring-ring focus:border-ring bg-background text-foreground"
                                aria-label="Product quantity"
                            />
                            <Button onClick={() => handleQuantityChange(1)} disabled={product.stock !== null && quantity >= product.stock} variant="outline" size="icon" className="rounded-l-none h-8 w-8" aria-label="Increase quantity"><PlusIcon className="w-4 h-4"/></Button>
                        </div>
                    </div>
                )}

                {/* Add to Cart Button & Feedback */}
                <div className="pt-2 space-y-3">
                  <button
                    disabled={!product.stock || product.stock <= 0 || addedToCart}
                    className={`w-full inline-flex items-center justify-center px-4 py-2.5 border border-transparent rounded-md shadow-sm text-sm font-medium transition duration-150 ease-in-out ${
                        addedToCart
                            ? 'bg-green-500 text-white cursor-default hover:bg-green-500' // Using a solid green for success
                            : !product.stock || product.stock <= 0
                                ? 'bg-muted text-muted-foreground cursor-not-allowed'
                                : 'bg-accent text-accent-foreground hover:bg-accent/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent' // Using accent color
                    }`}
                    onClick={handleAddToCart}
                  >
                    {addedToCart ? (
                        <> <CheckCircleIcon className="mr-2 h-5 w-5" /> Added to Cart </>
                    ) : (
                        <> <ShoppingCartIcon className="mr-2 h-5 w-5" /> Add to Cart </>
                    )}
                  </button>

                  {/* Buy Now Button (Placeholder) */}
                   <button
                    disabled={!product.stock || product.stock <= 0}
                    className="w-full inline-flex items-center justify-center px-4 py-2.5 border border-transparent rounded-md shadow-sm text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-60 disabled:cursor-not-allowed transition duration-150 ease-in-out"
                    // onClick={handleBuyNow} // TODO: Implement Buy Now logic (e.g., direct to checkout)
                  >
                    Buy Now
                  </button>
                </div>

                 {/* Secure Transaction Placeholder */}
                 <div className="flex items-center text-xs text-muted-foreground pt-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                    Secure transaction
                 </div>
            </div>
          </div>
        </div>

        {/* --- Description Section --- */}
        <div className="mt-10 lg:mt-16 border-t border-border pt-10">
          <h2 className="text-xl font-semibold text-foreground mb-4">Product Description</h2>
          {/* Use product.description (type-safe) */}
          <div
            className="prose prose-sm sm:prose lg:prose-lg max-w-none text-muted-foreground dark:prose-invert" // Added dark:prose-invert
            dangerouslySetInnerHTML={{ __html: product.description || '<p>No description provided.</p>' }}
          />
        </div>

        {/* --- Reviews Section Placeholder --- */}
        <div id="reviews" className="mt-10 lg:mt-16 border-t border-border pt-10">
            <h2 className="text-xl font-semibold text-foreground mb-4">Customer Reviews</h2>
            <p className="text-muted-foreground italic">Reviews will be displayed here.</p>
            {/* TODO: Add review display logic here */}
        </div>

      </div>
    </div>
  );
}

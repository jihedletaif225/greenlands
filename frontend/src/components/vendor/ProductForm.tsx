
// src/components/vendor/ProductForm.tsx
'use client';

import React, { useState, useEffect, useCallback, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { clientApi as api } from '@/lib/api/client';
import axios, { AxiosError } from 'axios';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
    X, AlertCircle, Upload, Info, Receipt, Ruler, Image as ImageIcon, Tag, Check, Loader2
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/components/ui/tabs';
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

// --- Constants ---
const MAX_IMAGES = 4;
const MAX_FILE_SIZE_MB = 2;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const CATEGORIES_ENDPOINT = '/categories/';
const BRANDS_ENDPOINT = '/brands/';
const PRODUCTS_ENDPOINT = '/products/';

// --- Interfaces ---
interface Category { id: number; name: string; }
interface Brand { id: number; name: string; }
interface ImagePreview { id?: number; url: string; file?: File; isNew: boolean; }

interface ProductApiResponseData {
    id: number;
    title: string;
    description: string;
    sku: string | null;
    price: string;
    sale_price: string | null;
    stock: number;
    category: Category | null;
    brand: Brand | null;
    is_active: boolean;
    weight: string | null;
    length: string | null;
    width: string | null;
    height: string | null;
    tags: string[];
    images?: { id: number; image_url: string; alt_text?: string; order: number }[];
}

// --- Zod Schema ---
const productSchema = z.object({
    title: z.string().min(1, 'Title is required'),
    description: z.string().optional(),
    sku: z.string().max(100, 'SKU cannot exceed 100 characters').optional(),
    price: z.coerce.number().min(0, 'Price must be positive'),
    sale_price: z.coerce.number().min(0).optional().nullable(),
    stock: z.coerce.number().int().min(0, 'Stock must be a positive integer'),
    category_id: z.string().optional().nullable(),
    brand_id: z.string().optional().nullable(),
    is_active: z.boolean().default(true),
    weight: z.coerce.number().min(0).optional().nullable(),
    length: z.coerce.number().min(0).optional().nullable(),
    width: z.coerce.number().min(0).optional().nullable(),
    height: z.coerce.number().min(0).optional().nullable(),
    tags: z.string().optional(), // We'll handle tags as comma-separated string in UI for simplicity, or custom input
});

type ProductFormValues = z.infer<typeof productSchema>;

interface ProductFormProps {
    mode: 'add' | 'edit';
    productId?: string;
    initialData?: ProductApiResponseData;
}

export default function ProductForm({ mode, productId, initialData }: ProductFormProps) {
    const router = useRouter();
    const isEditMode = mode === 'edit';

    // --- State ---
    const [categories, setCategories] = useState<Category[]>([]);
    const [brands, setBrands] = useState<Brand[]>([]);
    const [imagePreviews, setImagePreviews] = useState<ImagePreview[]>([]);
    const [newFiles, setNewFiles] = useState<File[]>([]);
    const [imagesToDelete, setImagesToDelete] = useState<number[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isFetchingRelatedData, setIsFetchingRelatedData] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<string>('general');

    const form = useForm({
        resolver: zodResolver(productSchema),
        defaultValues: {
            title: '',
            description: '',
            sku: '',
            price: 0,
            sale_price: null,
            stock: 0,
            category_id: null,
            brand_id: null,
            is_active: true,
            weight: null,
            length: null,
            width: null,
            height: null,
            tags: '',
        },
    });

    // --- Data Population ---
    const populateFormData = useCallback((productData: ProductApiResponseData) => {
        form.reset({
            title: productData.title || '',
            description: productData.description || '',
            sku: productData.sku || '',
            price: productData.price ? parseFloat(productData.price) : 0,
            sale_price: productData.sale_price ? parseFloat(productData.sale_price) : null,
            stock: productData.stock ?? 0,
            category_id: productData.category?.id?.toString() || null,
            brand_id: productData.brand?.id?.toString() || null,
            is_active: productData.is_active ?? true,
            weight: productData.weight ? parseFloat(productData.weight) : null,
            length: productData.length ? parseFloat(productData.length) : null,
            width: productData.width ? parseFloat(productData.width) : null,
            height: productData.height ? parseFloat(productData.height) : null,
            tags: productData.tags ? productData.tags.join(', ') : '',
        });

        const existingImages = (productData.images || []).map((img) => ({
            id: img.id,
            url: img.image_url,
            isNew: false,
        }));
        setImagePreviews(existingImages);
        setNewFiles([]);
        setImagesToDelete([]);
        setError(null);
    }, [form]);

    // --- Effects ---
    useEffect(() => {
        const fetchRelatedData = async () => {
            setIsFetchingRelatedData(true);
            try {
                const [catResponse, brandResponse] = await Promise.all([
                    api.get<Category[]>(CATEGORIES_ENDPOINT),
                    api.get<Brand[]>(BRANDS_ENDPOINT)
                ]);
                setCategories(catResponse.data || []);
                setBrands(brandResponse.data || []);
            } catch (err) {
                console.error("Failed to fetch categories or brands:", err);
                setError("Could not load categories or brands. Please try refreshing.");
            } finally {
                setIsFetchingRelatedData(false);
            }
        };
        fetchRelatedData();
    }, []);

    const fetchProductData = useCallback(async (id: string) => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await api.get<ProductApiResponseData>(`/vendors/my/products/${id}/`);
            populateFormData(response.data);
        } catch (err: unknown) {
            console.error("Failed to fetch product data:", err);
            let errorMessage = "Could not load product data.";
            if (axios.isAxiosError(err)) {
                const axiosError = err as AxiosError<{ detail?: string }>;
                errorMessage = axiosError.response?.data?.detail || errorMessage;
            }
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, [populateFormData]);

    useEffect(() => {
        if (isEditMode) {
            if (initialData) {
                populateFormData(initialData);
                setIsLoading(false);
                setIsFetchingRelatedData(false);
            } else if (productId) {
                fetchProductData(productId);
            } else {
                setError("Product ID is missing for editing.");
                setIsLoading(false);
                setIsFetchingRelatedData(false);
            }
        } else {
            form.reset({
                title: '', description: '', sku: '', price: 0, sale_price: null, stock: 0,
                category_id: null, brand_id: null, is_active: true, weight: null,
                length: null, width: null, height: null, tags: ''
            });
            setImagePreviews([]);
            setNewFiles([]);
            setImagesToDelete([]);
            setError(null);
            setIsLoading(false);
        }
    }, [mode, productId, isEditMode, initialData, populateFormData, fetchProductData, form]);

    useEffect(() => {
        return () => {
            imagePreviews.forEach(preview => {
                if (preview.isNew && preview.url.startsWith('blob:')) {
                    URL.revokeObjectURL(preview.url);
                }
            });
        };
    }, [imagePreviews]);

    // --- Image Handling ---
    const handleFileChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = event.target.files;
        if (!selectedFiles || selectedFiles.length === 0) return;

        setError(null);
        const filesArray = Array.from(selectedFiles);

        const currentTotalImageCount = imagePreviews.length;
        const potentialTotalCount = currentTotalImageCount + filesArray.length;

        if (potentialTotalCount > MAX_IMAGES) {
            toast.error(`Cannot exceed ${MAX_IMAGES} images (Current: ${currentTotalImageCount}).`);
            return;
        }

        const oversizedFiles = filesArray.filter(file => file.size > MAX_FILE_SIZE_BYTES);
        if (oversizedFiles.length > 0) {
            const filenames = oversizedFiles.map(f => f.name).join(', ');
            toast.error(`File(s) too large: ${filenames}. Max size is ${MAX_FILE_SIZE_MB}MB.`);
            return;
        }

        const currentNewFileNames = new Set(newFiles.map(f => f.name));
        const filesToAdd = filesArray.filter(file => !currentNewFileNames.has(file.name));

        if (filesToAdd.length === 0 && filesArray.length > 0) {
            toast.info(`Selected file(s) already added.`);
            return;
        }
        if (filesToAdd.length === 0) return;

        setNewFiles(prev => [...prev, ...filesToAdd]);

        const additionalPreviews = filesToAdd.map(file => ({
            url: URL.createObjectURL(file),
            file: file,
            isNew: true,
        }));

        setImagePreviews(prev => [...prev, ...additionalPreviews]);

        // Reset input
        event.target.value = '';

    }, [imagePreviews.length, newFiles]);

    const handleRemoveImage = useCallback((indexToRemove: number) => {
        const imageToRemove = imagePreviews[indexToRemove];
        if (!imageToRemove) return;

        if (!imageToRemove.isNew && imageToRemove.id) {
            if (!imagesToDelete.includes(imageToRemove.id)) {
                setImagesToDelete(prev => [...prev, imageToRemove.id!]);
            }
        }

        if (imageToRemove.isNew && imageToRemove.url.startsWith('blob:')) {
            URL.revokeObjectURL(imageToRemove.url);
        }

        setImagePreviews(prev => prev.filter((_, index) => index !== indexToRemove));

        if (imageToRemove.isNew && imageToRemove.file) {
            setNewFiles(prev => prev.filter(file => file !== imageToRemove.file));
        }
    }, [imagePreviews, imagesToDelete]);

    // --- Submission ---
    const onSubmit = async (values: ProductFormValues) => {
        setError(null);
        setIsLoading(true);

        const submissionData = new FormData();

        submissionData.append('title', values.title);
        submissionData.append('description', values.description || '');
        submissionData.append('price', values.price.toString());
        submissionData.append('stock', values.stock.toString());
        submissionData.append('is_active', values.is_active.toString());
        if (values.sku) submissionData.append('sku', values.sku);
        if (values.sale_price !== null && values.sale_price !== undefined) submissionData.append('sale_price', values.sale_price.toString());
        if (values.weight !== null && values.weight !== undefined) submissionData.append('weight', values.weight.toString());
        if (values.length !== null && values.length !== undefined) submissionData.append('length', values.length.toString());
        if (values.width !== null && values.width !== undefined) submissionData.append('width', values.width.toString());
        if (values.height !== null && values.height !== undefined) submissionData.append('height', values.height.toString());
        if (values.category_id) submissionData.append('category_id', values.category_id);
        if (values.brand_id) submissionData.append('brand_id', values.brand_id);

        // Handle tags
        if (values.tags) {
            const tagsArray = values.tags.split(',').map(t => t.trim()).filter(t => t);
            tagsArray.forEach(tag => submissionData.append('tags', tag));
        }

        newFiles.forEach((file) => submissionData.append('new_images', file, file.name));

        if (isEditMode && imagesToDelete.length > 0) {
            imagesToDelete.forEach(id => submissionData.append('deleted_image_ids', id.toString()));
        }

        const endpoint = isEditMode ? `/vendors/my/products/${productId}/` : PRODUCTS_ENDPOINT;
        const httpMethod = isEditMode ? 'put' : 'post';

        try {
            await api({ method: httpMethod, url: endpoint, data: submissionData, headers: { 'Content-Type': 'multipart/form-data' } });

            toast.success(`Product ${isEditMode ? 'Updated' : 'Created'}`, {
                description: `"${values.title}" has been successfully ${isEditMode ? 'updated' : 'saved'}.`,
            });

            if (isEditMode && productId) {
                setNewFiles([]);
                setImagesToDelete([]);
                await fetchProductData(productId);
            } else {
                router.push('/account/vendor');
            }

        } catch (err: any) {
            console.error('API Error:', err.response?.data || err.message);
            const errorData = err.response?.data;
            const generalError = errorData?.detail || `Failed to ${isEditMode ? 'update' : 'create'} product.`;

            setError(generalError);
            toast.error(`Error ${isEditMode ? 'Updating' : 'Creating'} Product`, {
                description: generalError,
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="relative">
            {isLoading && (
                <div className="absolute inset-0 bg-background/50 z-50 flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            )}

            {error && (
                <Alert variant="destructive" className="mb-6">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>
                        {error}
                        <button onClick={() => setError(null)} className="ml-2 underline hover:no-underline text-xs">Dismiss</button>
                    </AlertDescription>
                </Alert>
            )}

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                        <TabsList className="grid w-full grid-cols-5">
                            <TabsTrigger value="general">
                                <Info className="w-4 h-4 mr-2" /> General
                            </TabsTrigger>
                            <TabsTrigger value="pricing">
                                <Receipt className="w-4 h-4 mr-2" /> Pricing
                            </TabsTrigger>
                            <TabsTrigger value="shipping">
                                <Ruler className="w-4 h-4 mr-2" /> Shipping
                            </TabsTrigger>
                            <TabsTrigger value="images">
                                <ImageIcon className="w-4 h-4 mr-2" /> Images
                            </TabsTrigger>
                            <TabsTrigger value="tags">
                                <Tag className="w-4 h-4 mr-2" /> Tags
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="general" className="space-y-4 mt-4">
                            <FormField
                                control={form.control}
                                name="title"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Product Title</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Enter product title" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="sku"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>SKU</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., TSHIRT-RED-L" {...field} />
                                        </FormControl>
                                        <FormDescription>Unique code for inventory.</FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="description"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Description</FormLabel>
                                        <FormControl>
                                            <Textarea placeholder="Detailed product description" className="min-h-[100px]" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="category_id"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Category</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value || undefined} value={field.value || undefined}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select category" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {categories.map((cat) => (
                                                        <SelectItem key={cat.id} value={cat.id.toString()}>
                                                            {cat.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="brand_id"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Brand</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value || undefined} value={field.value || undefined}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select brand (optional)" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {brands.map((brand) => (
                                                        <SelectItem key={brand.id} value={brand.id.toString()}>
                                                            {brand.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <FormField
                                control={form.control}
                                name="is_active"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                        <div className="space-y-0.5">
                                            <FormLabel className="text-base">Product is Active</FormLabel>
                                            <FormDescription>
                                                Visible in store
                                            </FormDescription>
                                        </div>
                                        <FormControl>
                                            <Switch
                                                checked={field.value}
                                                onCheckedChange={field.onChange}
                                            />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />
                        </TabsContent>

                        <TabsContent value="pricing" className="space-y-4 mt-4">
                            <FormField
                                control={form.control}
                                name="price"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Regular Price ($)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.01" min="0" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="sale_price"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Sale Price ($) (Optional)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.01" min="0" {...field} value={field.value ?? ''} onChange={field.onChange} />
                                        </FormControl>
                                        <FormDescription>Overrides regular price if set.</FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="stock"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Stock Quantity</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="1" min="0" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </TabsContent>

                        <TabsContent value="shipping" className="space-y-4 mt-4">
                            <FormDescription>Dimensions and weight for shipping calculations (optional).</FormDescription>
                            <FormField
                                control={form.control}
                                name="weight"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Weight (kg)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.1" min="0" {...field} value={field.value ?? ''} onChange={field.onChange} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="length"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Length (cm)</FormLabel>
                                            <FormControl>
                                                <Input type="number" step="1" min="0" {...field} value={field.value ?? ''} onChange={field.onChange} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="width"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Width (cm)</FormLabel>
                                            <FormControl>
                                                <Input type="number" step="1" min="0" {...field} value={field.value ?? ''} onChange={field.onChange} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="height"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Height (cm)</FormLabel>
                                            <FormControl>
                                                <Input type="number" step="1" min="0" {...field} value={field.value ?? ''} onChange={field.onChange} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </TabsContent>

                        <TabsContent value="images" className="space-y-4 mt-4">
                            <div className="space-y-2">
                                <FormLabel>Product Images</FormLabel>
                                <div className="flex items-center gap-4">
                                    <Input
                                        type="file"
                                        multiple
                                        accept="image/png,image/jpeg,image/webp,image/gif"
                                        onChange={handleFileChange}
                                        className="cursor-pointer"
                                    />
                                </div>
                                <FormDescription>
                                    Upload up to {MAX_IMAGES} images (max {MAX_FILE_SIZE_MB}MB each). First is primary.
                                </FormDescription>
                            </div>

                            <div className="mt-4">
                                <h4 className="text-sm font-medium mb-2">Image Previews:</h4>
                                {imagePreviews.length === 0 && (
                                    <div className="border border-dashed rounded-md p-8 text-center text-muted-foreground">
                                        No images.
                                    </div>
                                )}
                                {imagePreviews.length > 0 && (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                        {imagePreviews.map((preview, index) => {
                                            const isMarkedForDeletion = !preview.isNew && imagesToDelete.includes(preview.id!);
                                            const isPrimary = index === 0;
                                            return (
                                                <div
                                                    key={preview.id || `new-${index}-${preview.file?.name}`}
                                                    className={`relative aspect-square rounded-md overflow-hidden border ${isPrimary ? 'border-primary border-2' : 'border-border'} ${isMarkedForDeletion ? 'opacity-50' : ''}`}
                                                >
                                                    <img
                                                        src={preview.url}
                                                        alt={preview.isNew ? `New image ${index + 1}` : `Existing image ${index + 1}`}
                                                        className="object-cover w-full h-full"
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="destructive"
                                                        size="icon"
                                                        className="absolute top-1 right-1 h-6 w-6"
                                                        onClick={() => handleRemoveImage(index)}
                                                        title="Remove image"
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </Button>
                                                    {isMarkedForDeletion && <Badge variant="destructive" className="absolute bottom-1 left-1 text-[10px] px-1 h-5">To Delete</Badge>}
                                                    {preview.isNew && !isMarkedForDeletion && <Badge variant="default" className="absolute bottom-1 left-1 text-[10px] px-1 h-5 bg-green-600 hover:bg-green-700">New</Badge>}
                                                    {!preview.isNew && !isMarkedForDeletion && <Badge variant="secondary" className="absolute bottom-1 left-1 text-[10px] px-1 h-5">Existing</Badge>}
                                                    {isPrimary && <Badge className="absolute top-1 left-1 text-[10px] px-1 h-5">Primary</Badge>}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </TabsContent>

                        <TabsContent value="tags" className="space-y-4 mt-4">
                            <FormField
                                control={form.control}
                                name="tags"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tags</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Enter tags separated by commas (e.g., cotton, summer)" {...field} />
                                        </FormControl>
                                        <FormDescription>Keywords for product discovery.</FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </TabsContent>
                    </Tabs>

                    <div className="flex justify-end gap-4">
                        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {isEditMode ? 'Update Product' : 'Create Product'}
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}

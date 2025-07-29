
// src/components/vendor/ProductForm.tsx
'use client';

import React, { useState, useEffect, useCallback, ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/utils/axios'; // Your configured Axios instance
import axios, { AxiosError } from 'axios';
import { notifications } from '@mantine/notifications'; // For success/error messages
import {
    TextInput,
    Textarea,
    NumberInput,
    Select,
    Button,
    Group,
    LoadingOverlay,
    Alert,
    SimpleGrid,
    Image,
    ActionIcon,
    Text,
    FileInput,
    Box,
    Switch,
    Stack,
    Tabs,
    TagsInput,
    AspectRatio,
    Badge,
} from '@mantine/core';
import {
    IconX, IconAlertCircle, IconUpload, IconInfoCircle, IconReceipt2, IconRulerMeasure, IconPhoto, IconTag, IconCheck
} from '@tabler/icons-react';

// --- Constants ---
const MAX_IMAGES = 4; // Example limit
const MAX_FILE_SIZE_MB = 2; // Example limit
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
// Consider moving API endpoints to a constants file
const CATEGORIES_ENDPOINT = '/categories/';
const BRANDS_ENDPOINT = '/brands/';
const PRODUCTS_ENDPOINT = '/products/';

// --- Interfaces ---
interface Category { id: number; name: string; }
interface Brand { id: number; name: string; }
interface ImagePreview { id?: number; url: string; file?: File; isNew: boolean; }

// Define a more specific type for product data if possible
// This improves type safety for initialData and API responses
interface ProductApiResponseData {
    id: number;
    title: string;
    description: string;
    sku: string | null;
    price: string; // API might return decimals as strings
    sale_price: string | null;
    stock: number;
    category: Category | null;
    brand: Brand | null;
    is_active: boolean;
    weight: string | null;
    length: string | null;
    width: string | null;
    height: string | null;
    tags: string[]; // Expecting array of strings from TaggitSerializerField
    images?: { id: number; image_url: string; alt_text?: string; order: number }[];
    // Add other fields returned by the API if needed
}


// Form Data State Interface
interface ProductFormData {
    title: string;
    description: string;
    sku: string;
    price: number | '';
    sale_price: number | '' | null;
    stock: number | '';
    category_id: string | null;
    brand_id: string | null;
    is_active: boolean;
    weight: number | '' | null;
    length: number | '' | null;
    width: number | '' | null;
    height: number | '' | null;
    tags: string[];
}

// Type for Form Errors
type ProductFormErrors = Partial<Record<keyof ProductFormData | 'images', string>>;

interface ProductFormProps {
    mode: 'add' | 'edit';
    productId?: string;
    initialData?: ProductApiResponseData; // Use the specific type
}

export default function ProductForm({ mode, productId, initialData }: ProductFormProps) {
    const router = useRouter();
    const isEditMode = mode === 'edit';

    // --- State ---
    const [formData, setFormData] = useState<ProductFormData>({
        title: '', description: '', sku: '', price: '', sale_price: null, stock: '',
        category_id: null, brand_id: null, is_active: true, weight: null,
        length: null, width: null, height: null, tags: []
    });
    const [categories, setCategories] = useState<Category[]>([]);
    const [brands, setBrands] = useState<Brand[]>([]);
    const [imagePreviews, setImagePreviews] = useState<ImagePreview[]>([]);
    const [newFiles, setNewFiles] = useState<File[]>([]); // Tracks files selected but not yet submitted
    const [imagesToDelete, setImagesToDelete] = useState<number[]>([]); // Tracks IDs of existing images marked for deletion
    const [isLoading, setIsLoading] = useState(false); // For submission loading
    const [isFetchingRelatedData, setIsFetchingRelatedData] = useState(true); // For initial categories/brands loading
    const [error, setError] = useState<string | null>(null); // General form error message
    const [formErrors, setFormErrors] = useState<ProductFormErrors>({}); // Field-specific errors
    const [activeTab, setActiveTab] = useState<string | null>('general'); // Controls active form tab

    // --- Data Population Logic ---
    // Wrapped in useCallback to be stable for useEffect dependency
    const populateFormData = useCallback((productData: ProductApiResponseData) => {
        setFormData({
            title: productData.title || '',
            description: productData.description || '',
            sku: productData.sku || '',
            price: productData.price ? parseFloat(productData.price) : '',
            sale_price: productData.sale_price ? parseFloat(productData.sale_price) : null,
            stock: productData.stock ?? '',
            category_id: productData.category?.id?.toString() || null,
            brand_id: productData.brand?.id?.toString() || null,
            is_active: productData.is_active ?? true,
            weight: productData.weight ? parseFloat(productData.weight) : null,
            length: productData.length ? parseFloat(productData.length) : null,
            width: productData.width ? parseFloat(productData.width) : null,
            height: productData.height ? parseFloat(productData.height) : null,
            tags: productData.tags || [],
        });

        const existingImages = (productData.images || []).map((img) => ({
            id: img.id,
            url: img.image_url, // Ensure backend provides image_url via serializer
            isNew: false,
        }));
        setImagePreviews(existingImages);
        // Reset temporary states after populating
        setNewFiles([]);
        setImagesToDelete([]);
        setFormErrors({}); // Clear errors when repopulating
        setError(null);
    }, []); // Dependencies: setFormData, setImagePreviews etc. are stable

    // --- Effects ---

    // Fetch Categories and Brands on component mount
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
    }, []); // Runs only once on mount

    // Function to fetch product data (used in edit mode)
    const fetchProductData = useCallback(async (id: string) => {
        setIsLoading(true); // Use main loading indicator for this fetch
        setError(null);
        try {
            // Use vendor-specific endpoint that accepts ID lookup
            const response = await api.get<ProductApiResponseData>(`/vendors/my/products/${id}/`);
            populateFormData(response.data);
        } catch (err: unknown) {
            console.error("Failed to fetch product data:", err);
            let errorMessage = "Could not load product data.";
            
            if (axios.isAxiosError(err)) {
                const axiosError = err as AxiosError<{detail?: string}>;
                errorMessage = axiosError.response?.data?.detail || errorMessage;
            }
            
            setError(errorMessage);
            // Consider redirecting back or disabling form on critical fetch error
        } finally {
            setIsLoading(false);
        }
    }, [populateFormData]); // Depends on populateFormData

    // Populate or Reset Form based on mode/props
    useEffect(() => {
        if (isEditMode) {
            if (initialData) {
                populateFormData(initialData);
                setIsLoading(false); // Ensure loading is off if using initialData
                setIsFetchingRelatedData(false); // Assume related data isn't needed if initialData is present
            } else if (productId) {
                fetchProductData(productId); // Fetch if no initialData but productId exists
            } else {
                 // Handle case where it's edit mode but no ID/initialData (shouldn't happen with routing)
                 setError("Product ID is missing for editing.");
                 setIsLoading(false);
                 setIsFetchingRelatedData(false);
            }
        } else {
            // Reset form for 'add' mode
            setFormData({
                title: '', description: '', sku: '', price: '', sale_price: null, stock: '',
                category_id: null, brand_id: null, is_active: true, weight: null,
                length: null, width: null, height: null, tags: []
            });
            setImagePreviews([]);
            setNewFiles([]);
            setImagesToDelete([]);
            setFormErrors({});
            setError(null);
            setIsLoading(false); // Ensure loading is off for add mode
            // isFetchingRelatedData is handled by its own effect
        }
    }, [mode, productId, isEditMode, initialData, populateFormData, fetchProductData]); // Dependencies

    // Cleanup object URLs when component unmounts or previews change
    useEffect(() => {
        return () => {
            imagePreviews.forEach(preview => {
                if (preview.isNew && preview.url.startsWith('blob:')) {
                    URL.revokeObjectURL(preview.url);
                }
            });
        };
    }, [imagePreviews]);

    // --- Handlers ---

    const handleInputChange = useCallback((event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = event.currentTarget;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (formErrors[name as keyof ProductFormData]) {
            setFormErrors(prev => ({ ...prev, [name]: undefined }));
        }
    }, [formErrors]);

    const handleNumberChange = useCallback((name: keyof ProductFormData) => (value: number | string) => {
        const processedValue = value === '' ? null : typeof value === 'string' ? parseFloat(value) : value;
        // Prevent NaN issues if parseFloat fails unexpectedly, default to null
        const finalValue = (typeof processedValue === 'number' && !isNaN(processedValue)) ? processedValue : null;
        setFormData(prev => ({ ...prev, [name]: finalValue }));
         if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: undefined }));
        }
    }, [formErrors]);

    const handleSelectChange = useCallback((name: keyof ProductFormData) => (value: string | null) => {
        setFormData(prev => ({ ...prev, [name]: value }));
        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: undefined }));
        }
    }, [formErrors]);

    const handleSwitchChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = event.currentTarget;
        setFormData(prev => ({ ...prev, [name]: checked }));
        if (formErrors[name as keyof ProductFormData]) {
            setFormErrors(prev => ({ ...prev, [name]: undefined }));
        }
    }, [formErrors]);

    const handleTagsChange = useCallback((value: string[]) => {
        setFormData(prev => ({ ...prev, tags: value }));
        if (formErrors.tags) {
            setFormErrors(prev => ({ ...prev, tags: undefined }));
        }
    }, [formErrors]);

    // --- Image Handling ---

    const handleFileChange = useCallback((selectedFiles: File[]) => {
        if (!selectedFiles || selectedFiles.length === 0) return;

        setError(null); // Clear general errors on new file interaction
        setFormErrors(prev => ({ ...prev, images: undefined })); // Clear previous image errors

        const currentTotalImageCount = imagePreviews.length;
        const potentialTotalCount = currentTotalImageCount + selectedFiles.length;

        if (potentialTotalCount > MAX_IMAGES) {
            setFormErrors(prev => ({ ...prev, images: `Cannot exceed ${MAX_IMAGES} images (Current: ${currentTotalImageCount}).` }));
            return;
        }

        const oversizedFiles = selectedFiles.filter(file => file.size > MAX_FILE_SIZE_BYTES);
        if (oversizedFiles.length > 0) {
            const filenames = oversizedFiles.map(f => f.name).join(', ');
            setFormErrors(prev => ({ ...prev, images: `File(s) too large: ${filenames}. Max size is ${MAX_FILE_SIZE_MB}MB.` }));
            return;
        }

        // Prevent adding exact duplicates already staged in `newFiles`
        const currentNewFileNames = new Set(newFiles.map(f => f.name));
        const filesToAdd = selectedFiles.filter(file => !currentNewFileNames.has(file.name));

        if (filesToAdd.length === 0 && selectedFiles.length > 0) {
             setFormErrors(prev => ({ ...prev, images: `Selected file(s) already added.` }));
             return;
        }
        if (filesToAdd.length === 0) return; // Nothing new to add

        setNewFiles(prev => [...prev, ...filesToAdd]);

        const additionalPreviews = filesToAdd.map(file => ({
            url: URL.createObjectURL(file),
            file: file,
            isNew: true,
        }));

        setImagePreviews(prev => [...prev, ...additionalPreviews]);

    }, [imagePreviews.length, newFiles]); // Dependencies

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
    }, [imagePreviews, imagesToDelete]); // Dependencies

    // --- Validation ---
    const validateForm = (): boolean => {
        const errors: ProductFormErrors = {};
        if (!formData.title.trim()) errors.title = 'Title is required';
        if (formData.sku && formData.sku.length > 100) errors.sku = 'SKU cannot exceed 100 characters';

        if (formData.price === '' || (typeof formData.price === 'number' && formData.price < 0)) {
             errors.price = 'Valid price is required';
        }
        if (typeof formData.sale_price === 'number') {
            if (formData.sale_price < 0) errors.sale_price = 'Sale price cannot be negative';
            if (typeof formData.price === 'number' && formData.sale_price >= formData.price) {
                errors.sale_price = 'Sale price must be less than the regular price';
            }
        }
        if (formData.stock === '' || (typeof formData.stock === 'number' && (formData.stock < 0 || !Number.isInteger(formData.stock)))) {
             errors.stock = 'Valid integer stock is required';
        }
        if (typeof formData.weight === 'number' && formData.weight < 0) errors.weight = 'Weight cannot be negative';
        if (typeof formData.length === 'number' && formData.length <= 0) errors.length = 'Length must be positive';
        if (typeof formData.width === 'number' && formData.width <= 0) errors.width = 'Width must be positive';
        if (typeof formData.height === 'number' && formData.height <= 0) errors.height = 'Height must be positive';

        // Example: Require at least one image
        // if (imagePreviews.length === 0) errors.images = 'At least one image is required.';

        setFormErrors(errors);
        // Check existing formErrors as well (e.g., for async image validation errors set elsewhere)
        return Object.keys(errors).length === 0 && !formErrors.images;
    };

    // --- Submission ---
    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setError(null); // Clear previous general errors

        if (!validateForm()) {
            setError("Please correct the errors highlighted below.");
            // Find first error and switch tab
            const errorFields = Object.keys(formErrors) as (keyof ProductFormErrors)[];
            const firstErrorField = errorFields.find(field => formErrors[field]);
            if (firstErrorField) {
                if (['title', 'description', 'sku', 'category_id', 'brand_id', 'is_active'].includes(firstErrorField)) setActiveTab('general');
                else if (['price', 'sale_price', 'stock'].includes(firstErrorField)) setActiveTab('pricing');
                else if (['weight', 'length', 'width', 'height'].includes(firstErrorField)) setActiveTab('shipping');
                else if (['images'].includes(firstErrorField)) setActiveTab('images');
                else if (['tags'].includes(firstErrorField)) setActiveTab('tags');
            }
            return;
        }

        setIsLoading(true);
        const submissionData = new FormData();

        // Append all fields from formData
        submissionData.append('title', formData.title);
        submissionData.append('description', formData.description);
        submissionData.append('price', formData.price.toString()); // Ensure price is string
        submissionData.append('stock', formData.stock.toString()); // Ensure stock is string
        submissionData.append('is_active', formData.is_active.toString());
        if (formData.sku) submissionData.append('sku', formData.sku);
        if (formData.sale_price !== null && formData.sale_price !== '') submissionData.append('sale_price', formData.sale_price.toString());
        if (formData.weight !== null && formData.weight !== '') submissionData.append('weight', formData.weight.toString());
        if (formData.length !== null && formData.length !== '') submissionData.append('length', formData.length.toString());
        if (formData.width !== null && formData.width !== '') submissionData.append('width', formData.width.toString());
        if (formData.height !== null && formData.height !== '') submissionData.append('height', formData.height.toString());
        if (formData.category_id) submissionData.append('category_id', formData.category_id);
        if (formData.brand_id) submissionData.append('brand_id', formData.brand_id);
        formData.tags.forEach(tag => submissionData.append('tags', tag));

        // Append new image files
        newFiles.forEach((file) => submissionData.append('new_images', file, file.name));

        // Append IDs of images to delete (for edit mode)
        if (isEditMode && imagesToDelete.length > 0) {
            imagesToDelete.forEach(id => submissionData.append('deleted_image_ids', id.toString()));
        }

        const endpoint = isEditMode ? `/vendors/my/products/${productId}/` : PRODUCTS_ENDPOINT;
        const httpMethod = isEditMode ? 'put' : 'post';

        try {
            await api({ method: httpMethod, url: endpoint, data: submissionData, headers: { 'Content-Type': 'multipart/form-data' } });

            notifications.show({
                title: `Product ${isEditMode ? 'Updated' : 'Created'}`,
                message: `"${formData.title}" has been successfully ${isEditMode ? 'updated' : 'saved'}.`,
                color: 'green', icon: <IconCheck size={18} />, autoClose: 4000,
            });

            if (isEditMode && productId) {
                // Stay on page: Reset temporary states and re-fetch data
                setNewFiles([]);
                setImagesToDelete([]);
                await fetchProductData(productId); // Re-fetch to get latest data and reset previews/state
            } else {
                // Redirect after creating a new product
                 router.push('/account/vendor'); // Navigate to the list page
            }

        } catch (err: unknown) {
            let errorData: any = null;
            let errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
            
            if (axios.isAxiosError(err)) {
                const axiosError = err as AxiosError<any>;
                errorData = axiosError.response?.data;
                console.error('API Error:', errorData || errorMessage);
            } else {
                console.error('API Error:', errorMessage);
            }
            
            const generalError = errorData?.detail || `Failed to ${isEditMode ? 'update' : 'create'} product. Please check the details and try again.`;
            let fieldErrors: ProductFormErrors = {};

            if (errorData && typeof errorData === 'object' && !errorData.detail) {
                fieldErrors = Object.keys(errorData).reduce((acc, key) => {
                    const message = Array.isArray(errorData[key]) ? errorData[key][0] : errorData[key];
                    // Ensure key exists in ProductFormData or 'images' before assigning
                    if (key in formData || key === 'images') {
                         acc[key as keyof ProductFormErrors] = message;
                    } else {
                        // Handle unexpected backend error keys if necessary
                        console.warn(`Unexpected error key from backend: ${key}`);
                    }
                    return acc;
                }, {} as ProductFormErrors);
            }

            if (Object.keys(fieldErrors).length > 0) {
                setError("Please check the errors highlighted below.");
                setFormErrors(prev => ({ ...prev, ...fieldErrors }));
                 const firstErrorField = Object.keys(fieldErrors)[0] as keyof ProductFormErrors;
                 if (firstErrorField) {
                     // Tab switching logic
                     if (['title', 'description', 'sku', 'category_id', 'brand_id', 'is_active'].includes(firstErrorField)) setActiveTab('general');
                     else if (['price', 'sale_price', 'stock'].includes(firstErrorField)) setActiveTab('pricing');
                     else if (['weight', 'length', 'width', 'height'].includes(firstErrorField)) setActiveTab('shipping');
                     else if (['images'].includes(firstErrorField)) setActiveTab('images');
                     else if (['tags'].includes(firstErrorField)) setActiveTab('tags');
                 }
            } else {
                setError(generalError); // Show general error message in Alert
                 notifications.show({ // Also show notification for general errors
                    title: `Error ${isEditMode ? 'Updating' : 'Creating'} Product`,
                    message: generalError, color: 'red', icon: <IconAlertCircle size={18} />,
                });
            }
        } finally {
            setIsLoading(false);
        }
    };

    // --- Render ---
    const categoryOptions = categories.map(cat => ({ value: cat.id.toString(), label: cat.name }));
    const brandOptions = brands.map(brand => ({ value: brand.id.toString(), label: brand.name }));

    return (
        <Box pos="relative">
            <LoadingOverlay visible={isLoading || isFetchingRelatedData} overlayProps={{ radius: "sm", blur: 2 }} />

            {error && (
                <Alert icon={<IconAlertCircle size="1rem" />} title="Error" color="red" withCloseButton onClose={() => setError(null)} mb="md">
                    {error}
                </Alert>
            )}

            <form onSubmit={handleSubmit}>
                <Tabs value={activeTab} onChange={setActiveTab} keepMounted={false}>
                    <Tabs.List grow>
                        <Tabs.Tab value="general" leftSection={<IconInfoCircle size={16} />}>General</Tabs.Tab>
                        <Tabs.Tab value="pricing" leftSection={<IconReceipt2 size={16} />}>Pricing</Tabs.Tab>
                        <Tabs.Tab value="shipping" leftSection={<IconRulerMeasure size={16} />}>Shipping</Tabs.Tab>
                        <Tabs.Tab value="images" leftSection={<IconPhoto size={16} />}>Images</Tabs.Tab>
                        <Tabs.Tab value="tags" leftSection={<IconTag size={16} />}>Tags</Tabs.Tab>
                    </Tabs.List>

                    {/* --- General Info Tab --- */}
                    <Tabs.Panel value="general" pt="lg">
                        <Stack gap="md">
                            <TextInput label="Product Title" placeholder="Enter product title" name="title" value={formData.title} onChange={handleInputChange} required error={formErrors.title} />
                            <TextInput label="SKU" placeholder="e.g., TSHIRT-RED-L" name="sku" value={formData.sku} onChange={handleInputChange} error={formErrors.sku} description="Unique code for inventory." />
                            <Textarea label="Description" placeholder="Detailed product description" name="description" value={formData.description} onChange={handleInputChange} minRows={4} error={formErrors.description} />
                            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                                <Select label="Category" placeholder="Select category" data={categoryOptions} value={formData.category_id} onChange={handleSelectChange('category_id')} clearable searchable error={formErrors.category_id} disabled={isFetchingRelatedData} />
                                <Select label="Brand" placeholder="Select brand (optional)" data={brandOptions} value={formData.brand_id} onChange={handleSelectChange('brand_id')} clearable searchable error={formErrors.brand_id} disabled={isFetchingRelatedData} />
                            </SimpleGrid>
                            <Switch label="Product is Active (visible in store)" name="is_active" checked={formData.is_active} onChange={handleSwitchChange} mt="xs" error={formErrors.is_active} />
                        </Stack>
                    </Tabs.Panel>

                    {/* --- Pricing & Stock Tab --- */}
                    <Tabs.Panel value="pricing" pt="lg">
                        <Stack gap="md">
                            <NumberInput label="Regular Price ($)" placeholder="19.99" name="price" value={formData.price} onChange={handleNumberChange('price')} required decimalScale={2} step={0.01} min={0} error={formErrors.price} />
                            <NumberInput label="Sale Price ($) (Optional)" placeholder="14.99" name="sale_price" value={formData.sale_price ?? ''} onChange={handleNumberChange('sale_price')} decimalScale={2} step={0.01} min={0} error={formErrors.sale_price} description="Overrides regular price if set." />
                            <NumberInput label="Stock Quantity" placeholder="100" name="stock" value={formData.stock} onChange={handleNumberChange('stock')} required min={0} step={1} allowDecimal={false} error={formErrors.stock} />
                        </Stack>
                    </Tabs.Panel>

                    {/* --- Shipping Tab --- */}
                    <Tabs.Panel value="shipping" pt="lg">
                         <Stack gap="md">
                             <Text size="sm" c="dimmed">Dimensions and weight for shipping calculations (optional).</Text>
                             <NumberInput label="Weight (kg)" placeholder="0.5" name="weight" value={formData.weight ?? ''} onChange={handleNumberChange('weight')} decimalScale={2} step={0.1} min={0} error={formErrors.weight} />
                            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                                <NumberInput label="Length (cm)" placeholder="30" name="length" value={formData.length ?? ''} onChange={handleNumberChange('length')} decimalScale={2} step={1} min={0} error={formErrors.length} />
                                <NumberInput label="Width (cm)" placeholder="20" name="width" value={formData.width ?? ''} onChange={handleNumberChange('width')} decimalScale={2} step={1} min={0} error={formErrors.width} />
                                <NumberInput label="Height (cm)" placeholder="10" name="height" value={formData.height ?? ''} onChange={handleNumberChange('height')} decimalScale={2} step={1} min={0} error={formErrors.height} />
                            </SimpleGrid>
                         </Stack>
                    </Tabs.Panel>

                    {/* --- Images Tab --- */}
                    <Tabs.Panel value="images" pt="lg">
                        <Stack gap="md">
                            <FileInput
                                label="Product Images"
                                placeholder={`Upload up to ${MAX_IMAGES} images (max ${MAX_FILE_SIZE_MB}MB each)`}
                                multiple accept="image/png,image/jpeg,image/webp,image/gif"
                                onChange={handleFileChange} // Use the updated handler
                                clearable // Clears the FileInput selection itself
                                leftSection={<IconUpload size={16} />}
                                error={formErrors.images}
                                description={`Add images (${imagePreviews.length}/${MAX_IMAGES}). First is primary.`}
                                // Resetting the FileInput value programmatically is complex with multiple/append logic
                                // It's often better to leave it uncontrolled and rely on previews/state
                                // value={null} // Or manage complex FileList state if needed
                            />
                            <Box mt="xs">
                                <Text size="sm" fw={500} mb="xs">Image Previews:</Text>
                                {imagePreviews.length === 0 && (
                                    <Text c="dimmed" ta="center" p="md" style={{ border: '1px dashed #ccc', borderRadius: '4px' }}>No images.</Text>
                                )}
                                {imagePreviews.length > 0 && (
                                    <SimpleGrid cols={{ base: 2, sm: 3, md: 4, lg: 5 }} spacing="sm">
                                    {imagePreviews.map((preview, index) => {
                                        const isMarkedForDeletion = !preview.isNew && imagesToDelete.includes(preview.id!);
                                        const isPrimary = index === 0;
                                        return (
                                        <Box key={preview.id || `new-${index}-${preview.file?.name}`} /* More unique key */
                                            style={{ position: 'relative', border: isPrimary ? '2px solid var(--mantine-color-blue-6)' : '1px solid #ccc', borderRadius: '4px', overflow: 'hidden', opacity: isMarkedForDeletion ? 0.5 : 1 }} p={2} >
                                            <AspectRatio ratio={1 / 1} >
                                                <Image src={preview.url} alt={preview.isNew ? `New image ${index + 1}` : `Existing image ${index + 1}`} style={{ objectFit: 'cover', width: '100%', height: '100%' }} />
                                            </AspectRatio>
                                            <ActionIcon variant="filled" color="red" size="sm" onClick={() => handleRemoveImage(index)} style={{ position: 'absolute', top: 4, right: 4, zIndex: 1 }} title="Remove image"> <IconX size={14} /> </ActionIcon>
                                            {isMarkedForDeletion && <Badge color="orange" variant="filled" size="xs" style={{ position: 'absolute', bottom: 4, left: 4, zIndex: 1 }}>To Delete</Badge>}
                                            {preview.isNew && !isMarkedForDeletion && <Badge color="green" variant="light" size="xs" style={{ position: 'absolute', bottom: 4, left: 4, zIndex: 1 }}>New</Badge>}
                                            {!preview.isNew && !isMarkedForDeletion && <Badge color="gray" variant="light" size="xs" style={{ position: 'absolute', bottom: 4, left: 4, zIndex: 1 }}>Existing</Badge>}
                                            {isPrimary && <Badge color="blue" variant="filled" size="xs" style={{ position: 'absolute', top: 4, left: 4, zIndex: 1 }}>Primary</Badge>}
                                        </Box> );
                                    })}
                                    </SimpleGrid>
                                )}
                            </Box>
                        </Stack>
                    </Tabs.Panel>

                     {/* --- Tags Tab --- */}
                    <Tabs.Panel value="tags" pt="lg">
                        <Stack gap="md">
                             <TagsInput label="Tags" placeholder="Enter tags and press Enter" description="Keywords for product discovery (e.g., 'cotton', 'summer')." value={formData.tags} onChange={handleTagsChange} clearable error={formErrors.tags} />
                        </Stack>
                    </Tabs.Panel>

                </Tabs>

                {/* --- Submit Buttons --- */}
                <Group justify="flex-end" mt="xl">
                    <Button variant="default" onClick={() => router.back()} disabled={isLoading}>Cancel</Button>
                    <Button type="submit" loading={isLoading}>
                        {isEditMode ? 'Update Product' : 'Create Product'}
                    </Button>
                </Group>
            </form>
        </Box>
    );
}

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { CartItem, AddToCartPayload } from '@/types'

// Remove old Cart interface and use CartItem[] directly

interface CartState {
  items: CartItem[];
  addItem: (item: AddToCartPayload, quantity: number) => Promise<string>;
  updateItem: (item: AddToCartPayload, quantity: number) => Promise<void>;
  removeItem: (item: AddToCartPayload) => void;
  clearCart: () => void;
}

const initialState: CartItem[] = [];

const generateCartItemId = (item: AddToCartPayload) => {
  return `${item.productId}-${item.size ?? ''}-${item.color ?? ''}`;
};

const useCartStore = create(
  persist<CartState>(
    (set, get) => ({
      items: initialState,

      addItem: async (item: AddToCartPayload, quantity: number) => {
        const id = generateCartItemId(item);
        console.log('[addItem] payload:', item, 'quantity:', quantity, 'generated id:', id);
        const existItem = get().items.find((x) => x.id === id);
        if (existItem) {
          if (existItem.product.stock < quantity + existItem.quantity) {
            throw new Error('Not enough items in stock');
          }
        } else {
          if (item.stock < quantity) {
            throw new Error('Not enough items in stock');
          }
        }
        const updatedItems = existItem
          ? get().items.map((x) =>
            x.id === id ? { ...x, quantity: x.quantity + quantity } : x
          )
          : [
            ...get().items,
            {
              id,
              product: {
                id: item.productId,
                title: item.name,
                slug: item.slug,
                price: item.price,
                salePrice: undefined,
                currentPrice: item.price,
                stock: item.stock,
                vendorId: 0,
                description: '',
                sku: item.sku ?? null,
                affiliateEnabled: false,
                tags: [],
                category: { id: 0, name: item.category, slug: item.category.toLowerCase(), imageUrl: null, isParent: false, isChild: false },
                brand: null,
                images: [{ id: 0, image: '', imageUrl: item.image, altText: item.name, order: 0 }],
                sizes: item.size ? [item.size] : [],
                colors: item.color ? [item.color] : [],
                weight: null,
                length: null,
                width: null,
                height: null,
                isActive: true,
                avgRating: 0,
                reviewsCount: 0,
                createdAt: '',
                updatedAt: '',
                affiliateCommissionRate: null,
              },
              quantity,
              price: item.price,
              name: item.name,
              image: item.image,
              size: item.size,
              color: item.color,
              sku: item.sku ?? null,
            },
          ];
        set({ items: updatedItems });
        console.log('[addItem] updated items:', updatedItems);
        return id;
      },

      updateItem: async (item: AddToCartPayload, quantity: number) => {
        const id = generateCartItemId(item);
        console.log('[updateItem] payload:', item, 'quantity:', quantity, 'generated id:', id);
        set({
          items: get().items.map((x) =>
            x.id === id ? { ...x, quantity } : x
          ),
        });
        console.log('[updateItem] updated items:', get().items);
      },

      removeItem: (item: AddToCartPayload) => {
        const id = generateCartItemId(item);
        console.log('[removeItem] payload:', item, 'generated id:', id);
        set({ items: get().items.filter((x) => x.id !== id) });
        console.log('[removeItem] updated items:', get().items);
      },

      clearCart: () => {
        set({ items: [] });
      },
    }),
    {
      name: 'cart-store',
    }
  )
);

export default useCartStore;

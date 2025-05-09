
// src/contexts/CartContext.tsx
'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useMemo } from 'react';
// --- Import refined types ---
import { Product } from '@/types/api'; // Import the new Product type

// Define the CartItem structure using the new Product type
export interface CartItem {
  product: Product; // Use the detailed Product type
  quantity: number;
}

export interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Product, quantity: number) => void; // Use Product type
  updateQuantity: (productId: number, newQuantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  getItemCount: () => number;
  isLoading: boolean; // Added loading state for hydration
  updateItemStock: (productId: number, newStock: number) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'shoppingCart';

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true); // Start loading until hydrated

  // --- Load cart from localStorage on initial client render ---
  useEffect(() => {
    try {
      const storedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (storedCart) {
        const parsedCart: CartItem[] = JSON.parse(storedCart);
        // Basic validation: check if it's an array
        if (Array.isArray(parsedCart)) {
           // Deeper validation: check if items have product, product.id, and quantity
           const validItems = parsedCart.filter(item =>
             item &&
             item.product &&
             typeof item.product.id === 'number' && // Or string if your ID is a string
             typeof item.quantity === 'number' &&
             item.quantity > 0 // Ensure quantity is positive
           );
           setCartItems(validItems);
        } else {
            console.warn("Invalid cart data found in localStorage. Resetting cart.");
            localStorage.removeItem(CART_STORAGE_KEY);
        }
      }
    } catch (error) {
      console.error("Failed to load cart from localStorage:", error);
      // Optionally clear corrupted storage
      // localStorage.removeItem(CART_STORAGE_KEY);
    } finally {
        setIsLoading(false); // Hydration complete
    }
  }, []);

  // --- Save cart to localStorage whenever it changes ---
  useEffect(() => {
    // Only save after initial loading/hydration is complete
    if (!isLoading) {
        try {
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
        } catch (error) {
            console.error("Failed to save cart to localStorage:", error);
        }
    }
  }, [cartItems, isLoading]);

  // --- Add item to cart (ensures ProductDetail is stored) ---
  const addToCart = useCallback((product: Product, quantity: number) => {
    setCartItems(prevItems => {
      const existingItemIndex = prevItems.findIndex(item => item.product.id === product.id);

      if (existingItemIndex > -1) {
        // Update quantity if item exists
        const updatedItems = [...prevItems];
        const existingItem = updatedItems[existingItemIndex];
        // Ensure quantity doesn't exceed stock (stock is a number in Product type)
        const newQuantity = Math.min(existingItem.quantity + quantity, product.stock ?? Infinity); // Use Infinity if stock is null/undefined
        updatedItems[existingItemIndex] = { ...existingItem, quantity: newQuantity };
        return updatedItems;
      } else {
        // Add new item, ensuring quantity doesn't exceed stock initially
        // (stock is a number in Product type)
        const newQuantity = Math.min(quantity, product.stock ?? Infinity); // Use Infinity if stock is null/undefined
        // --- Store the full ProductDetail ---
        return [...prevItems, { product: product, quantity: newQuantity }];
      }
    });
  }, []);

  // --- Update item quantity ---
  const updateQuantity = useCallback((productId: number, newQuantity: number) => {
    setCartItems(prevItems => {
      return prevItems.map(item => {
        if (item.product.id === productId) {
          // Clamp quantity between 1 and available stock
          // (stock is a number in Product type)
          const clampedQuantity = Math.max(1, Math.min(newQuantity, item.product.stock ?? Infinity)); // Use Infinity if stock is null/undefined
          return { ...item, quantity: clampedQuantity };
        }
        return item;
      }).filter(item => item.quantity > 0); // Ensure items with 0 quantity are removed (though clampedQuantity prevents this now)
    });
  }, []);

  // --- Remove item from cart ---
  const removeFromCart = useCallback((productId: number) => {
    setCartItems(prevItems => prevItems.filter(item => item.product.id !== productId));
  }, []);

  // --- Clear entire cart ---
  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  // --- Calculate total price ---
  const getCartTotal = useCallback((): number => {
    return cartItems.reduce((total, item) => {
      try {
        const price = parseFloat(item.product.price); // Price is string in Product type
        return total + (isNaN(price) ? 0 : price * item.quantity);
      } catch {
        return total; // Ignore items with invalid price format
      }
    }, 0);
  }, [cartItems]);

  // --- Get total number of items ---
   const getItemCount = useCallback((): number => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  }, [cartItems]);

  const updateItemStock = useCallback((productId: number, newStock: number) => {
    setCartItems(currentItems =>
      currentItems.map(item =>
        item.product.id === productId && item.product.stock !== newStock // Only update if stock actually changed
          ? { ...item, product: { ...item.product, stock: newStock } }
          : item
      )
    );
    // Note: No need to update localStorage here unless you explicitly store stock there,
    // as stock is considered volatile and fetched on load.
    console.log(`CartContext: Updated stock for product ${productId} to ${newStock}`);
  }, []);

  // --- Memoize context value ---
  const contextValue = useMemo(() => ({
    cartItems,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    getCartTotal,
    getItemCount,
    isLoading, // Provide loading state
    updateItemStock,
  }), [cartItems, addToCart, updateQuantity, removeFromCart, clearCart, getCartTotal, getItemCount, isLoading, updateItemStock]);


  return (
    <CartContext.Provider value={contextValue}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

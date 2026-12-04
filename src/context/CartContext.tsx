import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Product, ProductSize } from '@/types/product';
import { storefrontService, type CartPayload } from '@/services/storefrontService';

export interface CartItem {
  key: string;
  productId: string;
  productSlug: string;
  name: string;
  price: number;
  currency: 'INR';
  color: string;
  size: ProductSize;
  quantity: number;
  imageUrl?: string;
  imageAlt: string;
}

interface AddToCartInput {
  product: Product;
  color: string;
  size: ProductSize;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  addItem: (input: AddToCartInput) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  syncError: string | null;
}

const STORAGE_KEY = 'swag-fashion-cart-v2';

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    storefrontService.getCart().then((cart) => {
      if (!active) return;
      setItems(cart.items);
      setSyncError(null);
    }).catch((error: unknown) => {
      if (active) setSyncError(error instanceof Error ? error.message : 'Cart could not be synced with the server.');
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [items]);

  const applyServerCart = useCallback((cart: CartPayload) => {
    setItems(cart.items);
    setSyncError(null);
  }, []);

  const addItem = useCallback(({ product, color, size, quantity }: AddToCartInput) => {
    const key = `${product.id}::${color}::${size}`;
    setItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(10, item.quantity + quantity) }
            : item,
        );
      }

      return [
        ...prev,
        {
          key,
          productId: product.id,
          productSlug: product.slug,
          name: product.name,
          price: product.price,
          currency: product.currency,
          color,
          size,
          quantity: Math.max(1, quantity),
          imageUrl: product.imageUrl,
          imageAlt: product.imageAlt,
        },
      ];
    });
    void storefrontService.addCartItem({
      productId: product.id,
      color,
      size: String(size),
      quantity: Math.max(1, quantity),
    }).then(applyServerCart).catch((error: unknown) => {
      setSyncError(error instanceof Error ? error.message : 'Cart could not be saved to the server.');
    });
  }, [applyServerCart]);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    const item = items.find((entry) => entry.key === key);
    if (item) {
      const request = quantity <= 0
        ? storefrontService.removeCartItem({
            productId: item.productId,
            color: item.color,
            size: String(item.size),
          })
        : storefrontService.updateCartItem({
            productId: item.productId,
            color: item.color,
            size: String(item.size),
            quantity: Math.min(10, quantity),
          });
      void request.then(applyServerCart).catch((error: unknown) => {
        setSyncError(error instanceof Error ? error.message : 'Cart could not be updated on the server.');
      });
    }
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, quantity: Math.min(10, quantity) } : item,
      ),
    );
  }, [items, applyServerCart]);

  const removeItem = useCallback((key: string) => {
    const item = items.find((entry) => entry.key === key);
    if (item) {
      void storefrontService.removeCartItem({
        productId: item.productId,
        color: item.color,
        size: String(item.size),
      }).then(applyServerCart).catch((error: unknown) => {
        setSyncError(error instanceof Error ? error.message : 'Cart item could not be removed from the server.');
      });
    }
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, [items, applyServerCart]);

  const clearCart = useCallback(() => {
    setItems([]);
    void storefrontService.clearCart().then(applyServerCart).catch((error: unknown) => {
      setSyncError(error instanceof Error ? error.message : 'Cart could not be cleared on the server.');
    });
  }, [applyServerCart]);

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      totalQuantity,
      subtotal,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      syncError,
    }),
    [items, totalQuantity, subtotal, addItem, updateQuantity, removeItem, clearCart, syncError],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}

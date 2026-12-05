import React, { useMemo, useState } from 'react';
import { useAuth, useUi, CartContext } from './contexts';
import { useProducts } from '../hooks/queries';

/**
 * The medicine cart: { productId: quantity }. Kept per account in memory and
 * emptied whenever a different user (or nobody) is signed in.
 * Prices shown here are for display; the server recalculates them when ordering.
 */
export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const { showToast } = useUi();
  const { data: products = [] } = useProducts();
  const [state, setState] = useState({ userId: null, items: {} });

  const cart = state.userId === user?.id ? state.items : {};
  const productById = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products]);

  const setCart = (updater) =>
    setState((prev) => {
      const current = prev.userId === user?.id ? prev.items : {};
      return { userId: user?.id ?? null, items: updater(current) };
    });

  const updateCartQuantity = (productId, delta) => {
    const name = productById[productId]?.name ?? 'Item';
    const newQty = (cart[productId] || 0) + delta;
    setCart((prev) => {
      const next = { ...prev };
      const qty = (prev[productId] || 0) + delta;
      if (qty <= 0) delete next[productId];
      else next[productId] = qty;
      return next;
    });
    if (newQty <= 0) showToast(`Removed ${name} from cart`);
    else showToast(delta > 0 ? `Added ${name} to cart` : `Updated ${name} quantity`);
  };

  const removeFromCart = (productId) =>
    setCart((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });

  const clearCart = () => setCart(() => ({}));

  /** Add items (e.g. from a past order) on top of what's already in the cart. Returns how many were added. */
  const addItems = (items) => {
    const available = items.filter((item) => productById[item.productId]);
    setCart((prev) => {
      const next = { ...prev };
      available.forEach((item) => {
        next[item.productId] = (next[item.productId] || 0) + item.qty;
      });
      return next;
    });
    return available.length;
  };

  const cartItems = Object.entries(cart)
    .map(([productId, qty]) => (productById[productId] ? { product: productById[productId], qty } : null))
    .filter(Boolean);
  const cartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);
  const cartTotal = cartItems.reduce((sum, i) => sum + i.product.price * i.qty, 0);
  const cartOriginalTotal = cartItems.reduce((sum, i) => sum + i.product.mrp * i.qty, 0);

  const value = {
    cart,
    cartItems,
    cartCount,
    cartTotal,
    cartOriginalTotal,
    cartSavings: Math.max(0, cartOriginalTotal - cartTotal),
    updateCartQuantity,
    removeFromCart,
    clearCart,
    addItems
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

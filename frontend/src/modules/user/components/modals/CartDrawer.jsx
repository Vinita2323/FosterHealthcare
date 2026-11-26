import React, { useState } from 'react';
import { useHealth } from '../../context/HealthContext';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';
import { pharmacyProducts } from '../../data/mockData';

export const CartDrawer = () => {
  const {
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    cart,
    cartCount,
    cartTotal,
    cartSavings,
    updateCartQuantity,
    placeOrder,
    user,
    activeLocation,
    showToast
  } = useHealth();

  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);

  useBodyScrollLock(isCartDrawerOpen);

  if (!isCartDrawerOpen) return null;

  const deliveryFee = 0; // Free express delivery
  const finalPayable = cartTotal + deliveryFee;

  const handleCheckout = () => {
    setPlacingOrder(true);
    setTimeout(() => {
      setPlacingOrder(false);
      setOrderPlaced(true);
      setTimeout(() => {
        const order = placeOrder();
        setOrderPlaced(false);
        setIsCartDrawerOpen(false);
        showToast(
          order
            ? `Order ${order.id} placed! Arriving in 45–60 mins. Track it in Profile → My orders.`
            : 'Order placed! Express delivery arriving in 45-60 mins.'
        );
      }, 1500);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col justify-end sm:justify-center sm:items-center sm:p-6 transition-opacity duration-300">
      <div className="w-full max-w-[640px] mx-auto bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[85vh] sm:max-h-[90vh] overflow-y-auto overscroll-contain animate-in slide-in-from-bottom duration-300">
        {/* Header */}
        <div className="sticky top-0 bg-surface-container-lowest z-10 pt-3 pb-2 px-margin flex flex-col items-center border-b border-surface-container/60">
          <div className="w-12 h-1.5 rounded-full bg-surface-container-highest mb-3"></div>
          <div className="w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">shopping_bag</span>
              <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">
                Medicine Cart ({cartCount} Items)
              </h3>
            </div>
            <button
              onClick={() => setIsCartDrawerOpen(false)}
              className="w-9 h-9 rounded-full flex items-center justify-center bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-margin flex flex-col gap-4 py-3">
          {orderPlaced ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-center text-primary">
              <span className="material-symbols-outlined text-[54px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                check_circle
              </span>
              <h4 className="font-headline-md font-bold text-on-surface">Order Confirmed!</h4>
              <p className="text-sm text-secondary">
                Assigned to Indiranagar Pharmacy Hub. Courier arriving by 60 mins.
              </p>
            </div>
          ) : cartCount === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-center">
              <span className="material-symbols-outlined text-outline text-[48px]">remove_shopping_cart</span>
              <p className="font-headline-sm font-bold text-on-surface">Your cart is empty</p>
              <p className="text-xs text-secondary">Browse daily pharmacy essentials and medications.</p>
            </div>
          ) : (
            <>
              {/* Delivery Address Pill */}
              <div className="p-3 rounded-2xl bg-surface-container-low flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-primary text-[20px] shrink-0">location_on</span>
                  <div className="min-w-0">
                    <span className="font-label-sm text-[10px] uppercase font-bold text-secondary">Delivery Address</span>
                    <p className="font-label-md text-sm font-bold text-on-surface truncate">{activeLocation}</p>
                    <p className="text-xs text-secondary truncate">{user.address}</p>
                  </div>
                </div>
              </div>

              {/* Items List */}
              <div className="flex flex-col gap-2">
                <span className="font-label-md text-xs font-bold text-secondary uppercase tracking-wider">
                  Selected Medicines
                </span>
                {Object.entries(cart).map(([id, qty]) => {
                  const product = pharmacyProducts.find(p => p.id === id);
                  if (!product) return null;
                  return (
                    <div
                      key={id}
                      className="p-3 rounded-2xl bg-surface-container-lowest border border-surface-container flex items-center justify-between gap-3 shadow-sm"
                    >
                      <div className="w-14 h-14 rounded-xl bg-surface-container-low p-1 shrink-0 flex items-center justify-center">
                        <img src={product.image} alt={product.name} className="w-full h-full object-contain" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-label-md text-sm font-bold text-on-surface truncate">
                          {product.name}
                        </h4>
                        <p className="text-xs text-secondary">{product.pack}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="font-bold text-primary text-sm">₹{product.price * qty}</span>
                          <span className="text-[11px] line-through text-outline">₹{product.mrp * qty}</span>
                        </div>
                      </div>

                      {/* Stepper */}
                      <div className="h-8 px-1 rounded-full bg-primary flex items-center justify-between gap-2 text-on-primary">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(id, -1)}
                          className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-on-primary/10"
                        >
                          <span className="material-symbols-outlined text-[14px]">remove</span>
                        </button>
                        <span className="font-bold text-xs min-w-[14px] text-center">{qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(id, 1)}
                          className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-on-primary/10"
                        >
                          <span className="material-symbols-outlined text-[14px]">add</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bill Details */}
              <div className="p-3.5 rounded-2xl bg-surface-container-low flex flex-col gap-2">
                <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold tracking-wider">
                  Payment Summary
                </span>
                <div className="flex items-center justify-between text-xs text-on-surface">
                  <span>Item Subtotal</span>
                  <span className="font-semibold">₹{cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-on-surface">
                  <div className="flex items-center gap-1">
                    <span>Express 60-Min Delivery</span>
                    <span className="text-[10px] bg-primary/15 text-primary px-1.5 py-0.2 rounded font-bold">
                      FREE
                    </span>
                  </div>
                  <span className="font-medium text-primary">₹0 <span className="line-through text-secondary text-[10px]">₹35</span></span>
                </div>
                {cartSavings > 0 && (
                  <div className="flex items-center justify-between text-xs text-emerald-600 font-medium">
                    <span>Total Discount Savings</span>
                    <span>-₹{cartSavings.toFixed(2)}</span>
                  </div>
                )}
                <div className="h-[1px] bg-surface-container-highest my-0.5"></div>
                <div className="flex items-center justify-between text-sm font-bold text-on-surface">
                  <span>To Pay</span>
                  <span className="text-primary text-base">₹{finalPayable.toFixed(2)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {cartCount > 0 && !orderPlaced && (
          <div className="sticky bottom-0 bg-surface-container-lowest p-margin pt-3 pb-safe shadow-[0_-4px_16px_rgba(8,29,44,0.06)] flex items-center justify-between gap-3 border-t border-surface-container">
            <div>
              <span className="font-label-sm text-[10px] text-secondary uppercase font-semibold">Total</span>
              <div className="font-headline-md font-bold text-on-surface">₹{finalPayable.toFixed(2)}</div>
            </div>
            <button
              type="button"
              disabled={placingOrder}
              onClick={handleCheckout}
              className="flex-1 max-w-[220px] h-12 rounded-full bg-primary text-on-primary font-label-lg font-bold flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all hover:bg-primary-container"
            >
              {placingOrder ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>Place Order</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

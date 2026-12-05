import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth, useCart, usePatient, useUi } from '../../context/contexts';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';
import { ordersApi, newIdempotencyKey, errorMessage } from '../../services/api';
import { refreshUserData, useAddresses } from '../../hooks/queries';
import { AddressField } from '../common/AddressField';
import { orderPath } from '../../paths';

export const CartDrawer = () => {
  const navigate = useNavigate();
  const { isCartDrawerOpen, setIsCartDrawerOpen, showToast } = useUi();
  const { user } = useAuth();
  const { profile, selectedPatient } = usePatient();
  const { data: savedAddresses = [] } = useAddresses();
  const { cartItems, cartCount, cartTotal, cartSavings, updateCartQuantity, clearCart } = useCart();

  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [addressOverride, setAddressOverride] = useState(null);
  // One key per checkout attempt, so a double tap can't create two orders.
  const idempotencyKey = useRef(null);

  useBodyScrollLock(isCartDrawerOpen);

  if (!isCartDrawerOpen) return null;

  const address = addressOverride ?? profile?.address ?? '';

  const handleCheckout = async () => {
    if (!address) {
      setOrderError('Add a delivery address to place your order.');
      return;
    }
    setPlacingOrder(true);
    setOrderError('');
    idempotencyKey.current ??= newIdempotencyKey();
    try {
      const order = await ordersApi.create({
        items: cartItems.map(({ product, qty }) => ({ productId: product.id, qty })),
        address,
        memberId: selectedPatient.id,
        idempotencyKey: idempotencyKey.current
      });
      idempotencyKey.current = null;
      refreshUserData(user.id, 'order');
      clearCart();
      setIsCartDrawerOpen(false);
      showToast(`Order ${order.id} placed. No payment was taken (test mode).`);
      navigate(orderPath(order.id));
    } catch (err) {
      setOrderError(errorMessage(err, 'Could not place your order. Please try again.'));
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col justify-end sm:justify-center sm:items-center sm:p-6 transition-opacity duration-300"
      onClick={() => setIsCartDrawerOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[640px] mx-auto bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[85vh] sm:max-h-[90vh] overflow-y-auto overscroll-contain animate-in slide-in-from-bottom duration-300"
      >
        {/* Header */}
        <div className="sticky top-0 bg-surface-container-lowest z-10 pt-3 pb-2 px-margin flex flex-col items-center border-b border-surface-container/60">
          <div className="w-12 h-1.5 rounded-full bg-surface-container-highest mb-3"></div>
          <div className="w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">shopping_bag</span>
              <h3 id="cart-title" className="font-headline-sm text-headline-sm font-bold text-on-surface">
                Medicine Cart ({cartCount} {cartCount === 1 ? 'Item' : 'Items'})
              </h3>
            </div>
            <button
              type="button"
              aria-label="Close cart"
              onClick={() => setIsCartDrawerOpen(false)}
              className="w-9 h-9 rounded-full flex items-center justify-center bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-margin flex flex-col gap-4 py-3">
          {cartCount === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-center">
              <span className="material-symbols-outlined text-outline text-[48px]">remove_shopping_cart</span>
              <p className="font-headline-sm font-bold text-on-surface">Your cart is empty</p>
              <p className="text-xs text-secondary">Browse daily pharmacy essentials and medications.</p>
            </div>
          ) : (
            <>
              {/* Delivery address */}
              <div className="p-3 rounded-2xl bg-surface-container-low">
                <AddressField
                  label="Delivery address"
                  value={address}
                  saved={savedAddresses}
                  onChange={(value) => {
                    setAddressOverride(value);
                    setOrderError('');
                  }}
                />
              </div>

              {/* Items List */}
              <div className="flex flex-col gap-2">
                <span className="font-label-md text-xs font-bold text-secondary uppercase tracking-wider">
                  Selected Medicines
                </span>
                {cartItems.map(({ product, qty }) => (
                  <div
                    key={product.id}
                    className="p-3 rounded-2xl bg-surface-container-lowest border border-surface-container flex items-center justify-between gap-3 shadow-sm"
                  >
                    <div className="w-14 h-14 rounded-xl bg-surface-container-low p-1 shrink-0 flex items-center justify-center">
                      <img src={product.image} alt="" className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-label-md text-sm font-bold text-on-surface truncate">{product.name}</h4>
                      <p className="text-xs text-secondary">{product.pack}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="font-bold text-primary text-sm">₹{(product.price * qty).toFixed(2)}</span>
                        <span className="text-[11px] line-through text-outline">₹{(product.mrp * qty).toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Stepper */}
                    <div className="h-8 px-1 rounded-full bg-primary flex items-center justify-between gap-2 text-on-primary">
                      <button
                        type="button"
                        aria-label={`Decrease ${product.name}`}
                        onClick={() => updateCartQuantity(product.id, -1)}
                        className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-on-primary/10"
                      >
                        <span className="material-symbols-outlined text-[14px]">remove</span>
                      </button>
                      <span className="font-bold text-xs min-w-[14px] text-center">{qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.name}`}
                        onClick={() => updateCartQuantity(product.id, 1)}
                        className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-on-primary/10"
                      >
                        <span className="material-symbols-outlined text-[14px]">add</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bill Details */}
              <div className="p-3.5 rounded-2xl bg-surface-container-low flex flex-col gap-2">
                <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold tracking-wider">
                  Bill Summary
                </span>
                <div className="flex items-center justify-between text-xs text-on-surface">
                  <span>Item Subtotal</span>
                  <span className="font-semibold">₹{cartTotal.toFixed(2)}</span>
                </div>
                {cartSavings > 0 && (
                  <div className="flex items-center justify-between text-xs text-emerald-600 font-medium">
                    <span>Discount on MRP</span>
                    <span>-₹{cartSavings.toFixed(2)}</span>
                  </div>
                )}
                <div className="h-[1px] bg-surface-container-highest my-0.5"></div>
                <div className="flex items-center justify-between text-sm font-bold text-on-surface">
                  <span>Order Total</span>
                  <span className="text-primary text-base">₹{cartTotal.toFixed(2)}</span>
                </div>
                <p className="text-[11px] text-on-surface-variant">
                  Test mode: no payment is taken and no pharmacy receives this order. Delivery charges will be shown when
                  delivery is available.
                </p>
              </div>

              {orderError && (
                <p role="alert" className="text-[13px] text-error font-medium">
                  {orderError}
                </p>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {cartCount > 0 && (
          <div className="sticky bottom-0 bg-surface-container-lowest p-margin pt-3 pb-safe shadow-[0_-4px_16px_rgba(8,29,44,0.06)] flex items-center justify-between gap-3 border-t border-surface-container">
            <div>
              <span className="font-label-sm text-[10px] text-secondary uppercase font-semibold">Total</span>
              <div className="font-headline-md font-bold text-on-surface">₹{cartTotal.toFixed(2)}</div>
            </div>
            <button
              type="button"
              disabled={placingOrder}
              onClick={handleCheckout}
              className="flex-1 max-w-[220px] h-12 rounded-full bg-primary text-on-primary font-label-lg font-bold flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all hover:bg-primary-container disabled:opacity-80"
            >
              {placingOrder ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                  <span>Placing order...</span>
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

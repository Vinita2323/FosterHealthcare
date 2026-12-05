import React from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useCart, useUi } from '../context/contexts';
import { useOrder } from '../hooks/queries';
import { USER_PATHS } from '../paths';
import { formatOrderDateTime, inr, isOrderActive, orderItemCount, orderStatusClass, orderStatusLabel } from '../utils/orders';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';

/** /user/orders/:orderId — the products in one order, bill and delivery details. */
export const OrderDetailPage = () => {
  const { orderId } = useParams();
  const { addItems } = useCart();
  const { showToast } = useUi();
  const navigate = useNavigate();
  const { data: order, error, isLoading, reload } = useOrder(orderId);

  if (isLoading) return <LoadingState label="Loading order…" />;

  if (error && error.status !== 404) {
    return (
      <div className="px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
        <ErrorState error={error} onRetry={reload} title="Couldn't load this order" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20 pb-36 lg:pb-20">
        <span className="material-symbols-outlined text-[36px] text-outline">search_off</span>
        <h1 className="text-xl font-bold text-on-surface mt-2">Order not found</h1>
        <p className="text-[13px] text-on-surface-variant mt-1">We couldn&apos;t find order {orderId}.</p>
        <Link
          to={USER_PATHS.orders}
          className="mt-5 h-10 px-5 inline-flex items-center rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-[#005a54] transition-colors"
        >
          Back to my orders
        </Link>
      </div>
    );
  }

  const count = orderItemCount(order);
  const mrpTotal = order.items.reduce((sum, i) => sum + i.mrp * i.qty, 0);
  const isActive = isOrderActive(order);

  return (
    <div className="flex flex-col w-full px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-0 lg:max-w-3xl">
      {/* Desktop breadcrumb + heading */}
      <div className="hidden lg:block mb-6">
        <Link to={USER_PATHS.orders} className="text-[13px] font-semibold text-primary hover:underline flex items-center gap-1">
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          My orders
        </Link>
        <h1 className="text-[30px] leading-tight font-bold text-on-surface mt-2">Order {order.id}</h1>
      </div>

      {/* Order status */}
      <section className="bg-surface-container-lowest rounded-2xl border border-surface-container p-3.5 flex items-start gap-3">
        <span
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            isActive ? 'bg-primary/10 text-primary' : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">{isActive ? 'local_shipping' : 'check_circle'}</span>
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded-md text-[12px] font-semibold ${orderStatusClass(order.status)}`}>
              {orderStatusLabel(order.status)}
            </span>
            <span className="text-[12px] text-on-surface-variant">
              {count} {count === 1 ? 'item' : 'items'} · {inr(order.total)}
            </span>
          </div>
          {isActive && order.eta && <p className="text-[13px] font-medium text-primary">{order.eta}</p>}
          <p className="text-[12px] text-on-surface-variant mt-0.5">
            <span className="lg:hidden">{order.id} · </span>Placed {formatOrderDateTime(order.placedAt)}
          </p>
        </div>
      </section>

      {/* Products */}
      <section className="mt-4">
        <h2 className="text-[15px] font-bold text-on-surface mb-2">Products</h2>
        <ul className="bg-surface-container-lowest rounded-2xl border border-surface-container divide-y divide-surface-container">
          {order.items.map((item) => (
            <li key={item.productId} className="p-3 flex items-center gap-3">
              <img src={item.image} alt="" className="w-14 h-14 rounded-xl object-cover bg-surface-container shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-semibold text-on-surface leading-snug">{item.name}</p>
                <p className="text-[12px] text-on-surface-variant">{item.pack}</p>
                <p className="text-[12px] text-on-surface-variant mt-0.5">
                  {inr(item.price)} × {item.qty}
                  {item.mrp > item.price && <span className="line-through text-outline ml-1.5">{inr(item.mrp)}</span>}
                </p>
              </div>
              <p className="text-[14px] font-bold text-on-surface shrink-0">{inr(item.price * item.qty)}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Bill */}
      <section className="mt-4">
        <h2 className="text-[15px] font-bold text-on-surface mb-2">Bill details</h2>
        <div className="bg-surface-container-lowest rounded-2xl border border-surface-container p-3.5 flex flex-col gap-1.5 text-[13px]">
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Item total (MRP)</span>
            <span className="text-on-surface">{inr(mrpTotal)}</span>
          </div>
          {order.savings > 0 && (
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Discount</span>
              <span className="text-primary font-medium">−{inr(order.savings)}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 mt-1 border-t border-surface-container text-[14px] font-bold text-on-surface">
            <span>Order total</span>
            <span>{inr(order.total)}</span>
          </div>
          <p className="text-[12px] text-on-surface-variant">
            {order.paymentStatus ? 'Payment recorded.' : 'Not paid — test mode, no payment was taken.'}
          </p>
        </div>
      </section>

      {/* Delivery address */}
      <section className="mt-4">
        <h2 className="text-[15px] font-bold text-on-surface mb-2">Delivery address</h2>
        <div className="bg-surface-container-lowest rounded-2xl border border-surface-container p-3.5 flex items-start gap-2.5">
          <span className="material-symbols-outlined text-[19px] text-outline shrink-0">location_on</span>
          <p className="text-[13px] text-on-surface">{order.address}</p>
        </div>
      </section>

      {/* Actions */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            const added = addItems(order.items);
            showToast(
              added > 0
                ? `Added ${added} ${added === 1 ? 'item' : 'items'} from ${order.id} to your cart`
                : 'These items are no longer available',
              added > 0 ? 'success' : 'info'
            );
            navigate(USER_PATHS.pharmacy);
          }}
          className="h-11 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-[#005a54] transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">replay</span>
          Order again
        </button>
        <Link
          to={USER_PATHS.orders}
          className="h-11 rounded-xl bg-surface-container text-on-surface text-sm font-semibold flex items-center justify-center hover:bg-surface-container-high transition-colors"
        >
          All orders
        </Link>
      </div>
    </div>
  );
};

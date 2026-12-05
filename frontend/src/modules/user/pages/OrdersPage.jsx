import React from 'react';
import { Link } from 'react-router';
import { useOrders } from '../hooks/queries';
import { useMemberFilter } from '../hooks/useMemberFilter';
import { MemberFilter } from '../components/common/MemberSwitcher';
import { USER_PATHS, orderPath } from '../paths';
import { formatOrderDay, inr, orderItemCount, orderStatusClass, orderStatusLabel, orderSummary } from '../utils/orders';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';

/** /user/orders — list of pharmacy orders. Each order opens its own page. */
export const OrdersPage = () => {
  const { data: allOrders = [], error, isLoading, reload } = useOrders();
  const [memberFilter, setMemberFilter, filterByMember] = useMemberFilter();
  const orders = filterByMember(allOrders);

  if (error && allOrders.length === 0) {
    return (
      <div className="px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
        <ErrorState error={error} onRetry={reload} title="Couldn't load your orders" />
      </div>
    );
  }
  if (isLoading) return <LoadingState label="Loading your orders…" />;

  return (
    <div className="flex flex-col w-full px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
      {/* Desktop heading (mobile header already shows "My Orders") */}
      <div className="hidden lg:block mb-6">
        <h1 className="text-[34px] leading-tight font-bold text-on-surface">My Orders</h1>
        <p className="text-[15px] text-on-surface-variant mt-1">Medicines you&apos;ve ordered from the pharmacy</p>
      </div>

      <div className="mb-3">
        <MemberFilter value={memberFilter} onChange={setMemberFilter} />
      </div>

      {orders.length === 0 ? (
        <div className="py-12 px-6 text-center bg-surface-container-lowest rounded-2xl border border-surface-container">
          <span className="material-symbols-outlined text-[36px] text-outline">shopping_bag</span>
          <p className="text-[15px] font-semibold text-on-surface mt-2">No orders yet</p>
          <p className="text-[13px] text-on-surface-variant mt-0.5">Medicines ordered for the selected family member will show up here.</p>
          <Link
            to={USER_PATHS.pharmacy}
            className="inline-flex mt-4 h-10 px-5 items-center rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-[#005a54] transition-colors"
          >
            Shop medicines
          </Link>
        </div>
      ) : (
        <>
          <p className="text-[13px] text-on-surface-variant mb-2">
            {orders.length} {orders.length === 1 ? 'order' : 'orders'}
          </p>
          <ul className="flex flex-col gap-2.5 lg:max-w-3xl">
            {orders.map((order) => {
              const count = orderItemCount(order);
              const first = order.items[0];
              return (
                <li key={order.id}>
                  <Link
                    to={orderPath(order.id)}
                    className="bg-surface-container-lowest rounded-2xl border border-surface-container p-3 flex items-center gap-3 hover:shadow-md transition-shadow"
                  >
                    <div className="relative shrink-0">
                      <img src={first.image} alt="" className="w-14 h-14 rounded-xl object-cover bg-surface-container" />
                      {order.items.length > 1 && (
                        <span className="absolute -bottom-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-on-surface text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-surface-container-lowest">
                          +{order.items.length - 1}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[14px] leading-snug font-semibold text-on-surface line-clamp-2">{orderSummary(order)}</p>
                        <span className={`shrink-0 px-1.5 py-0.5 rounded-md text-[11px] font-semibold ${orderStatusClass(order.status)}`}>
                          {orderStatusLabel(order.status)}
                        </span>
                      </div>
                      <p className="text-[12px] text-on-surface-variant mt-0.5">
                        {formatOrderDay(order.placedAt)} · {count} {count === 1 ? 'item' : 'items'} ·{' '}
                        <span className="font-semibold text-on-surface">{inr(order.total)}</span>
                      </p>
                    </div>
                    <span className="material-symbols-outlined text-[20px] text-outline shrink-0">chevron_right</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
};

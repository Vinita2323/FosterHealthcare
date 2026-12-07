import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useCart, useUi } from '../context/contexts';
import { USER_PATHS, productPath } from '../paths';
import { useProducts } from '../hooks/queries';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';
import { SampleDataNotice } from '../components/common/SampleDataNotice';

const formatPrice = (value) =>
  `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2
  })}`;

export const PharmacyPage = () => {
  const { cart, cartCount, cartTotal, updateCartQuantity } = useCart();
  const { setIsPrescriptionModalOpen, setIsCartDrawerOpen, showToast } = useUi();
  const productsQuery = useProducts();
  const pharmacyProducts = productsQuery.data ?? [];

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') ?? '';
  const setSearchQuery = (value) => setSearchParams(value ? { q: value } : {}, { replace: true });

  const categories = [
    { id: 'All', label: 'All Items', icon: 'local_pharmacy' },
    { id: 'Prescription Rx', label: 'Prescription Rx', icon: 'prescriptions' },
    { id: 'Baby & Mother', label: 'Baby & Mother', icon: 'child_care' },
    { id: 'Vitamins', label: 'Vitamins', icon: 'vital_signs' },
    { id: 'Personal Care', label: 'Personal Care', icon: 'sanitizer' },
    { id: 'Diabetes Care', label: 'Diabetes Care', icon: 'bloodtype' },
    { id: 'Ayurvedic', label: 'Ayurvedic', icon: 'spa' }
  ];

  const filteredProducts = pharmacyProducts.filter(p => {
    if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.composition.toLowerCase().includes(q) ||
        p.manufacturer.toLowerCase().includes(q) ||
        (p.category ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="flex flex-col w-full pb-44 lg:pb-28 lg:pt-8">
      {/* Search + trust line */}
      <section className="px-margin pt-3 lg:px-0 lg:pt-0">
        <div className="flex items-center h-10 bg-white rounded-full border border-[#cfd8e3] pl-3 pr-1 focus-within:border-[#0a5fc0] transition-colors">
          <span className="material-symbols-outlined text-[#0a5fc0] text-[18px] shrink-0 mr-2">search</span>
          <input
            aria-label="Search medicines"
            className="flex-1 min-w-0 bg-transparent text-[13px] text-on-surface placeholder:text-[#9aa6ab] focus:outline-none"
            placeholder="Search medicines or composition"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            aria-label="Voice search"
            type="button"
            onClick={() => showToast('Voice search is not available yet', 'info')}
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">mic</span>
          </button>
          <button
            aria-label="Scan prescription"
            type="button"
            onClick={() => setIsPrescriptionModalOpen(true)}
            className="h-8 w-8 sm:w-auto sm:px-3 rounded-full bg-[#eaf2fd] text-[#0a5fc0] flex items-center justify-center gap-1.5 hover:bg-surface-container-high transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[19px]">photo_camera</span>
            <span className="hidden sm:inline text-[13px] font-semibold">Scan Rx</span>
          </button>
        </div>

        <SampleDataNotice className="mt-2 !rounded-lg !py-1.5">
          These medicines, pharmacies and prices are sample data. Orders are not sent to a real pharmacy and nothing is delivered.
        </SampleDataNotice>
      </section>

      {/* Prescription upload strip */}
      <section className="px-margin pt-2.5 lg:px-0 lg:pt-4">
        <div className="rounded-lg border border-[#cfd8e3] border-l-4 border-l-[#2f8f2a] bg-white px-3 py-2 flex items-center gap-3">
          <span className="material-symbols-outlined text-[22px] text-[#2f8f2a] shrink-0" aria-hidden="true">receipt_long</span>
          <div className="flex-1 min-w-0 leading-tight">
            <h2 className="text-[13px] font-bold text-on-surface">Have a prescription?</h2>
            <p className="text-[11px] text-on-surface-variant">Upload it to your records, then attach it at checkout.</p>
          </div>
          <Link
            to={`${USER_PATHS.recordUpload}?category=prescription`}
            className="shrink-0 h-8 px-3 rounded-lg bg-[#0a5fc0] text-white text-[12px] font-semibold flex items-center gap-1 hover:bg-[#084f9f] active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[16px]">upload_file</span>
            Upload
          </Link>
        </div>
      </section>

      {/* Category dropdown */}
      <section className="px-margin pt-2.5 lg:px-0 lg:pt-4" aria-label="Categories">
        <select
          aria-label="Category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="h-9 w-full md:w-60 rounded-lg border border-[#cfd8e3] bg-white px-3 text-[13px] text-on-surface outline-none focus:border-[#0a5fc0]"
        >
          {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.label}</option>)}
        </select>
      </section>

      {/* Product list */}
      <section className="px-margin pt-3 lg:px-0 lg:pt-6">
        <div className="flex items-baseline justify-between gap-3 mb-2">
          <h2 className="text-[15px] lg:text-lg font-bold text-on-surface">
            {selectedCategory === 'All' ? 'Popular medicines' : selectedCategory}
          </h2>
          <span className="text-[12px] text-on-surface-variant shrink-0">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {productsQuery.error && !productsQuery.data ? (
          <ErrorState error={productsQuery.error} onRetry={productsQuery.reload} title="Couldn't load medicines" />
        ) : productsQuery.isLoading ? (
          <LoadingState label="Loading medicines…" />
        ) : filteredProducts.length === 0 ? (
          <div className="py-10 px-6 text-center bg-white rounded-lg border border-[#cfd8e3]">
            <span className="material-symbols-outlined text-[32px] text-outline">search_off</span>
            <p className="text-[15px] font-semibold text-on-surface mt-1">No products found</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-3 text-sm font-semibold text-primary hover:underline"
            >
              Show all products
            </button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 lg:gap-3">
            {filteredProducts.map((med) => {
              const qty = cart[med.id] || 0;
              return (
                <li
                  key={med.id}
                  className="bg-white rounded-lg p-2.5 border border-[#cfd8e3] flex gap-2.5 hover:border-[#0a5fc0] transition-colors"
                >
                  <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-md bg-[#eaf2fd] shrink-0 overflow-hidden flex items-center justify-center">
                    {med.image ? <img className="w-full h-full object-cover" src={med.image} alt="" loading="lazy" /> : <span className="material-symbols-outlined text-[30px] text-outline">medication</span>}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start gap-2">
                      <h3 className="flex-1 min-w-0 text-[13px] leading-snug font-semibold text-on-surface truncate">
                        <Link to={productPath(med.id)} className="hover:underline">{med.name}</Link>
                      </h3>
                      {med.requiresRx && (
                        <span
                          title="Prescription required"
                          className="shrink-0 text-[10px] font-bold px-1.5 rounded bg-[#fdeaea] text-[#d32f2f]"
                        >
                          Rx
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-on-surface-variant truncate">{med.pack} · {med.manufacturer}</p>
                    <p className="text-[10px] text-outline truncate">{med.composition}</p>

                    <div className="mt-auto pt-1 flex items-end justify-between gap-2">
                      <div className="min-w-0 leading-tight">
                        <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                          <span className="text-[14px] font-bold text-on-surface">{formatPrice(med.price)}</span>
                          <span className="text-[11px] line-through text-outline">{formatPrice(med.mrp)}</span>
                        </div>
                        <span className="text-[10px] font-semibold text-[#2f8f2a]">{med.discountPercent}% off</span>
                      </div>

                      {qty > 0 ? (
                        <div className="h-7 rounded-md bg-[#0a5fc0] text-white flex items-center shrink-0">
                          <button
                            aria-label={`Remove one ${med.name}`}
                            type="button"
                            onClick={() => updateCartQuantity(med.id, -1)}
                            className="w-7 h-7 flex items-center justify-center rounded-l-md hover:bg-white/10"
                          >
                            <span className="material-symbols-outlined text-[16px]">remove</span>
                          </button>
                          <span className="min-w-[18px] text-center text-[13px] font-bold">{qty}</span>
                          <button
                            aria-label={`Add one more ${med.name}`}
                            type="button"
                            onClick={() => updateCartQuantity(med.id, 1)}
                            className="w-7 h-7 flex items-center justify-center rounded-r-md hover:bg-white/10"
                          >
                            <span className="material-symbols-outlined text-[16px]">add</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Add ${med.name} to cart`}
                          onClick={() => updateCartQuantity(med.id, 1)}
                          className="h-7 px-3.5 rounded-md border border-[#0a5fc0] text-[#0a5fc0] text-[12px] font-semibold shrink-0 hover:bg-[#0a5fc0] hover:text-white transition-colors"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Floating cart bar (sits above the mobile bottom nav) */}
      {cartCount > 0 && (
        <aside className="fixed z-30 inset-x-3 bottom-[68px] sm:inset-x-0 sm:mx-auto sm:max-w-[440px] lg:bottom-8">
          <div className="bg-[#0a3d7a] text-white rounded-xl pl-3 pr-1.5 py-1.5 shadow-[0_8px_20px_-6px_rgba(8,29,44,0.4)] flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[22px] text-primary-fixed-dim shrink-0">shopping_bag</span>
            <div className="flex-1 min-w-0 leading-tight">
              <p className="text-[12px] text-white/65 whitespace-nowrap">
                {cartCount} {cartCount === 1 ? 'item' : 'items'}
              </p>
              <p className="text-[15px] font-bold whitespace-nowrap">{formatPrice(cartTotal)}</p>
            </div>
            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              className="h-9 px-4 rounded-lg bg-[#2f9e2b] text-white text-[13px] font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap hover:bg-[#2a8a27] active:scale-95 transition-all"
            >
              View cart
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
          </div>
        </aside>
      )}
    </div>
  );
};

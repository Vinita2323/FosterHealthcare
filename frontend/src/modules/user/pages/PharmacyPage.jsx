import React, { useState } from 'react';
import { useHealth } from '../context/HealthContext';
import { pharmacyProducts } from '../data/mockData';

const formatPrice = (value) =>
  `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2
  })}`;

export const PharmacyPage = () => {
  const {
    cart,
    cartCount,
    cartTotal,
    updateCartQuantity,
    setIsPrescriptionModalOpen,
    setIsCartDrawerOpen,
    showToast
  } = useHealth();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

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
        p.manufacturer.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="flex flex-col w-full pb-44 lg:pb-28 lg:pt-8">
      {/* Search + trust line */}
      <section className="px-margin pt-space-md lg:px-0 lg:pt-0">
        <div className="flex items-center h-12 lg:h-14 bg-surface-container-lowest rounded-xl border border-[#dce4e8] pl-3.5 pr-1.5 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-all">
          <span className="material-symbols-outlined text-[#8a979c] text-[21px] shrink-0 mr-2.5">search</span>
          <input
            aria-label="Search medicines"
            className="flex-1 min-w-0 bg-transparent text-[15px] text-on-surface placeholder:text-[#9aa6ab] focus:outline-none"
            placeholder="Search medicines"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            aria-label="Voice search"
            type="button"
            onClick={() => showToast('Voice search ready...')}
            className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">mic</span>
          </button>
          <button
            aria-label="Scan prescription"
            type="button"
            onClick={() => setIsPrescriptionModalOpen(true)}
            className="h-9 w-9 sm:w-auto sm:px-3 rounded-lg bg-surface-container text-primary flex items-center justify-center gap-1.5 hover:bg-surface-container-high transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[19px]">photo_camera</span>
            <span className="hidden sm:inline text-[13px] font-semibold">Scan Rx</span>
          </button>
        </div>

        <div className="flex items-center gap-4 mt-3 px-0.5 text-[12px] font-medium text-on-surface-variant whitespace-nowrap overflow-x-auto no-scrollbar">
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] text-primary">bolt</span>
            Delivery in 60 mins
          </span>
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
              verified
            </span>
            100% genuine
          </span>
          <span className="hidden min-[400px]:flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] text-primary">local_pharmacy</span>
            Licensed pharmacists
          </span>
        </div>
      </section>

      {/* Prescription upload banner */}
      <section className="px-margin pt-space-md lg:px-0 lg:pt-6">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white p-4 sm:p-5 lg:p-7 flex items-center gap-4">
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/5 pointer-events-none" />
          <div className="hidden sm:flex w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-white/15 items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[30px] lg:text-[34px]">receipt_long</span>
          </div>
          <div className="relative flex-1 min-w-0">
            <h2 className="text-[17px] sm:text-lg lg:text-2xl font-bold leading-snug">Have a prescription?</h2>
            <p className="text-[13px] lg:text-[15px] text-white/80 mt-0.5 leading-snug">
              Upload it and we'll prepare your order.
            </p>
            <div className="hidden lg:flex items-center gap-4 mt-3 text-[13px] text-white/75">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-primary-fixed">verified_user</span>
                Govt. registered pharmacists
              </span>
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-primary-fixed">lock</span>
                Encrypted & private
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsPrescriptionModalOpen(true)}
            className="relative shrink-0 h-10 lg:h-11 px-4 lg:px-5 rounded-full bg-white text-primary text-sm font-semibold flex items-center gap-1.5 shadow-sm hover:bg-white/90 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            Upload
          </button>
        </div>
      </section>

      {/* Category chips */}
      <section className="pt-space-md lg:pt-8" aria-label="Categories">
        <div className="flex items-center gap-2 overflow-x-auto px-margin no-scrollbar lg:px-0 lg:flex-wrap lg:overflow-visible">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 h-9 px-3.5 rounded-full text-[13px] whitespace-nowrap flex items-center gap-1.5 transition-all ${
                  isSelected
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'bg-surface-container-lowest text-on-surface-variant font-medium border border-[#dce4e8] hover:bg-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{cat.icon}</span>
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Product list */}
      <section className="px-margin pt-space-lg lg:px-0 lg:pt-8">
        <div className="flex items-baseline justify-between gap-3 mb-3">
          <h2 className="text-[17px] lg:text-xl font-bold text-on-surface">
            {selectedCategory === 'All' ? 'Popular medicines' : selectedCategory}
          </h2>
          <span className="text-[12px] text-on-surface-variant shrink-0">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="py-10 px-6 text-center bg-surface-container-lowest rounded-2xl border border-surface-container">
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
          <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 lg:gap-4">
            {filteredProducts.map((med) => {
              const qty = cart[med.id] || 0;
              return (
                <li
                  key={med.id}
                  className="bg-surface-container-lowest rounded-2xl p-3 border border-surface-container flex gap-3 hover:shadow-md transition-shadow"
                >
                  <div className="w-[72px] h-[72px] lg:w-20 lg:h-20 rounded-xl bg-surface-container-low shrink-0 overflow-hidden flex items-center justify-center">
                    <img className="w-full h-full object-cover" src={med.image} alt="" loading="lazy" />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start gap-2">
                      <h3 className="flex-1 min-w-0 text-[14px] leading-snug font-semibold text-on-surface truncate">
                        {med.name}
                      </h3>
                      {med.requiresRx && (
                        <span
                          title="Prescription required"
                          className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-error-container text-on-error-container"
                        >
                          Rx
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-on-surface-variant truncate">{med.pack} · {med.manufacturer}</p>

                    <div className="mt-auto pt-1.5 flex items-end justify-between gap-2">
                      <div className="min-w-0 leading-tight">
                        <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                          <span className="text-[15px] font-bold text-on-surface">{formatPrice(med.price)}</span>
                          <span className="text-[12px] line-through text-outline">{formatPrice(med.mrp)}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-primary">{med.discountPercent}% off</span>
                      </div>

                      {qty > 0 ? (
                        <div className="h-8 rounded-lg bg-primary text-on-primary flex items-center shrink-0">
                          <button
                            aria-label={`Remove one ${med.name}`}
                            type="button"
                            onClick={() => updateCartQuantity(med.id, -1)}
                            className="w-8 h-8 flex items-center justify-center rounded-l-lg hover:bg-white/10"
                          >
                            <span className="material-symbols-outlined text-[16px]">remove</span>
                          </button>
                          <span className="min-w-[18px] text-center text-[13px] font-bold">{qty}</span>
                          <button
                            aria-label={`Add one more ${med.name}`}
                            type="button"
                            onClick={() => updateCartQuantity(med.id, 1)}
                            className="w-8 h-8 flex items-center justify-center rounded-r-lg hover:bg-white/10"
                          >
                            <span className="material-symbols-outlined text-[16px]">add</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Add ${med.name} to cart`}
                          onClick={() => updateCartQuantity(med.id, 1)}
                          className="h-8 px-4 rounded-lg border border-primary text-primary text-[13px] font-semibold shrink-0 hover:bg-primary hover:text-on-primary transition-colors"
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

      {/* Delivery guarantee */}
      <section className="px-margin pt-space-md lg:px-0 lg:pt-8">
        <div className="px-3.5 py-3 rounded-xl bg-surface-container-low flex items-center gap-3">
          <span className="material-symbols-outlined text-primary text-[22px] shrink-0">verified_user</span>
          <p className="text-[12px] text-on-surface-variant leading-snug">
            <span className="font-semibold text-on-surface">CuraSafe delivery</span> — tamper-proof, sanitised
            packaging on every order.
          </p>
        </div>
      </section>

      {/* Floating cart bar (sits above the mobile bottom nav) */}
      {cartCount > 0 && (
        <aside className="fixed z-30 inset-x-3 bottom-[92px] sm:inset-x-0 sm:mx-auto sm:max-w-[440px] lg:bottom-8">
          <div className="bg-inverse-surface text-white rounded-2xl pl-4 pr-1.5 py-1.5 shadow-[0_12px_32px_-8px_rgba(8,29,44,0.45)] flex items-center gap-3">
            <span className="material-symbols-outlined text-[22px] text-primary-fixed-dim shrink-0">shopping_bag</span>
            <div className="flex-1 min-w-0 leading-tight">
              <p className="text-[12px] text-white/65 whitespace-nowrap">
                {cartCount} {cartCount === 1 ? 'item' : 'items'}
              </p>
              <p className="text-[16px] font-bold whitespace-nowrap">{formatPrice(cartTotal)}</p>
            </div>
            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              className="h-11 px-5 rounded-xl bg-primary text-white text-sm font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap hover:bg-primary-container active:scale-95 transition-all"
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

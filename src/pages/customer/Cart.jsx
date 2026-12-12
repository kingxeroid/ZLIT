
import { useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  BadgePercent,
  Sparkles,
  TrendingDown,
} from "lucide-react";

import CartItem from "../../components/cart/CartItem";
import CartSummary from "../../components/cart/CartSummary";
import useCart from "../../hooks/useCart";

export default function Cart() {
  const navigate = useNavigate();

  const {
    items,
    subtotal,
    totalSaved,
    originalSubtotal,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const formatPrice = (amount) =>
    `₦${Number(amount || 0).toLocaleString("en-NG")}`;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zlit-red">
          YOUR SELECTION
        </p>

        <h1 className="mt-2 font-display text-3xl font-bold">
          Your bag.
        </h1>

        {items.length > 0 && (
          <p className="mt-2 text-xs text-zlit-muted">
            {items.length} product{items.length !== 1 ? "s" : ""} in your bag
          </p>
        )}
      </div>

      {!items.length ? (
        <div className="rounded-card bg-zlit-surface px-5 py-16 text-center">
          <ShoppingBag
            className="mx-auto text-zlit-muted"
            size={32}
          />

          <h2 className="mt-4 font-display text-xl font-bold">
            Your bag is empty
          </h2>

          <p className="mt-2 text-sm text-zlit-muted">
            Find something that fits your style.
          </p>

          <button
            onClick={() => navigate("/shop")}
            className="zl-primary mt-6"
          >
            Explore products
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* SAVINGS SUMMARY */}
          {totalSaved > 0 && (
            <div className="relative overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/[0.12] to-zlit-surface p-5 sm:p-6">
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-500/[0.07] blur-2xl" />

              <div className="relative flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-emerald-500/15 p-3">
                    <BadgePercent
                      size={23}
                      className="text-emerald-400"
                    />
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-emerald-300">
                      TOTAL AMOUNT SAVED
                    </p>

                    <h2 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
                      {formatPrice(totalSaved)}
                    </h2>

                    <p className="mt-1 text-[10px] text-white/50">
                      Your discounts across all cart items.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-2">
                  <TrendingDown
                    size={14}
                    className="text-emerald-400"
                  />
                  <span className="text-[10px] font-bold text-emerald-300">
                    You're saving
                  </span>
                </div>
              </div>

              <div className="relative mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4">
                <span className="text-[11px] text-white/50">
                  Original total
                </span>

                <span className="text-sm font-semibold text-white/50 line-through">
                  {formatPrice(originalSubtotal)}
                </span>
              </div>
            </div>
          )}

          <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
            <div className="rounded-card bg-zlit-surface px-4 sm:px-6">
              {items.map((item) => (
                <CartItem
                  key={`${item.id}-${item.selectedSize || "default"}`}
                  item={item}
                  onUpdateQuantity={updateQuantity}
                  onRemove={removeFromCart}
                />
              ))}
            </div>

            <CartSummary
              subtotal={subtotal}
              onCheckout={() => navigate("/checkout")}
            />
          </div>
        </div>
      )}
    </section>
  );
}

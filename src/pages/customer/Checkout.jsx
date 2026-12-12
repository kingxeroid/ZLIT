
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  ShieldCheck,
  ShoppingBag,
  AlertCircle,
  MessageCircle,
  Tag,
  Truck,
  Sparkles,
  X,
  MapPin,
  PackageCheck,
} from "lucide-react";

import useCart from "../../hooks/useCart";
import useAuth from "../../hooks/useAuth";

import Button from "../../components/common/Button";
import Input from "../../components/common/Input";

import { orderService } from "../../services/orderService";

const formatMoney = (amount) =>
  `₦${Number(amount || 0).toLocaleString("en-NG")}`;

function getItemDiscount(item) {
  const currentPrice = Number(item.price || 0);
  const originalPrice = Number(
    item.compare_price || item.comparePrice || 0
  );

  if (originalPrice <= currentPrice || originalPrice <= 0) {
    return { percentage: 0, saved: 0, originalPrice };
  }

  return {
    percentage: Math.round(
      ((originalPrice - currentPrice) / originalPrice) * 100
    ),
    saved: (originalPrice - currentPrice) * Number(item.quantity || 1),
    originalPrice,
  };
}

function CheckoutSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-10 sm:px-6">
      <div className="h-4 w-20 rounded bg-white/10" />
      <div className="mt-8 h-10 w-64 rounded bg-white/10" />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="space-y-5 rounded-3xl bg-[#242427] p-6"
            >
              <div className="h-5 w-40 rounded bg-white/10" />
              <div className="h-12 rounded-xl bg-white/10" />
              <div className="h-12 rounded-xl bg-white/10" />
              <div className="h-12 rounded-xl bg-white/10" />
            </div>
          ))}
        </div>

        <div className="h-96 rounded-3xl bg-[#242427]" />
      </div>
    </div>
  );
}

export default function Checkout() {
  const navigate = useNavigate();

  const { items, subtotal } = useCart();
  const { user, profile } = useAuth();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [redirecting, setRedirecting] = useState(false);

  const [deliveryFee, setDeliveryFee] = useState(0);
  const [loadingFee, setLoadingFee] = useState(true);

  const [form, setForm] = useState({
    fullName: profile?.full_name || "",
    email: user?.email || "",
    phone: profile?.phone || "",
    address: "",
    city: "",
    state: "",
    notes: "",
  });

  const orderSubtotal = Number(subtotal || 0);
  const orderTotal = orderSubtotal + Number(deliveryFee || 0);

  const discountSummary = useMemo(() => {
    return items.reduce(
      (summary, item) => {
        const discount = getItemDiscount(item);

        summary.totalSaved += discount.saved;

        if (discount.percentage > 0) {
          summary.discountedItems += 1;
        }

        return summary;
      },
      { totalSaved: 0, discountedItems: 0 }
    );
  }, [items]);

  useEffect(() => {
    let active = true;

    const loadDeliveryFee = async () => {
      try {
        setLoadingFee(true);

        const fee = await orderService.getDeliveryFee();

        if (active) setDeliveryFee(Number(fee || 0));
      } catch (err) {
        console.error("Delivery fee error:", err);

        if (active) {
          setError(
            "Unable to load the delivery fee. Please refresh and try again."
          );
        }
      } finally {
        if (active) setLoadingFee(false);
      }
    };

    loadDeliveryFee();

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!user) {
      navigate("/login");
      return;
    }

    if (!items?.length) {
      setError("Your cart is empty.");
      return;
    }

    if (loadingFee) {
      setError("Please wait while we load the delivery fee.");
      return;
    }

    if (
      !form.fullName.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim()
    ) {
      setError("Please complete all required delivery details.");
      return;
    }

    const whatsappWindow = window.open("", "_blank");

    try {
      setSubmitting(true);

      const whatsappNumber =
        await orderService.getCheckoutWhatsAppNumber();

      if (!whatsappNumber) {
        throw new Error(
          "The store WhatsApp number is not configured. Please contact the store."
        );
      }

      const session = await orderService.createCheckoutSession({
        customer: form,
        note: form.notes,
        deliveryFee,
      });

      if (!session?.id) {
        throw new Error("Could not create your checkout request.");
      }

      const response =
        await orderService.submitWhatsAppOrder(session.id);

      const request = response?.request || response?.data || response;

      const requestItems =
        request?.items?.length
          ? request.items
          : items.map((item) => ({
              product_name: item.name,
              quantity: item.quantity,
              unit_price: item.price,
              subtotal:
                Number(item.price) * Number(item.quantity),
              size: item.selectedSize,
              color: item.selectedColor,
            }));

      const reference =
        request?.id || request?.session_id || session.id;

      const messageLines = [
        "Hello ZLIT! I would like to place an order.",
        "",
        "NEW ORDER REQUEST",
        `Reference: ${reference}`,
        "",
        "CUSTOMER DETAILS",
        `Name: ${form.fullName}`,
        `Email: ${form.email || "Not provided"}`,
        `Phone: ${form.phone}`,
        "",
        "DELIVERY DETAILS",
        `Address: ${form.address}`,
        `City: ${form.city}`,
        `State: ${form.state}`,
        `Additional information: ${form.notes || "None"}`,
        "",
        "ORDER ITEMS",
      ];

      requestItems.forEach((item, index) => {
        const name = item.product_name || item.name || "Product";
        const quantity = Number(item.quantity || 1);
        const price = Number(item.unit_price ?? item.price ?? 0);

        messageLines.push(
          `${index + 1}. ${name}`,
          `   Quantity: ${quantity}`,
          `   Unit price: ${formatMoney(price)}`,
          `   Total: ${formatMoney(price * quantity)}`
        );

        if (item.size || item.selectedSize) {
          messageLines.push(`   Size: ${item.size || item.selectedSize}`);
        }

        if (item.color || item.selectedColor) {
          messageLines.push(`   Color: ${item.color || item.selectedColor}`);
        }

        messageLines.push("");
      });

      const savedSubtotal = Number(
        request?.subtotal ?? orderSubtotal
      );

      const savedDeliveryFee = Number(
        request?.delivery_fee ?? deliveryFee
      );

      const savedTotal = Number(
        request?.total_amount ??
          savedSubtotal + savedDeliveryFee
      );

      messageLines.push(
        "ORDER SUMMARY",
        `Subtotal: ${formatMoney(savedSubtotal)}`,
        `Delivery fee: ${formatMoney(savedDeliveryFee)}`,
        `TOTAL: ${formatMoney(savedTotal)}`,
        "",
        "Please confirm the availability of these items and my order.",
        "",
        "Thank you!"
      );

      const whatsappUrl =
        `https://wa.me/${whatsappNumber}?text=` +
        encodeURIComponent(messageLines.join("\n"));

      setRedirecting(true);

      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.location.href = whatsappUrl;
        navigate("/orders", { replace: true });
      } else {
        window.location.href = whatsappUrl;
      }
    } catch (err) {
      console.error("WhatsApp checkout error:", err);

      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.close();
      }

      setError(
        err?.message ||
          "We couldn't submit your order request. Please try again."
      );

      setSubmitting(false);
      setRedirecting(false);
    }
  };

  if (loadingFee && !error) {
    return <CheckoutSkeleton />;
  }

  if (!items?.length && !redirecting) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-[#242427] text-zlit-muted">
          <ShoppingBag size={32} />
        </div>

        <h2 className="mt-6 font-display text-2xl font-bold">
          Your cart is empty.
        </h2>

        <p className="mt-2 max-w-sm text-sm text-zlit-muted">
          Your next favourite piece is waiting. Explore the store and add
          something you love.
        </p>

        <Button onClick={() => navigate("/shop")} className="mt-7">
          Explore the store
        </Button>
      </div>
    );
  }

  if (redirecting) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-[#25D366]/10 text-[#25D366]">
          <MessageCircle size={38} />
        </div>

        <h2 className="mt-6 font-display text-2xl font-bold">
          Your order request is ready.
        </h2>

        <p className="mt-3 max-w-md text-sm leading-6 text-zlit-muted">
          Your request has been saved. WhatsApp is opening with your order
          details so you can contact the store.
        </p>

        <div className="mt-6 flex items-center gap-2 text-xs text-zlit-muted">
          <ShieldCheck size={16} className="text-emerald-400" />
          Your cart remains saved until confirmation.
        </div>

        <Button onClick={() => navigate("/orders")} className="mt-7">
          View my orders
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      {/* Header */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-zlit-muted transition hover:text-white"
      >
        <ArrowLeft size={16} />
        Back
      </button>

      <div className="relative mb-10 overflow-hidden rounded-[28px] bg-[#242427] p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-zlit-red/10 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.3em] text-zlit-red">
            <span className="h-1.5 w-1.5 rounded-full bg-zlit-red" />
            ZLIT CHECKOUT
          </div>

          <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-5xl">
            Almost yours.
          </h1>

          <p className="mt-3 max-w-lg text-sm leading-6 text-zlit-muted">
            Complete your delivery details and send your order request
            directly to the ZLIT team.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] font-semibold text-zlit-muted">
              {items.length} {items.length === 1 ? "ITEM" : "ITEMS"}
            </span>

            {discountSummary.totalSaved > 0 && (
              <span className="rounded-full bg-zlit-red/10 px-3 py-2 text-[10px] font-bold text-zlit-red">
                YOU SAVE {formatMoney(discountSummary.totalSaved)}
              </span>
            )}
          </div>
        </div>

        <ShoppingBag
          size={100}
          className="pointer-events-none absolute bottom-5 right-7 hidden text-white/[0.035] sm:block"
        />
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_390px]"
      >
        {/* Customer details */}
        <div className="space-y-6">
          <section className="rounded-[26px] border border-white/[0.06] bg-[#242427] p-5 sm:p-7">
            <div className="mb-7 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zlit-red/10 text-zlit-red">
                <MessageCircle size={18} />
              </div>

              <div>
                <h2 className="text-sm font-bold">Contact information</h2>
                <p className="mt-1 text-[10px] text-zlit-muted">
                  How should we reach you?
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <Input
                label="Full name"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />

              <Input
                label="Email address"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email"
              />

              <Input
                label="Phone number"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
                required
              />
            </div>
          </section>

          <section className="rounded-[26px] border border-white/[0.06] bg-[#242427] p-5 sm:p-7">
            <div className="mb-7 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zlit-red/10 text-zlit-red">
                <MapPin size={18} />
              </div>

              <div>
                <h2 className="text-sm font-bold">
                  Delivery information
                </h2>
                <p className="mt-1 text-[10px] text-zlit-muted">
                  Where should we deliver your order?
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <Input
                label="Redeemer's University campus address"
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Enter your campus address"
                required
              />

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Input
                  label="City"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="City"
                  required
                />

                <Input
                  label="State"
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  placeholder="State"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-300">
                  Additional delivery information
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Landmark, room number or other helpful details..."
                  className="w-full resize-none rounded-2xl border border-white/10 bg-[#171719] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-zlit-red"
                />
              </div>
            </div>
          </section>

          {error && (
            <div className="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-300">
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            disabled={submitting || loadingFee}
            className="w-full"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <LoaderCircle size={18} className="animate-spin" />
                Submitting request...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <MessageCircle size={18} />
                Submit order via WhatsApp
              </span>
            )}
          </Button>

          <p className="text-center text-[10px] leading-5 text-zlit-muted">
            Your order is not confirmed until the ZLIT team reviews and
            accepts your request.
          </p>
        </div>

        {/* Order summary */}
        <aside className="overflow-hidden rounded-[26px] border border-white/[0.06] bg-[#242427] lg:sticky lg:top-24">
          <div className="border-b border-white/[0.06] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Your order</h2>

              <span className="rounded-full bg-white/[0.05] px-3 py-1 text-[10px] font-bold text-zlit-muted">
                {items.length} ITEMS
              </span>
            </div>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            {items.map((item) => {
              const discount = getItemDiscount(item);

              return (
                <div key={item.id} className="flex gap-3">
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-[#171719]">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />

                    {discount.percentage > 0 && (
                      <span className="absolute bottom-1 left-1 rounded-md bg-zlit-red px-1.5 py-1 text-[8px] font-extrabold text-white">
                        -{discount.percentage}%
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-bold text-white">
                      {item.name}
                    </h3>

                    <p className="mt-1 text-[10px] text-zlit-muted">
                      Quantity: {item.quantity}
                    </p>

                    {item.selectedSize && (
                      <p className="mt-1 text-[10px] text-zlit-muted">
                        Size: {item.selectedSize}
                      </p>
                    )}

                    {item.selectedColor && (
                      <p className="mt-1 text-[10px] text-zlit-muted">
                        Color: {item.selectedColor}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-white">
                        {formatMoney(
                          Number(item.price) * Number(item.quantity)
                        )}
                      </span>

                      {discount.percentage > 0 && (
                        <span className="text-[10px] text-zlit-muted line-through">
                          {formatMoney(
                            discount.originalPrice * Number(item.quantity)
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Savings summary */}
          {discountSummary.totalSaved > 0 && (
            <div className="mx-5 rounded-2xl border border-zlit-red/20 bg-zlit-red/[0.07] p-4 sm:mx-6">
              <div className="flex items-center gap-2 text-zlit-red">
                <Sparkles size={15} />
                <span className="text-[10px] font-extrabold uppercase tracking-wider">
                  You're getting a deal
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] text-zlit-muted">
                    Total savings
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-white">
                    {formatMoney(discountSummary.totalSaved)}
                  </p>
                </div>

                <div className="rounded-xl bg-zlit-red px-3 py-2 text-center">
                  <p className="text-lg font-black text-white">
                    {discountSummary.discountedItems}
                  </p>
                  <p className="text-[8px] font-bold uppercase text-white/80">
                    Discounted
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Price breakdown */}
          <div className="mt-5 border-t border-white/[0.06] p-5 sm:p-6">
            <div className="space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-zlit-muted">Subtotal</span>
                <span className="font-semibold text-white">
                  {formatMoney(orderSubtotal)}
                </span>
              </div>

              {discountSummary.totalSaved > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <Tag size={13} />
                    You saved
                  </span>
                  <span className="font-semibold text-emerald-400">
                    -{formatMoney(discountSummary.totalSaved)}
                  </span>
                </div>
              )}

              <div className="flex justify-between text-xs">
                <span className="flex items-center gap-1.5 text-zlit-muted">
                  <Truck size={14} />
                  Delivery fee
                </span>
                <span className="font-semibold text-white">
                  {formatMoney(deliveryFee)}
                </span>
              </div>
            </div>

            <div className="mt-5 border-t border-white/[0.08] pt-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-white">
                    Total to pay
                  </p>
                  <p className="mt-1 text-[9px] text-zlit-muted">
                    Subject to order confirmation
                  </p>
                </div>

                <span className="text-xl font-black text-zlit-red">
                  {formatMoney(orderTotal)}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-2 text-[10px] text-zlit-muted">
                <ShieldCheck size={15} className="text-emerald-400" />
                Secure order request
              </div>

              <div className="flex items-center gap-2 text-[10px] text-zlit-muted">
                <PackageCheck size={15} className="text-zlit-red" />
                Seller confirms availability before processing
              </div>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}

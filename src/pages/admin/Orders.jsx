
import { useEffect, useState } from "react";
import {
  RefreshCw,
  Package,
  UserRound,
  MapPin,
  Phone,
  Mail,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  Clock,
  ClipboardList,
  CreditCard,
} from "lucide-react";

import { orderService } from "../../services/orderService";

const statuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

const formatMoney = (amount) =>
  `₦${Number(amount || 0).toLocaleString("en-NG")}`;

const formatAddress = (address) => {
  if (!address || typeof address !== "object") {
    return address || "No delivery address provided";
  }

  return [
    address.address_line1,
    address.address_line2,
    address.city,
    address.state,
    address.country,
  ].filter(Boolean).join(", ") || "No delivery address provided";
};

const getRequests = (result) => {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.requests)) return result.requests;
  if (Array.isArray(result?.data)) return result.data;
  return [];
};

export default function Orders() {
  const [activeTab, setActiveTab] = useState("awaiting");

  const [orders, setOrders] = useState([]);
  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const [orderData, requestData] = await Promise.all([
        orderService.listAll(),
        orderService.getWhatsAppRequests(),
      ]);

      setOrders(Array.isArray(orderData) ? orderData : []);
      setRequests(getRequests(requestData));
    } catch (e) {
      setError(e.message || "Could not load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const confirmRequest = async (request) => {
    const id = request.id || request.session_id;

    if (!id) {
      setError("This request has no valid session ID.");
      return;
    }

    const accepted = window.confirm(
      "Confirm this customer order? Stock will be checked and deducted, and the submitted quantities will be removed from the customer's cart."
    );

    if (!accepted) return;

    setBusy(id);
    setError("");
    setSuccess("");

    try {
      await orderService.confirmWhatsAppOrder(id);
      setSuccess("Order confirmed successfully.");
      await load();
      setActiveTab("history");
    } catch (e) {
      setError(e.message || "Could not confirm this order.");
    } finally {
      setBusy("");
    }
  };

  const rejectRequest = async (request) => {
    const id = request.id || request.session_id;

    if (!id) {
      setError("This request has no valid session ID.");
      return;
    }

    const reason = window.prompt(
      "Optional: Enter a reason for rejecting this request."
    );

    if (reason === null) return;

    const accepted = window.confirm(
      "Reject this request? The customer's cart and stock will remain unchanged."
    );

    if (!accepted) return;

    setBusy(id);
    setError("");
    setSuccess("");

    try {
      await orderService.rejectWhatsAppOrder(id, reason);
      setSuccess("Order request rejected.");
      await load();
    } catch (e) {
      setError(e.message || "Could not reject this request.");
    } finally {
      setBusy("");
    }
  };

  const changeStatus = async (order, status) => {
    setBusy(order.id);
    setError("");
    setSuccess("");

    try {
      await orderService.updateStatus(order.id, status);
      setSuccess("Order status updated.");
      await load();
    } catch (e) {
      setError(e.message || "Could not update order.");
    } finally {
      setBusy("");
    }
  };

  const openWhatsApp = (phone) => {
    if (!phone) return;

    const number = String(phone).replace(/\D/g, "");
    window.open(`https://wa.me/${number}`, "_blank");
  };

  const renderItems = (items = []) => (
    <div className="space-y-3">
      {items.length ? (
        items.map((item, index) => (
          <div
            key={item.id || item.cart_item_id || index}
            className="flex items-center gap-3 rounded-xl bg-zlit-bg p-3"
          >
            <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-zlit-surface">
              {item.product_image ? (
                <img
                  src={item.product_image}
                  alt={item.product_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Package size={17} className="text-zlit-muted" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {item.product_name}
              </p>

              <p className="mt-1 text-[10px] text-zlit-muted">
                Qty: {item.quantity}
              </p>

              {(item.size || item.color) && (
                <p className="mt-1 text-[10px] text-zlit-muted">
                  {[item.size && `Size: ${item.size}`, item.color && `Color: ${item.color}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>

            <p className="shrink-0 text-xs font-bold">
              {formatMoney(item.subtotal)}
            </p>
          </div>
        ))
      ) : (
        <p className="rounded-xl bg-zlit-bg p-4 text-xs text-zlit-muted">
          No products found.
        </p>
      )}
    </div>
  );

  const renderCustomer = (order) => (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <UserRound size={15} className="text-zlit-red" />
        <h3 className="text-xs font-bold uppercase tracking-wider">
          Customer information
        </h3>
      </div>

      <div className="space-y-3 rounded-xl bg-zlit-bg p-4">
        <div>
          <p className="text-[10px] text-zlit-muted">Full name</p>
          <p className="mt-1 text-sm font-semibold">
            {order.customer_name || "Not provided"}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 text-zlit-muted">
            <Phone size={13} />
            <p className="text-[10px]">Phone number</p>
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">{order.customer_phone || "Not provided"}</p>

            {order.customer_phone && (
              <button
                type="button"
                onClick={() => openWhatsApp(order.customer_phone)}
                className="rounded-full bg-zlit-surface px-3 py-2 text-[10px] font-semibold hover:bg-zlit-hover"
              >
                Open WhatsApp
              </button>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 text-zlit-muted">
            <Mail size={13} />
            <p className="text-[10px]">Email address</p>
          </div>
          <p className="mt-1 break-all text-sm">
            {order.customer_email || "No email provided"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <MapPin size={15} className="text-zlit-red" />
        <h3 className="text-xs font-bold uppercase tracking-wider">
          Delivery information
        </h3>
      </div>

      <div className="rounded-xl bg-zlit-bg p-4">
        <p className="text-[10px] text-zlit-muted">Delivery address</p>
        <p className="mt-2 text-sm leading-6">
          {formatAddress(order.shipping_address)}
        </p>

        {order.customer_note && (
          <div className="mt-4 border-t border-white/5 pt-3">
            <p className="text-[10px] text-zlit-muted">
              Customer notes
            </p>
            <p className="mt-2 text-xs leading-5">
              {order.customer_note}
            </p>
          </div>
        )}
      </div>
    </div>
  );

  const renderSummary = (order) => (
    <div className="rounded-xl bg-zlit-bg p-4">
      <div className="mb-3 flex items-center gap-2">
        <CreditCard size={15} className="text-zlit-red" />
        <h3 className="text-xs font-bold">Order summary</h3>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between gap-3">
          <span className="text-zlit-muted">Subtotal</span>
          <span>{formatMoney(order.subtotal)}</span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-zlit-muted">Discount</span>
          <span>{formatMoney(order.discount_amount)}</span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-zlit-muted">Delivery fee</span>
          <span>{formatMoney(order.delivery_fee)}</span>
        </div>

        <div className="flex justify-between gap-3 border-t border-white/5 pt-3 font-bold">
          <span>Total</span>
          <span className="text-zlit-red">
            {formatMoney(order.total_amount)}
          </span>
        </div>
      </div>

      {order.payment_status && (
        <div className="mt-4 border-t border-white/5 pt-3">
          <p className="text-[10px] text-zlit-muted">Payment status</p>
          <p className="mt-1 text-xs font-semibold capitalize">
            {order.payment_status}
          </p>
        </div>
      )}
    </div>
  );

  const renderCard = (order, isRequest = false) => {
    const id = order.id || order.session_id;
    const items = order.checkout_session_items || order.items || order.order_items || [];

    return (
      <div key={id} className="overflow-hidden rounded-card bg-zlit-surface">
        <div className="flex flex-col gap-3 border-b border-white/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <p className="text-sm font-bold">
              {order.order_number || `Request #${String(id).slice(0, 8)}`}
            </p>

            <p className="mt-1 text-[10px] text-zlit-muted">
              Submitted{" "}
              {order.created_at
                ? new Date(order.created_at).toLocaleString("en-NG")
                : "Recently"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div>
              <p className="text-[10px] text-zlit-muted">Order total</p>
              <p className="text-sm font-bold text-zlit-red">
                {formatMoney(order.total_amount)}
              </p>
            </div>

            <span className="rounded-full bg-orange-500/10 px-3 py-2 text-[10px] font-semibold capitalize text-orange-300">
              {isRequest ? "Awaiting seller" : order.status}
            </span>
          </div>
        </div>

        <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-2">
          {renderCustomer(order)}

          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <ShoppingBag size={15} className="text-zlit-red" />
              <h3 className="text-xs font-bold uppercase tracking-wider">
                Ordered products
              </h3>
            </div>

            {renderItems(items)}
            {renderSummary(order)}

            {isRequest ? (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={busy === id}
                  onClick={() => rejectRequest(order)}
                  className="flex items-center justify-center gap-2 rounded-full bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                >
                  <XCircle size={15} />
                  {busy === id ? "Working..." : "Reject"}
                </button>

                <button
                  type="button"
                  disabled={busy === id}
                  onClick={() => confirmRequest(order)}
                  className="flex items-center justify-center gap-2 rounded-full bg-green-500/10 px-4 py-3 text-xs font-semibold text-green-300 transition hover:bg-green-500/20 disabled:opacity-50"
                >
                  <CheckCircle2 size={15} />
                  {busy === id ? "Working..." : "Confirm"}
                </button>
              </div>
            ) : (
              <div className="space-y-2 pt-2">
                <label className="text-[10px] text-zlit-muted">
                  Update order status
                </label>

                <select
                  disabled={busy === order.id}
                  value={order.status}
                  onChange={(e) => changeStatus(order, e.target.value)}
                  className="w-full rounded-full border border-white/10 bg-zlit-bg px-4 py-3 text-xs capitalize outline-none focus:border-zlit-red disabled:opacity-50"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </section>
        </div>
      </div>
    );
  };

  const historyOrders = orders.filter(
    (order) => order.status !== "pending"
  );

  const pendingOrders = orders.filter(
    (order) => order.status === "pending"
  );

  const displayedHistory = [...pendingOrders, ...historyOrders];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">
            Orders
          </h1>
          <p className="mt-1 text-xs text-zlit-muted">
            Manage new customer requests and existing orders.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="rounded-full bg-zlit-surface p-3 transition hover:bg-zlit-hover disabled:opacity-50"
          aria-label="Refresh orders"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-zlit-surface p-4">
          <div className="flex items-center gap-2 text-orange-300">
            <Clock size={15} />
            <span className="text-[10px] font-semibold">
              Awaiting seller
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums">
            {requests.length}
          </p>
        </div>

        <div className="rounded-2xl bg-zlit-surface p-4">
          <div className="flex items-center gap-2 text-green-300">
            <ClipboardList size={15} />
            <span className="text-[10px] font-semibold">
              Order history
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums">
            {orders.length}
          </p>
        </div>
      </div>

      <div className="flex gap-2 rounded-full bg-zlit-surface p-1">
        <button
          type="button"
          onClick={() => setActiveTab("awaiting")}
          className={`flex-1 rounded-full px-3 py-3 text-xs font-semibold transition ${
            activeTab === "awaiting"
              ? "bg-zlit-red text-white"
              : "text-zlit-muted hover:text-white"
          }`}
        >
          Awaiting Orders ({requests.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`flex-1 rounded-full px-3 py-3 text-xs font-semibold transition ${
            activeTab === "history"
              ? "bg-zlit-red text-white"
              : "text-zlit-muted hover:text-white"
          }`}
        >
          Order History ({orders.length})
        </button>
      </div>

      {error && (
        <p className="rounded-xl bg-red-500/10 p-3 text-xs text-red-300">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-xl bg-green-500/10 p-3 text-xs text-green-300">
          {success}
        </p>
      )}

      {loading ? (
        <div className="rounded-card bg-zlit-surface p-10 text-center text-xs text-zlit-muted">
          Loading orders...
        </div>
      ) : activeTab === "awaiting" ? (
        requests.length ? (
          <div className="space-y-4">
            {requests.map((request) => renderCard(request, true))}
          </div>
        ) : (
          <div className="rounded-card bg-zlit-surface p-12 text-center">
            <Clock className="mx-auto text-zlit-muted" />
            <p className="mt-3 text-sm font-semibold">
              No awaiting orders
            </p>
            <p className="mt-1 text-xs text-zlit-muted">
              New WhatsApp checkout requests will appear here.
            </p>
          </div>
        )
      ) : displayedHistory.length ? (
        <div className="space-y-4">
          {displayedHistory.map((order) => renderCard(order))}
        </div>
      ) : (
        <div className="rounded-card bg-zlit-surface p-12 text-center">
          <Package className="mx-auto text-zlit-muted" />
          <p className="mt-3 text-sm font-semibold">
            No order history
          </p>
          <p className="mt-1 text-xs text-zlit-muted">
            Confirmed and processed orders will appear here.
          </p>
        </div>
      )}
    </div>
  );
}

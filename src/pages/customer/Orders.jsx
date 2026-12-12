
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  MessageCircle,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";
import { orderService } from "../../services/orderService";
import Loader from "../../components/common/Loader";

const statusStyles = {
  pending: "bg-yellow-500/10 text-yellow-400",
  awaiting_seller: "bg-yellow-500/10 text-yellow-400",
  needs_review: "bg-orange-500/10 text-orange-400",
  confirmed: "bg-blue-500/10 text-blue-400",
  processing: "bg-purple-500/10 text-purple-400",
  shipped: "bg-cyan-500/10 text-cyan-400",
  delivered: "bg-green-500/10 text-green-400",
  rejected: "bg-red-500/10 text-red-400",
  cancelled: "bg-red-500/10 text-red-400",
  refunded: "bg-gray-500/10 text-gray-400",
};

const money = (value) =>
  `₦${Number(value || 0).toLocaleString("en-NG")}`;

const dateLabel = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }) : "Date unavailable";

function SectionHeading({ icon: Icon, title, count }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Icon size={18} className="text-zlit-muted" />
        <h2 className="font-display text-lg font-bold">{title}</h2>
      </div>

      <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-zlit-muted">
        {count}
      </span>
    </div>
  );
}

function StatusBadge({ status }) {
  const normalized = String(status || "pending").toLowerCase();

  const label = normalized.replaceAll("_", " ");

  return (
    <span
      className={`rounded-full px-3 py-1 text-[10px] font-semibold capitalize ${
        statusStyles[normalized] || "bg-white/10 text-zlit-muted"
      }`}
    >
      {label}
    </span>
  );
}

function RequestCard({ request }) {
  const items = request.items || [];

  return (
    <div className="rounded-card bg-zlit-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">
            Request #{String(request.id).slice(0, 8)}
          </p>

          <p className="mt-1 text-xs text-zlit-muted">
            Submitted {dateLabel(request.created_at)}
          </p>
        </div>

        <StatusBadge status={request.status} />
      </div>

      <div className="mt-5 space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-3"
          >
            {item.product_image ? (
              <img
                src={item.product_image}
                alt={item.product_name}
                className="h-14 w-12 rounded-xl bg-black/20 object-cover"
              />
            ) : (
              <div className="flex h-14 w-12 items-center justify-center rounded-xl bg-white/5">
                <Package size={18} className="text-zlit-muted" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {item.product_name}
              </p>

              <p className="mt-1 text-xs text-zlit-muted">
                Qty: {item.quantity}
                {item.size ? ` · Size: ${item.size}` : ""}
                {item.color ? ` · ${item.color}` : ""}
              </p>
            </div>

            <p className="text-sm font-semibold">
              {money(item.subtotal)}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-white/5 pt-4">
        <span className="text-xs text-zlit-muted">
          Total amount
        </span>

        <span className="font-bold">
          {money(request.total_amount)}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-yellow-400">
        <Clock size={14} />
        Waiting for the store to review your request.
      </div>
    </div>
  );
}

function OrderCard({ order }) {
  const status = String(order.status || "pending").toLowerCase();

  return (
    <Link
      to={`/orders/${order.id}`}
      className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-zlit-surface p-5 transition hover:bg-zlit-hover"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-white/5 p-3">
          <Package size={20} className="text-zlit-muted" />
        </div>

        <div>
          <p className="text-sm font-semibold">
            Order #{order.order_number || String(order.id).slice(0, 8)}
          </p>

          <p className="mt-1 text-xs text-zlit-muted">
            {dateLabel(order.created_at)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <StatusBadge status={status} />

        <span className="text-sm font-bold">
          {money(order.total_amount)}
        </span>
      </div>
    </Link>
  );
}

export default function Orders() {
  const { user } = useAuth();

  const [orders, setOrders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async (isRefresh = false) => {
    if (!user?.id) return;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const [orderResult, requestResult] = await Promise.all([
        orderService.getMyOrders(user.id),
        orderService.getMyWhatsAppRequests(),
      ]);

      setOrders(Array.isArray(orderResult) ? orderResult : []);
      setRequests(Array.isArray(requestResult) ? requestResult : []);
    } catch (err) {
      console.error("Customer orders error:", err);

      setError(
        err.message || "Unable to load your orders."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  if (loading) return <Loader />;

  const awaitingRequests = requests.filter((request) =>
    ["awaiting_seller", "needs_review"].includes(
      String(request.status).toLowerCase()
    )
  );

  const rejectedRequests = requests.filter((request) =>
    String(request.status).toLowerCase() === "rejected"
  );

  const activeOrders = orders.filter((order) =>
    ["pending", "confirmed", "processing", "shipped"].includes(
      String(order.status).toLowerCase()
    )
  );

  const completedOrders = orders.filter((order) =>
    String(order.status).toLowerCase() === "delivered"
  );

  const cancelledOrders = orders.filter((order) =>
    ["cancelled", "refunded"].includes(
      String(order.status).toLowerCase()
    )
  );

  const hasOrders =
    awaitingRequests.length ||
    rejectedRequests.length ||
    activeOrders.length ||
    completedOrders.length ||
    cancelledOrders.length;

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zlit-red">
            YOUR ACCOUNT
          </p>

          <h1 className="mt-2 font-display text-3xl font-bold">
            My orders.
          </h1>

          <p className="mt-2 text-sm text-zlit-muted">
            Track your requests and orders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadOrders(true)}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-full bg-zlit-surface px-4 py-2 text-xs text-zlit-muted transition hover:text-white disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-2xl bg-zlit-red/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {!hasOrders ? (
        <div className="rounded-card bg-zlit-surface px-5 py-16 text-center">
          <Package
            className="mx-auto text-zlit-muted"
            size={34}
          />

          <h2 className="mt-4 font-display text-xl font-bold">
            No orders yet
          </h2>

          <p className="mt-2 text-sm text-zlit-muted">
            Your orders and submitted requests will appear here.
          </p>

          <Link
            to="/shop"
            className="zl-primary mt-6 inline-flex"
          >
            Explore the store
          </Link>
        </div>
      ) : (
        <div className="space-y-9">
          {awaitingRequests.length > 0 && (
            <section>
              <SectionHeading
                icon={MessageCircle}
                title="Awaiting confirmation"
                count={awaitingRequests.length}
              />

              <div className="space-y-3">
                {awaitingRequests.map((request) => (
                  <RequestCard
                    key={request.id}
                    request={request}
                  />
                ))}
              </div>
            </section>
          )}

          {activeOrders.length > 0 && (
            <section>
              <SectionHeading
                icon={Package}
                title="Active orders"
                count={activeOrders.length}
              />

              <div className="space-y-3">
                {activeOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                  />
                ))}
              </div>
            </section>
          )}

          {completedOrders.length > 0 && (
            <section>
              <SectionHeading
                icon={CheckCircle2}
                title="Completed orders"
                count={completedOrders.length}
              />

              <div className="space-y-3">
                {completedOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                  />
                ))}
              </div>
            </section>
          )}

          {(rejectedRequests.length > 0 ||
            cancelledOrders.length > 0) && (
            <section>
              <SectionHeading
                icon={XCircle}
                title="Rejected / cancelled"
                count={
                  rejectedRequests.length + cancelledOrders.length
                }
              />

              <div className="space-y-3">
                {rejectedRequests.map((request) => (
                  <RequestCard
                    key={request.id}
                    request={request}
                  />
                ))}

                {cancelledOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </section>
  );
}


import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  Package,
  Image as ImageIcon,
  Eye,
  EyeOff,
  AlertTriangle,
  Tag,
} from "lucide-react";

import useProducts from "../../hooks/useProducts";
import { productService } from "../../services/productService";
import { adminService } from "../../services/adminService";

function ProductSkeleton() {
  return (
    <div className="overflow-hidden rounded-[24px] bg-zlit-surface animate-pulse">
      <div className="aspect-[4/3] bg-white/[0.06]" />

      <div className="space-y-4 p-4">
        <div className="h-3 w-3/4 rounded-full bg-white/[0.08]" />
        <div className="h-3 w-1/2 rounded-full bg-white/[0.05]" />

        <div className="flex items-center justify-between">
          <div className="h-5 w-24 rounded-full bg-white/[0.08]" />
          <div className="h-5 w-14 rounded-full bg-white/[0.05]" />
        </div>

        <div className="h-10 rounded-xl bg-white/[0.05]" />
      </div>
    </div>
  );
}

function ProductSkeletonGrid() {
  return (
    <div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
      aria-busy="true"
      aria-label="Loading products"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <ProductSkeleton key={index} />
      ))}
    </div>
  );
}

export default function Products() {
  const navigate = useNavigate();

  const { products, loading, error, refresh } = useProducts({
    admin: true,
  });

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [workingId, setWorkingId] = useState(null);
  const [actionError, setActionError] = useState("");

  const filtered = useMemo(() => {
    return products.filter((product) => {
      const matches =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        (product.sku || "").toLowerCase().includes(search.toLowerCase());

      const status =
        filter === "all" ||
        (filter === "active" ? product.is_active : !product.is_active);

      return matches && status;
    });
  }, [products, search, filter]);

  const remove = async (product) => {
    if (!window.confirm(`Delete ${product.name}? This cannot be undone.`)) {
      return;
    }

    setWorkingId(product.id);
    setActionError("");

    try {
      await productService.remove(product.id);

      await adminService.log(
        "delete",
        "product",
        product.id,
        `Deleted ${product.name}`
      );

      await refresh();
    } catch (e) {
      setActionError(e.message || "Could not delete product.");
    } finally {
      setWorkingId(null);
    }
  };

  const activeCount = products.filter((p) => p.is_active).length;
  const inactiveCount = products.length - activeCount;
  const lowStockCount = products.filter(
    (p) => Number(p.stock) < 5
  ).length;

  const formatPrice = (price) =>
    `₦${Number(price || 0).toLocaleString("en-NG")}`;

  return (
    <div className="space-y-7">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-zlit-red" />
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-zlit-red">
              Store management
            </p>
          </div>

          <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
            Products
          </h1>

          <p className="mt-1 text-xs text-zlit-muted">
            Manage your products, pricing and inventory.
          </p>
        </div>

        <button
          onClick={() => navigate("/admin/products/add")}
          className="zl-primary inline-flex items-center gap-2"
        >
          <Plus size={16} />
          Add product
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[22px] bg-zlit-surface p-4 sm:p-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-zlit-muted">
            <Package size={17} />
          </div>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-zlit-muted">
            Total products
          </p>
          <p className="mt-1 text-2xl font-bold">
            {products.length}
          </p>
        </div>

        <div className="rounded-[22px] bg-zlit-surface p-4 sm:p-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-500/10 text-green-400">
            <Eye size={17} />
          </div>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-zlit-muted">
            Active
          </p>
          <p className="mt-1 text-2xl font-bold">
            {activeCount}
          </p>
        </div>

        <div className="rounded-[22px] bg-zlit-surface p-4 sm:p-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-zlit-muted">
            <EyeOff size={17} />
          </div>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-zlit-muted">
            Inactive
          </p>
          <p className="mt-1 text-2xl font-bold">
            {inactiveCount}
          </p>
        </div>

        <div className="rounded-[22px] bg-zlit-surface p-4 sm:p-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zlit-red/10 text-zlit-red">
            <AlertTriangle size={17} />
          </div>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-zlit-muted">
            Low stock
          </p>
          <p className="mt-1 text-2xl font-bold">
            {lowStockCount}
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="rounded-[22px] bg-zlit-surface p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-zlit-muted"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name or SKU..."
              className="zl-input w-full pl-11"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="min-w-0 flex-1 rounded-pill border border-white/10 bg-[#171719] px-4 py-3 text-xs outline-none focus:border-zlit-red/50 sm:flex-none"
            >
              <option value="all">All products</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive / draft</option>
            </select>

            <button
              onClick={refresh}
              disabled={loading}
              className="flex shrink-0 items-center justify-center gap-2 rounded-pill bg-white/[0.06] px-4 py-3 text-xs transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={loading ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Errors */}
      {(error || actionError) && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-300">
          {actionError || error}
        </div>
      )}

      {/* Products heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">Your catalogue</h2>
          <p className="mt-1 text-[11px] text-zlit-muted">
            {loading
              ? "Loading your products..."
              : `${filtered.length} products found`}
          </p>
        </div>

        <span className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-semibold text-zlit-muted">
          {filter === "all"
            ? "All products"
            : filter === "active"
              ? "Active products"
              : "Inactive products"}
        </span>
      </div>

      {/* Loading skeleton */}
      {loading ? (
        <ProductSkeletonGrid />
      ) : filtered.length ? (

        /* Independent product cards */
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((product) => {
            const image =
              product.image_url ||
              "https://placehold.co/600x450/242427/F4F4F4?text=ZLIT";

            const isWorking = workingId === product.id;
            const isLowStock = Number(product.stock) < 5;

            return (
              <article
                key={product.id}
                className="group min-w-0 overflow-hidden rounded-[24px] bg-zlit-surface transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/20"
              >
                {/* Large image */}
                <div className="relative aspect-[4/3] overflow-hidden bg-[#1c1c1e]">
                  <img
                    src={image}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />

                  {!product.image_url && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <ImageIcon
                        size={35}
                        className="text-white/20"
                      />
                    </div>
                  )}

                  {/* Status */}
                  <div className="absolute left-3 top-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider backdrop-blur-md ${
                        product.is_active
                          ? "bg-green-500/90 text-white"
                          : "bg-black/70 text-white"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {product.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {/* Stock warning */}
                  {isLowStock && (
                    <div className="absolute right-3 top-3">
                      <span className="rounded-full bg-red-500/90 px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-white">
                        {Number(product.stock) <= 0
                          ? "Out of stock"
                          : "Low stock"}
                      </span>
                    </div>
                  )}

                  {/* Image overlay */}
                  <div className="absolute inset-x-0 bottom-0 flex translate-y-2 items-center justify-between bg-gradient-to-t from-black/80 to-transparent px-4 pb-4 pt-10 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    <span className="text-[10px] font-semibold text-white/80">
                      {product.sku || "No SKU"}
                    </span>

                    <span className="text-[10px] font-semibold text-white/80">
                      {product.category_name || "Uncategorised"}
                    </span>
                  </div>
                </div>

                {/* Product information */}
                <div className="space-y-4 p-4 sm:p-5">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold transition group-hover:text-zlit-red sm:text-base">
                      {product.name}
                    </h3>

                    <p className="mt-1 truncate text-[10px] text-zlit-muted">
                      {product.category_name || "No category"} 
                      {product.sku ? ` · ${product.sku}` : ""}
                    </p>
                  </div>

                  {/* Price and stock */}
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-zlit-muted">
                        Selling price
                      </p>
                      <p className="mt-1 font-display text-xl font-bold">
                        {formatPrice(product.price)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-zlit-muted">
                        Inventory
                      </p>

                      <p
                        className={`mt-1 text-sm font-bold ${
                          isLowStock ? "text-red-400" : "text-white"
                        }`}
                      >
                        {product.stock ?? 0} units
                      </p>
                    </div>
                  </div>

                  {/* Product actions */}
                  <div className="flex gap-2 border-t border-white/[0.06] pt-4">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/admin/products/edit/${product.id}`)
                      }
                      className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-white/[0.07] px-3 py-3 text-[11px] font-semibold transition hover:bg-white/[0.12]"
                    >
                      <Pencil size={14} />
                      Edit product
                    </button>

                    <button
                      type="button"
                      disabled={isWorking}
                      onClick={() => remove(product)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-400 transition hover:bg-red-500/20 disabled:opacity-40"
                      aria-label={`Delete ${product.name}`}
                    >
                      {isWorking ? (
                        <RefreshCw size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Empty state */
        <div className="rounded-[28px] bg-zlit-surface px-5 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.05] text-zlit-muted">
            <Package size={27} />
          </div>

          <h3 className="mt-5 font-display text-lg font-bold">
            {search || filter !== "all"
              ? "No matching products"
              : "No products yet"}
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-zlit-muted">
            {search || filter !== "all"
              ? "Try changing your search or filter to find your products."
              : "Your catalogue is empty. Add your first product to get started."}
          </p>

          {search || filter !== "all" ? (
            <button
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              className="zl-primary mt-6 inline-flex items-center gap-2"
            >
              <RefreshCw size={14} />
              Clear filters
            </button>
          ) : (
            <button
              onClick={() => navigate("/admin/products/add")}
              className="zl-primary mt-6 inline-flex items-center gap-2"
            >
              <Plus size={15} />
              Add your first product
            </button>
          )}
        </div>
      )}
    </div>
  );
}

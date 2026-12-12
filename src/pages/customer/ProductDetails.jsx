
import { useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  Layers3,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  ShieldCheck,
  Truck,
  Tag,
} from "lucide-react";

import ProductGallery from "../../components/products/ProductGallery";
import ProductDetailsInfo from "../../components/products/ProductDetailsInfo";
import ProductGrid from "../../components/products/ProductGrid";

import { productService } from "../../services/productService";
import { supabase } from "../../services/supabase";

import useProducts from "../../hooks/useProducts";
import useCart from "../../hooks/useCart";
import useWishlist from "../../hooks/useWishlist";

function Skeleton({ className = "" }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-white/[0.06] ${className}`}
    />
  );
}

function ProductDetailsSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center gap-2">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-3" />
        <Skeleton className="h-3 w-24" />
      </div>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        {/* Gallery skeleton */}
        <div className="space-y-3">
          <Skeleton className="aspect-[4/5] w-full rounded-[28px]" />

          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton
                key={index}
                className="aspect-square rounded-2xl"
              />
            ))}
          </div>
        </div>

        {/* Information skeleton */}
        <div className="space-y-6 lg:py-6">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-4/5 rounded-lg" />
          <Skeleton className="h-5 w-2/3" />

          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-5 w-24" />
          </div>

          <Skeleton className="h-20 w-full rounded-2xl" />

          <div className="space-y-3 border-t border-white/[0.06] pt-6">
            <Skeleton className="h-4 w-28" />
            <div className="flex gap-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className="h-10 w-12 rounded-xl"
                />
              ))}
            </div>
          </div>

          <Skeleton className="h-14 w-full rounded-full" />
          <Skeleton className="h-12 w-full rounded-full" />

          <div className="grid grid-cols-2 gap-3 pt-3">
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
          </div>
        </div>
      </div>

      {/* Related products skeleton */}
      <div className="mt-20">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="mt-3 h-8 w-64" />

        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="aspect-[4/5] rounded-[24px]" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-2/5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function EmptyProductState({ error, onRetry }) {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-7xl flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-zlit-red/10 text-zlit-red">
        <ShoppingBag size={27} />
      </div>

      <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.3em] text-zlit-red">
        ZLIT STORE
      </p>

      <h1 className="mt-3 font-display text-3xl font-bold">
        Product unavailable.
      </h1>

      <p className="mt-3 max-w-sm text-sm leading-6 text-zlit-muted">
        {error || "This product may have been removed or is no longer available."}
      </p>

      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full bg-zlit-red px-6 py-3 text-xs font-bold text-white transition hover:bg-red-700"
        >
          <RefreshCw size={14} />
          Try again
        </button>

        <Link
          to="/shop"
          className="inline-flex items-center gap-2 rounded-full border border-white/10 px-6 py-3 text-xs font-bold transition hover:border-white/30"
        >
          Browse products
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [collections, setCollections] = useState([]);
  const [relatedIds, setRelatedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [relatedLoading, setRelatedLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  const { products: allProducts } = useProducts();
  const { addToCart } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (type, message) => {
    setToast({ type, message });
  };

  useEffect(() => {
    let active = true;

    const loadProduct = async () => {
      setLoading(true);
      setRelatedLoading(true);
      setError("");
      setProduct(null);
      setCollections([]);
      setRelatedIds([]);

      try {
        const data = await productService.getById(id);

        if (!active) return;

        if (!data) throw new Error("This product could not be found.");

        setProduct(data);

        const { data: assignments, error: assignmentError } =
          await supabase
            .from("collection_products")
            .select("collection_id")
            .eq("product_id", id);

        if (assignmentError) throw assignmentError;

        if (!active) return;

        const collectionIds = [
          ...new Set((assignments || []).map((item) => item.collection_id)),
        ];

        if (!collectionIds.length) return;

        const [collectionResult, relatedResult] = await Promise.all([
          supabase
            .from("collections")
            .select("id, name, description")
            .in("id", collectionIds),

          supabase
            .from("collection_products")
            .select("product_id")
            .in("collection_id", collectionIds)
            .neq("product_id", id),
        ]);

        if (!active) return;

        if (collectionResult.error) throw collectionResult.error;
        if (relatedResult.error) throw relatedResult.error;

        setCollections(collectionResult.data || []);

        setRelatedIds([
          ...new Set(
            (relatedResult.data || []).map((item) => item.product_id)
          ),
        ]);
      } catch (err) {
        if (active) {
          console.error("Product loading failed:", err);
          setError(err.message || "Product not found.");
        }
      } finally {
        if (active) {
          setLoading(false);
          setRelatedLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      active = false;
    };
  }, [id, retryKey]);

  const relatedProducts = useMemo(() => {
    return allProducts
      .filter(
        (item) =>
          relatedIds.includes(item.id) &&
          item.id !== product?.id &&
          item.is_active !== false
      )
      .slice(0, 5);
  }, [allProducts, relatedIds, product]);

  const currentPrice = Number(product?.price || 0);
  const originalPrice = Number(product?.compare_price || 0);

  const discount =
    originalPrice > currentPrice && originalPrice > 0
      ? Math.round(
          ((originalPrice - currentPrice) / originalPrice) * 100
        )
      : 0;

  const savedAmount = discount > 0
    ? originalPrice - currentPrice
    : 0;

  const handleAddToCart = async (...args) => {
    try {
      const result = await addToCart(...args);

      if (result === false) {
        notify("error", "Could not add this item to your cart.");
        return;
      }

      notify("success", "Added to your cart.");
    } catch (err) {
      notify("error", err.message || "Unable to add item to cart.");
    }
  };

  const handleToggleWishlist = async (...args) => {
    try {
      const result = await toggleWishlist(...args);

      if (result === false) {
        notify("error", "Could not update your wishlist.");
        return;
      }

      notify("success", "Wishlist updated.");
    } catch (err) {
      notify("error", err.message || "Unable to update wishlist.");
    }
  };

  if (loading) {
    return <ProductDetailsSkeleton />;
  }

  if (error || !product) {
    return (
      <EmptyProductState
        error={error}
        onRetry={() => setRetryKey((value) => value + 1)}
      />
    );
  }

  return (
    <>
      {/* Toast notification */}
      <div className="pointer-events-none fixed right-4 top-4 z-[300] w-[calc(100%-2rem)] max-w-sm">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.message}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              className={`pointer-events-auto flex items-center gap-3 rounded-2xl border p-4 shadow-xl backdrop-blur-xl ${
                toast.type === "success"
                  ? "border-emerald-500/20 bg-[#17231e]/95 text-emerald-400"
                  : "border-red-500/20 bg-[#251719]/95 text-red-400"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2 size={19} className="shrink-0" />
              ) : (
                <AlertCircle size={19} className="shrink-0" />
              )}

              <p className="flex-1 text-sm text-white">
                {toast.message}
              </p>

              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-zlit-muted transition hover:text-white"
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Breadcrumb */}
      <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-zlit-muted">
          <Link to="/" className="transition hover:text-white">
            Home
          </Link>
          <span>/</span>
          <Link to="/shop" className="transition hover:text-white">
            Shop
          </Link>
          <span>/</span>
          <span className="max-w-[180px] truncate text-white">
            {product.name}
          </span>
        </div>
      </div>

      {/* Main product section */}
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8">

        {/* Gallery */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="min-w-0"
        >
          <ProductGallery
            images={product.images}
            productName={product.name}
          />
        </motion.div>

        {/* Product information */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="min-w-0 lg:py-5"
        >
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-zlit-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-zlit-red" />
              ZLIT ORIGINAL
            </span>

            {discount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-zlit-red px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                <Tag size={11} />
                {discount}% OFF
              </span>
            )}
          </div>

          <ProductDetailsInfo
            product={product}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            wishlisted={isWishlisted(product.id)}
          />

          {/* Savings panel */}
          {discount > 0 && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-zlit-red/20 bg-zlit-red/[0.06] p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zlit-red">
                  Special price
                </p>

                <p className="mt-1 text-xs text-zlit-muted">
                  You're saving on this piece.
                </p>
              </div>

              <div className="text-right">
                <p className="text-lg font-extrabold text-white">
                  ₦{savedAmount.toLocaleString("en-NG")}
                </p>

                <p className="text-[10px] font-bold text-zlit-red">
                  SAVE {discount}%
                </p>
              </div>
            </div>
          )}

          {/* Trust information */}
          <div className="mt-7 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <ShieldCheck size={18} className="text-zlit-red" />

              <p className="mt-3 text-xs font-bold">
                Secure ordering
              </p>

              <p className="mt-1 text-[10px] leading-5 text-zlit-muted">
                Order directly with ZLIT.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <Truck size={18} className="text-zlit-red" />

              <p className="mt-3 text-xs font-bold">
                Delivery available
              </p>

              <p className="mt-1 text-[10px] leading-5 text-zlit-muted">
                Delivery fee shown at checkout.
              </p>
            </div>
          </div>

          {/* Collections */}
          {collections.length > 0 && (
            <div className="mt-8 border-t border-white/10 pt-6">
              <div className="mb-4 flex items-center gap-2">
                <Layers3 size={17} className="text-zlit-red" />

                <h3 className="text-[10px] font-bold uppercase tracking-[0.2em]">
                  Part of these collections
                </h3>
              </div>

              <div className="flex flex-wrap gap-2">
                {collections.map((collection) => (
                  <Link
                    key={collection.id}
                    to={`/shop?collection=${collection.id}`}
                    className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-4 py-2.5 text-xs font-semibold transition hover:border-zlit-red/50 hover:bg-zlit-red/10"
                  >
                    {collection.name}

                    <ArrowRight
                      size={12}
                      className="transition group-hover:translate-x-1"
                    />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </section>

      {/* Related products */}
      {(relatedLoading || relatedProducts.length > 0) && (
        <section className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 lg:px-8">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-zlit-red" />

                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-zlit-red">
                  YOU MAY ALSO LIKE
                </p>
              </div>

              <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                More to explore.
              </h2>

              <p className="mt-2 text-xs text-zlit-muted">
                Discover more pieces from the ZLIT collection.
              </p>
            </div>

            {collections[0] && (
              <Link
                to={`/shop?collection=${collections[0].id}`}
                className="flex shrink-0 items-center gap-2 text-xs font-semibold text-zlit-muted transition hover:text-white"
              >
                View all
                <ArrowRight size={14} />
              </Link>
            )}
          </div>

          {relatedLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="space-y-3">
                  <Skeleton className="aspect-[4/5] rounded-[24px]" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-2/5" />
                </div>
              ))}
            </div>
          ) : (
            <ProductGrid
              products={relatedProducts}
              onProductClick={(item) =>
                navigate(`/product/${item.id}`)
              }
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlist}
              wishlistIds={relatedProducts
                .filter((item) => isWishlisted(item.id))
                .map((item) => item.id)}
            />
          )}
        </section>
      )}
    </>
  );
}

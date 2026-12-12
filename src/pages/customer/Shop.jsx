
import { useMemo, useState, useEffect } from "react";
import {
  Search,
  Layers3,
  ArrowLeft,
  X,
  SlidersHorizontal,
  ShoppingBag,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import ProductGrid from "../../components/products/ProductGrid";
import ProductFilters from "../../components/products/ProductFilters";

import useProducts from "../../hooks/useProducts";
import useWishlist from "../../hooks/useWishlist";
import useCart from "../../hooks/useCart";

import { categoryService } from "../../services/categoryService";
import { supabase } from "../../services/supabase";

function ProductSkeleton() {
  return (
    <div className="min-w-0 animate-pulse">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-zlit-surface">
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.035] via-transparent to-white/[0.02]" />

        <div className="absolute left-3 top-3 h-6 w-16 rounded-full bg-white/[0.07]" />

        <div className="absolute bottom-3 right-3 h-10 w-10 rounded-full bg-white/[0.07]" />
      </div>

      <div className="mt-4 space-y-3">
        <div className="h-3.5 w-3/4 rounded-full bg-white/[0.08]" />

        <div className="flex items-center gap-3">
          <div className="h-3 w-20 rounded-full bg-white/[0.09]" />
          <div className="h-3 w-14 rounded-full bg-white/[0.05]" />
        </div>
      </div>
    </div>
  );
}

function ProductSkeletonGrid() {
  return (
    <div
      className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4"
      aria-label="Loading products"
      aria-busy="true"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <ProductSkeleton key={index} />
      ))}
    </div>
  );
}

export default function Shop() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const collectionId = searchParams.get("collection");

  const { products, loading, error } = useProducts();

  const [collection, setCollection] = useState(null);
  const [collectionIds, setCollectionIds] = useState(null);
  const [collectionLoading, setCollectionLoading] = useState(false);
  const [collectionError, setCollectionError] = useState("");

  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");

  const [filters, setFilters] = useState({
    category: "",
    sort: "",
    minPrice: "",
    maxPrice: "",
  });

  const { toggleWishlist, isWishlisted } = useWishlist();
  const { addToCart } = useCart();

  useEffect(() => {
    let active = true;

    categoryService
      .list()
      .then((data) => {
        if (active) setCategories(data || []);
      })
      .catch(console.error);

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadCollection = async () => {
      if (!collectionId) {
        setCollection(null);
        setCollectionIds(null);
        setCollectionError("");
        setCollectionLoading(false);
        return;
      }

      setCollection(null);
      setCollectionIds([]);
      setCollectionError("");
      setCollectionLoading(true);

      try {
        const [collectionResult, assignmentsResult] = await Promise.all([
          supabase
            .from("collections")
            .select("id, name, description")
            .eq("id", collectionId)
            .maybeSingle(),

          supabase
            .from("collection_products")
            .select("product_id")
            .eq("collection_id", collectionId),
        ]);

        if (collectionResult.error) throw collectionResult.error;
        if (assignmentsResult.error) throw assignmentsResult.error;

        if (!active) return;

        setCollection(collectionResult.data || null);

        setCollectionIds(
          (assignmentsResult.data || []).map((item) => item.product_id)
        );
      } catch (err) {
        if (active) {
          console.error("Collection loading failed:", err);
          setCollectionError(
            err.message || "Could not load this collection."
          );
        }
      } finally {
        if (active) setCollectionLoading(false);
      }
    };

    loadCollection();

    return () => {
      active = false;
    };
  }, [collectionId]);

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const matchesCollection =
        !collectionId || (collectionIds || []).includes(product.id);

      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        !filters.category || product.category_id === filters.category;

      const matchesMin =
        !filters.minPrice ||
        Number(product.price) >= Number(filters.minPrice);

      const matchesMax =
        !filters.maxPrice ||
        Number(product.price) <= Number(filters.maxPrice);

      return (
        matchesCollection &&
        matchesSearch &&
        matchesCategory &&
        matchesMin &&
        matchesMax
      );
    });

    if (filters.sort === "price-low") {
      result.sort((a, b) => a.price - b.price);
    }

    if (filters.sort === "price-high") {
      result.sort((a, b) => b.price - a.price);
    }

    if (filters.sort === "newest") {
      result.sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
    }

    if (filters.sort === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [products, search, filters, collectionId, collectionIds]);

  const resetFilters = () => {
    setSearch("");
    setFilters({
      category: "",
      sort: "",
      minPrice: "",
      maxPrice: "",
    });
  };

  const isCollectionPage = Boolean(collectionId);

  const activeFilterCount = [
    filters.category,
    filters.minPrice,
    filters.maxPrice,
  ].filter(Boolean).length;

  const wishlistIds = products
    .filter((product) => isWishlisted(product.id))
    .map((product) => product.id);

  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">

      {/* Editorial header */}
      <div className="relative mb-10 overflow-hidden rounded-[30px] bg-zlit-surface px-6 py-9 sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-zlit-red/10 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-zlit-red" />
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-zlit-red">
              THE ZLIT STORE
            </p>
          </div>

          {isCollectionPage ? (
            <>
              <Link
                to="/shop"
                className="mt-6 inline-flex items-center gap-2 text-xs text-zlit-muted transition hover:text-white"
              >
                <ArrowLeft size={14} />
                Back to all products
              </Link>

              <div className="mt-5 flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-zlit-red/10 text-zlit-red">
                  <Layers3 size={22} />
                </div>

                <div>
                  <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">
                    {collectionLoading
                      ? "Loading collection..."
                      : collection?.name || "Collection"}
                  </h1>

                  <p className="mt-2 max-w-xl text-sm leading-6 text-zlit-muted">
                    {collection?.description ||
                      "Explore the latest pieces from this collection."}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <h1 className="mt-5 max-w-xl font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
                Find your
                <span className="text-zlit-red"> next </span>
                favourite.
              </h1>

              <p className="mt-3 max-w-md text-sm leading-6 text-zlit-muted">
                Explore the ZLIT collection. Everyday essentials,
                standout pieces, and streetwear made different.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-zlit-muted">
                  <ShoppingBag size={13} />
                  {products.length} Products
                </span>

                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-zlit-muted">
                  <Sparkles size={13} className="text-zlit-red" />
                  Explore the drop
                </span>
              </div>
            </>
          )}
        </div>

        <div className="pointer-events-none absolute bottom-5 right-7 hidden select-none font-display text-7xl font-black tracking-tighter text-white/[0.025] sm:block lg:text-9xl">
          ZLIT.
        </div>
      </div>

      {/* Collection error */}
      {!collectionLoading && collectionError && (
        <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
          {collectionError}
        </div>
      )}

      {!collectionLoading &&
        isCollectionPage &&
        !collection &&
        !collectionError && (
          <div className="mb-6 rounded-2xl border border-white/10 p-5 text-sm text-zlit-muted">
            This collection could not be found.
          </div>
        )}

      {/* Search and filters */}
      <div className="mb-8 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="group relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-zlit-muted transition group-focus-within:text-zlit-red"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="zl-input h-12 rounded-2xl border border-white/10 bg-zlit-surface pl-11 pr-11 transition focus:border-zlit-red/50"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-zlit-muted transition hover:text-white"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {(search || activeFilterCount > 0) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 px-5 text-xs font-semibold text-zlit-muted transition hover:border-zlit-red/40 hover:text-white"
            >
              <RefreshCw size={14} />
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal size={15} className="text-zlit-muted" />

          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zlit-muted">
            Refine your search
          </span>

          {activeFilterCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-zlit-red px-1.5 text-[10px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </div>

        <ProductFilters
          categories={categories}
          filters={filters}
          setFilters={setFilters}
          onReset={resetFilters}
        />
      </div>

      {/* Product results */}
      {loading || collectionLoading ? (
        <div>
          <div className="mb-6 flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-4 w-36 animate-pulse rounded-full bg-white/[0.09]" />
              <div className="h-3 w-24 animate-pulse rounded-full bg-white/[0.05]" />
            </div>

            <div className="h-7 w-20 animate-pulse rounded-full bg-white/[0.06]" />
          </div>

          <ProductSkeletonGrid />
        </div>
      ) : error ? (
        <div className="rounded-[24px] border border-red-500/20 bg-red-500/5 px-5 py-12 text-center">
          <p className="text-sm font-semibold text-red-400">
            Could not load products
          </p>

          <p className="mt-2 text-xs text-zlit-muted">
            {error}
          </p>
        </div>
      ) : collectionError ? null : (
        <>
          {/* Results toolbar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold">
                {isCollectionPage ? "Collection pieces" : "Explore products"}
              </p>

              <p className="mt-1 text-[11px] text-zlit-muted">
                Showing {filteredProducts.length} of{" "}
                {products.filter((product) =>
                  !collectionId ||
                  (collectionIds || []).includes(product.id)
                ).length}{" "}
                products
              </p>
            </div>

            {isCollectionPage && (
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zlit-muted">
                <Layers3 size={12} />
                Collection
              </span>
            )}
          </div>

          {filteredProducts.length > 0 ? (
            <ProductGrid
              products={filteredProducts}
              onProductClick={(product) =>
                navigate(`/product/${product.id}`)
              }
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlist}
              wishlistIds={wishlistIds}
            />
          ) : (
            <div className="rounded-[28px] border border-white/10 bg-zlit-surface/50 px-5 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-zlit-muted">
                <Search size={23} />
              </div>

              <h2 className="mt-5 font-display text-xl font-bold">
                Nothing found.
              </h2>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zlit-muted">
                {isCollectionPage
                  ? "No products have been assigned to this collection yet, or your filters are too restrictive."
                  : "We couldn't find anything matching your search. Try another keyword or adjust your filters."}
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="zl-primary mt-6 inline-flex items-center gap-2"
              >
                <RefreshCw size={14} />
                Clear filters
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}


import { motion } from "framer-motion";
import {
  Heart,
  ShoppingBag,
  ArrowUpRight,
  Check,
} from "lucide-react";

export default function ProductCard({
  product,
  onClick,
  onAddToCart,
  onToggleWishlist,
  wishlisted = false,
}) {
  const image =
    product.image_url ||
    product.image ||
    "https://placehold.co/600x750/242427/F4F4F4?text=ZLIT";

  const currentPrice = Number(product.price || 0);
  const originalPrice = Number(product.compare_price || 0);

  const discount =
    originalPrice > currentPrice && originalPrice > 0
      ? Math.round(
          ((originalPrice - currentPrice) / originalPrice) * 100
        )
      : 0;

  const hasSizes = product.sizes?.length > 0;

  const isOutOfStock =
    product.stock_quantity !== undefined &&
    Number(product.stock_quantity) <= 0;

  const handleAddToCart = (e) => {
    e.stopPropagation();

    if (isOutOfStock) return;

    if (hasSizes) {
      onClick?.();
      return;
    }

    onAddToCart?.({
      ...product,
      variant_id: product.variants?.[0]?.id || null,
    });
  };

  return (
    <motion.article
      layout
      whileHover={{ y: -5 }}
      transition={{ duration: 0.25 }}
      className="group min-w-0"
    >
      {/* Product image */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-zlit-surface">

        <button
          type="button"
          onClick={onClick}
          className="absolute inset-0 h-full w-full"
          aria-label={`View ${product.name}`}
        >
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />

          <div className="absolute inset-0 bg-black/0 transition duration-500 group-hover:bg-black/10" />
        </button>

        {/* Top badges */}
        <div className="absolute left-3 top-3 z-10 flex flex-col items-start gap-2 pointer-events-none">
          {discount > 0 && (
            <span className="rounded-full bg-zlit-red px-3 py-1.5 text-[10px] font-extrabold tracking-wide text-white shadow-lg">
              -{discount}% OFF
            </span>
          )}

          {product.badge && (
            <span className="rounded-full border border-white/20 bg-black/65 px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest text-white backdrop-blur-lg">
              {product.badge}
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist?.(product);
          }}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/45 text-white backdrop-blur-xl transition duration-300 hover:scale-110 hover:bg-zlit-red"
          aria-label="Toggle wishlist"
        >
          <Heart
            size={16}
            fill={wishlisted ? "currentColor" : "none"}
          />
        </button>

        {/* Stock status */}
        {isOutOfStock && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50 backdrop-blur-[2px]">
            <span className="rounded-full border border-white/20 bg-black/70 px-5 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white">
              Sold Out
            </span>
          </div>
        )}

        {/* Quick add */}
        {!isOutOfStock && (
          <button
            type="button"
            onClick={handleAddToCart}
            className="absolute bottom-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-black shadow-xl transition duration-300 hover:scale-110 hover:bg-zlit-red hover:text-white"
            aria-label={hasSizes ? "Choose options" : "Add to cart"}
          >
            <ShoppingBag size={18} />
          </button>
        )}

        {/* Hover label */}
        <div className="pointer-events-none absolute bottom-5 left-4 hidden items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-white opacity-0 transition duration-300 group-hover:opacity-100 sm:flex">
          Explore product
          <ArrowUpRight size={13} />
        </div>
      </div>

      {/* Product information */}
      <button
        type="button"
        onClick={onClick}
        className="mt-3 block w-full text-left"
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 truncate text-sm font-semibold tracking-wide text-zlit-white transition-colors group-hover:text-zlit-red">
            {product.name}
          </h3>

          {product.badge && (
            <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wider text-zlit-muted">
              ZLIT
            </span>
          )}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-zlit-white">
            ₦{currentPrice.toLocaleString("en-NG")}
          </span>

          {discount > 0 && (
            <span className="text-xs text-zlit-muted line-through">
              ₦{originalPrice.toLocaleString("en-NG")}
            </span>
          )}
        </div>

        {discount > 0 && (
          <p className="mt-1 text-[10px] font-medium text-zlit-red">
            You save ₦{(originalPrice - currentPrice).toLocaleString("en-NG")}
          </p>
        )}

        <div className="mt-3 h-[2px] w-0 rounded-full bg-zlit-red transition-all duration-500 group-hover:w-full" />
      </button>
    </motion.article>
  );
}

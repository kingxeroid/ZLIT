
import { useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  X,
  Star,
  Layers,
  LoaderCircle,
  Check,
  Package,
  Tag,
  Percent,
  Sparkles,
  Archive,
  Eye,
  Shirt,
  Info,
} from "lucide-react";
import { supabase } from "../../services/supabase";

const DISCOUNTS = [20, 40, 60, 75];

const STATUSES = [
  {
    id: "active",
    label: "Active",
    description: "Visible in your store",
    icon: Eye,
  },
  {
    id: "draft",
    label: "Draft",
    description: "Not visible to customers",
    icon: Package,
  },
  {
    id: "archived",
    label: "Archived",
    description: "Keep out of your store",
    icon: Archive,
  },
];

const money = (value) =>
  `₦${Number(value || 0).toLocaleString("en-NG")}`;

function generateDescription(name) {
  const product = name.trim();

  if (!product) return "";

  return `Make a statement in the ${product}. Designed to bring effortless style and standout streetwear energy to your everyday look.`;
}

function getInitialDiscount(price, comparePrice) {
  const selling = Number(price || 0);
  const original = Number(comparePrice || 0);

  if (!selling || original <= selling) return 0;

  const percentage = Math.round((1 - selling / original) * 100);

  return DISCOUNTS.includes(percentage) ? percentage : 0;
}

export default function ProductForm({
  initialData = {},
  onSubmit,
  submitLabel = "Save product",
  categories = [],
  disabled = false,
}) {
  const [form, setForm] = useState({
    name: initialData.name || "",
    sku: initialData.sku || "",
    category: initialData.category || initialData.category_id || "",
    price: initialData.price || "",
    stock: initialData.stock ?? "",
    description: initialData.description || "",
    status: initialData.status || "active",
  });

  const [discount, setDiscount] = useState(
    getInitialDiscount(initialData.price, initialData.comparePrice || initialData.compare_at_price)
  );

  const descriptionEdited = useRef(Boolean(initialData.description));

  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState(
    initialData.existingImages ||
      initialData.images ||
      (initialData.image ? [initialData.image] : [])
  );

  const [previews, setPreviews] = useState([]);

  const [collections, setCollections] = useState([]);
  const [collectionsLoading, setCollectionsLoading] = useState(true);
  const [collectionIds, setCollectionIds] = useState(
    initialData.collectionIds || []
  );

  useEffect(() => {
    let active = true;

    const loadCollections = async () => {
      setCollectionsLoading(true);

      const { data, error } = await supabase
        .from("collections")
        .select("id, name, is_active")
        .order("name");

      if (!active) return;

      if (error) {
        console.error("COLLECTIONS LOAD ERROR:", error);
      } else {
        setCollections(data || []);
      }

      setCollectionsLoading(false);
    };

    loadCollections();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file));

    setPreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [images]);

  const sellingPrice = Number(form.price || 0);

  // The selling price is the discounted price.
  // Calculate the original/slashed price from the selected discount.
  const comparePrice =
    discount > 0 && sellingPrice > 0
      ? Math.round(sellingPrice / (1 - discount / 100))
      : 0;

  const savings = Math.max(comparePrice - sellingPrice, 0);

  const update = (event) => {
    const { name, value } = event.target;

    setForm((current) => {
      const next = {
        ...current,
        [name]: value,
      };

      if (name === "name" && !descriptionEdited.current) {
        next.description = generateDescription(value);
      }

      return next;
    });
  };

  const editDescription = (event) => {
    descriptionEdited.current = true;

    setForm((current) => ({
      ...current,
      description: event.target.value,
    }));
  };

  const toggleCollection = (id) => {
    setCollectionIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const addImages = (event) => {
    const selected = Array.from(event.target.files || []);

    if (!selected.length) return;

    setImages((current) => [...current, ...selected]);
    event.target.value = "";
  };

  const removeExistingImage = (index) => {
    setExistingImages((current) =>
      current.filter((_, i) => i !== index)
    );
  };

  const removeNewImage = (index) => {
    setImages((current) =>
      current.filter((_, i) => i !== index)
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    onSubmit({
      ...form,
      price: Number(form.price),
      comparePrice,
      stock: Number(form.stock),
      images,
      existingImages,
      image: images[0] || null,
      existingImage: existingImages[0] || "",
      collectionIds,
    });
  };

  const inputClass =
    "w-full rounded-2xl border border-white/10 bg-[#1B1B1E] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-zlit-red";

  const labelClass =
    "mb-2.5 block text-xs font-semibold text-white/70";

  const sectionClass =
    "rounded-3xl border border-white/[0.06] bg-zlit-surface p-4 sm:p-5";

  const selectedCard =
    "border-zlit-red/60 bg-zlit-red/10 shadow-[0_0_20px_rgba(200,16,46,0.08)]";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* PRODUCT IMAGES - FIRST */}
      <section className={sectionClass}>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ImagePlus size={17} className="text-zlit-red" />
              <h2 className="text-sm font-bold text-white">
                Product images
              </h2>
            </div>
            <p className="mt-1 text-[11px] text-zlit-muted">
              Showcase your product from different angles.
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-white/[0.06] px-3 py-1.5 text-[10px] text-white/60">
            {existingImages.length + images.length} images
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {existingImages.map((src, index) => (
            <div
              key={`existing-${src}-${index}`}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-[#151517]"
            >
              <img
                src={src}
                alt={`Product image ${index + 1}`}
                className="h-full w-full object-contain"
              />

              {index === 0 && (
                <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-zlit-red px-2.5 py-1.5 text-[9px] font-bold text-white">
                  <Star size={10} />
                  COVER
                </span>
              )}

              <button
                type="button"
                disabled={disabled}
                onClick={() => removeExistingImage(index)}
                className="absolute right-2 top-2 rounded-full bg-black/75 p-2 text-white transition hover:bg-red-600"
              >
                <X size={13} />
              </button>
            </div>
          ))}

          {previews.map((src, index) => {
            const isCover =
              existingImages.length === 0 && index === 0;

            return (
              <div
                key={`new-${index}`}
                className="group relative aspect-square overflow-hidden rounded-2xl bg-[#151517]"
              >
                <img
                  src={src}
                  alt={`New product image ${index + 1}`}
                  className="h-full w-full object-contain"
                />

                {isCover && (
                  <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-zlit-red px-2.5 py-1.5 text-[9px] font-bold text-white">
                    <Star size={10} />
                    COVER
                  </span>
                )}

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => removeNewImage(index)}
                  className="absolute right-2 top-2 rounded-full bg-black/75 p-2 text-white transition hover:bg-red-600"
                >
                  <X size={13} />
                </button>
              </div>
            );
          })}

          <label className={`flex aspect-square flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#1B1B1E] transition ${
            disabled
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:border-zlit-red hover:bg-zlit-red/5"
          }`}>
            <div className="mb-3 rounded-2xl bg-white/[0.06] p-3">
              <ImagePlus size={22} className="text-zlit-muted" />
            </div>
            <span className="text-xs font-semibold text-white">
              Add images
            </span>
            <span className="mt-1 text-[9px] text-zlit-muted">
              Select multiple files
            </span>

            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              disabled={disabled}
              className="hidden"
              onChange={addImages}
            />
          </label>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/[0.03] p-3">
          <Info size={14} className="mt-0.5 shrink-0 text-zlit-muted" />
          <p className="text-[10px] leading-5 text-zlit-muted">
            JPG, PNG or WEBP. Maximum 5 MB per image. The first image
            is used as the product cover.
          </p>
        </div>
      </section>

      {/* PRODUCT DETAILS */}
      <section className={sectionClass}>
        <div className="mb-5 flex items-center gap-2">
          <Shirt size={17} className="text-zlit-red" />
          <h2 className="text-sm font-bold text-white">
            Product information
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Product name</label>
            <input
              required
              name="name"
              value={form.name}
              onChange={update}
              placeholder="e.g. Oversized Graphic Tee"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>SKU</label>
            <input
              name="sku"
              value={form.sku}
              onChange={update}
              placeholder="ZL-TEE-001"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Stock quantity</label>
            <input
              required
              min="0"
              type="number"
              name="stock"
              value={form.stock}
              onChange={update}
              placeholder="20"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-white/70">
                Product description
              </label>
              <span className="flex items-center gap-1 text-[10px] text-zlit-red">
                <Sparkles size={11} />
                Auto suggestion
              </span>
            </div>

            <textarea
              name="description"
              value={form.description}
              onChange={editDescription}
              rows={3}
              maxLength={300}
              placeholder="A short, attractive description of your product..."
              className="w-full resize-y rounded-2xl border border-white/10 bg-[#1B1B1E] px-4 py-3.5 text-sm leading-6 text-white outline-none transition placeholder:text-white/25 focus:border-zlit-red"
            />

            <p className="mt-2 text-[10px] leading-5 text-zlit-muted">
              A suggested description is generated from the product name.
              You can edit it anytime.
              <span className="float-right">
                {form.description.length}/300
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className={sectionClass}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Layers size={17} className="text-zlit-red" />
              <h2 className="text-sm font-bold text-white">
                Product category
              </h2>
            </div>
            <p className="mt-1 text-[10px] text-zlit-muted">
              Choose the category this product belongs to.
            </p>
          </div>

          {form.category && (
            <span className="rounded-full bg-zlit-red/10 px-3 py-1.5 text-[10px] text-red-300">
              Selected
            </span>
          )}
        </div>

        {categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-xs text-zlit-muted">
            No categories available. Create a category first.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((category) => {
              const selected = form.category === category.id;

              return (
                <button
                  key={category.id}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      category: category.id,
                    }))
                  }
                  className={`relative flex min-h-[88px] items-center gap-3 rounded-2xl border p-3 text-left transition ${
                    selected
                      ? selectedCard
                      : "border-white/[0.06] bg-[#1B1B1E] hover:border-white/20"
                  }`}
                >
                  <div className={`rounded-xl p-2.5 ${
                    selected
                      ? "bg-zlit-red text-white"
                      : "bg-white/[0.06] text-zlit-muted"
                  }`}>
                    <Layers size={17} />
                  </div>

                  <span className="min-w-0 flex-1 text-xs font-semibold text-white">
                    {category.name}
                  </span>

                  {selected && (
                    <Check size={15} className="shrink-0 text-red-400" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* PRICING */}
      <section className={sectionClass}>
        <div className="mb-5 flex items-center gap-2">
          <Tag size={17} className="text-zlit-red" />
          <h2 className="text-sm font-bold text-white">
            Pricing and discounts
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Selling price (₦)</label>
            <input
              required
              min="0"
              type="number"
              name="price"
              value={form.price}
              onChange={update}
              placeholder="25000"
              className={inputClass}
            />
            <p className="mt-2 text-[10px] text-zlit-muted">
              The actual price customers will pay.
            </p>
          </div>

          <div>
            <label className={labelClass}>Stock quantity</label>
            <input
              required
              min="0"
              type="number"
              name="stock"
              value={form.stock}
              onChange={update}
              placeholder="20"
              className={inputClass}
            />
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-3 flex items-center gap-2">
            <Percent size={15} className="text-zlit-red" />
            <p className="text-xs font-semibold text-white">
              Discount off
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {DISCOUNTS.map((value) => {
              const selected = discount === value;

              return (
                <button
                  key={value}
                  type="button"
                  disabled={disabled || !sellingPrice}
                  onClick={() =>
                    setDiscount(selected ? 0 : value)
                  }
                  className={`relative flex flex-col items-center justify-center rounded-2xl border px-3 py-4 transition ${
                    selected
                      ? selectedCard
                      : "border-white/[0.06] bg-[#1B1B1E] hover:border-white/20"
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  {selected && (
                    <span className="absolute right-2 top-2">
                      <Check size={13} className="text-red-400" />
                    </span>
                  )}

                  <span className={`text-xl font-black ${
                    selected ? "text-red-400" : "text-white"
                  }`}>
                    {value}%
                  </span>
                  <span className="mt-1 text-[9px] text-zlit-muted">
                    OFF
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-3 text-[10px] text-zlit-muted">
            Select a discount to automatically calculate the original price.
            Select it again to remove the discount.
          </p>
        </div>

        {discount > 0 && sellingPrice > 0 && (
          <div className="mt-5 rounded-2xl border border-zlit-red/20 bg-zlit-red/[0.07] p-4">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles size={15} className="text-red-400" />
              <p className="text-xs font-semibold text-white">
                Discount preview
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
              <span className="text-2xl font-black text-white">
                {money(sellingPrice)}
              </span>
              <span className="text-sm text-zinc-500 line-through">
                {money(comparePrice)}
              </span>
              <span className="rounded-full bg-zlit-red px-2.5 py-1 text-[10px] font-bold text-white">
                {discount}% OFF
              </span>
            </div>

            <p className="mt-3 text-[11px] text-white/60">
              Customers save{" "}
              <span className="font-bold text-emerald-400">
                {money(savings)}
              </span>{" "}
              on this product.
            </p>
          </div>
        )}
      </section>

      {/* COLLECTIONS */}
      <section className={sectionClass}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Layers size={17} className="text-zlit-red" />
              <h2 className="text-sm font-bold text-white">
                Product collections
              </h2>
            </div>
            <p className="mt-1 text-[10px] text-zlit-muted">
              Assign this product to one or more collections.
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-white/5 px-3 py-1.5 text-[10px] text-zlit-muted">
            {collectionIds.length} selected
          </span>
        </div>

        {collectionsLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-zlit-muted">
            <LoaderCircle size={16} className="animate-spin" />
            Loading collections...
          </div>
        ) : collections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-7 text-center">
            <Layers size={23} className="mx-auto mb-2 text-zinc-600" />
            <p className="text-xs text-zinc-400">
              No collections available.
            </p>
            <p className="mt-1 text-[10px] text-zinc-600">
              Create a collection before assigning products.
            </p>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {collections.map((collection) => {
              const selected = collectionIds.includes(collection.id);

              return (
                <label
                  key={collection.id}
                  className={`flex cursor-pointer items-center justify-between rounded-2xl border p-3 transition ${
                    selected
                      ? selectedCard
                      : "border-white/[0.06] bg-[#1B1B1E] hover:border-white/20"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selected}
                      disabled={disabled}
                      onChange={() => toggleCollection(collection.id)}
                      className="h-4 w-4 accent-red-600"
                    />
                    <span className="truncate text-xs font-semibold text-white">
                      {collection.name}
                    </span>
                  </div>

                  <span className={`ml-2 text-[9px] ${
                    collection.is_active
                      ? "text-green-400"
                      : "text-zinc-500"
                  }`}>
                    {collection.is_active ? "Active" : "Inactive"}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </section>

      {/* STATUS */}
      <section className={sectionClass}>
        <div className="mb-4">
          <h2 className="text-sm font-bold text-white">
            Product status
          </h2>
          <p className="mt-1 text-[10px] text-zlit-muted">
            Choose how this product appears in your store.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {STATUSES.map((status) => {
            const selected = form.status === status.id;
            const Icon = status.icon;

            return (
              <button
                key={status.id}
                type="button"
                disabled={disabled}
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    status: status.id,
                  }))
                }
                className={`relative flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  selected
                    ? selectedCard
                    : "border-white/[0.06] bg-[#1B1B1E] hover:border-white/20"
                }`}
              >
                <div className={`rounded-xl p-2.5 ${
                  selected
                    ? "bg-zlit-red text-white"
                    : "bg-white/[0.06] text-zlit-muted"
                }`}>
                  <Icon size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white">
                    {status.label}
                  </p>
                  <p className="mt-1 text-[9px] text-zlit-muted">
                    {status.description}
                  </p>
                </div>

                {selected && (
                  <Check size={15} className="shrink-0 text-red-400" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* SUBMIT */}
      <button
        type="submit"
        disabled={disabled || collectionsLoading}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-zlit-red px-5 py-4 text-sm font-bold text-white shadow-lg shadow-red-950/20 transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitLabel}
      </button>
    </form>
  );
}

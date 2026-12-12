
import { supabase } from "./supabase";

const BUCKET = "product-images";
const MAX_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const validateImage = (file) => {
  if (!file) {
    throw new Error("No image selected.");
  }

  if (!ALLOWED_TYPES[file.type]) {
    throw new Error("Choose a JPG, PNG or WEBP image.");
  }

  if (file.size > MAX_SIZE) {
    throw new Error("Image must be 5 MB or smaller.");
  }
};

const uploadImage = async (file, folder) => {
  validateImage(file);

  const extension = ALLOWED_TYPES[file.type];

  const randomId =
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const path = `${folder}/${randomId}.${extension}`;

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (error) {
    console.error("SUPABASE STORAGE UPLOAD ERROR:", error);
    throw error;
  }

  const { data: publicData } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(data.path);

  if (!publicData?.publicUrl) {
    throw new Error("Could not generate the image URL.");
  }

  return publicData.publicUrl;
};

export const uploadService = {
  async productImage(file) {
    return uploadImage(file, "products");
  },

  async collectionImage(file) {
  return uploadImage(file, "collections");
},

  async productImages(files) {
    if (!files?.length) return [];

    const selectedFiles = Array.from(files);

    selectedFiles.forEach(validateImage);

    const uploadedPaths = [];

    try {
      const urls = [];

      for (const file of selectedFiles) {
        const extension = ALLOWED_TYPES[file.type];

        const randomId =
          globalThis.crypto?.randomUUID?.() ||
          `${Date.now()}-${Math.random().toString(36).slice(2)}`;

        const path = `products/${randomId}.${extension}`;

        const { data, error } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type,
          });

        if (error) throw error;

        uploadedPaths.push(data.path);

        const { data: publicData } = supabase.storage
          .from(BUCKET)
          .getPublicUrl(data.path);

        urls.push(publicData.publicUrl);
      }

      return urls;
    } catch (error) {
      if (uploadedPaths.length) {
        const { error: cleanupError } = await supabase.storage
          .from(BUCKET)
          .remove(uploadedPaths);

        if (cleanupError) {
          console.error("Image cleanup failed:", cleanupError);
        }
      }

      throw error;
    }
  },
};

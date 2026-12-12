
import { supabase } from "./supabase";

export const orderService = {
  // GET GLOBAL DELIVERY FEE
  async getDeliveryFee() {
    const { data, error } = await supabase
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", "delivery_fee")
      .maybeSingle();

    if (error) throw error;

    const fee = Number(data?.setting_value ?? 0);

    if (!Number.isFinite(fee) || fee < 0) {
      throw new Error("The store delivery fee is invalid.");
    }

    return fee;
  },

  // GET CHECKOUT WHATSAPP NUMBER
  async getCheckoutWhatsAppNumber() {
    const { data, error } = await supabase
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", "whatsapp_number")
      .maybeSingle();

    if (error) throw error;

    const number = String(data?.setting_value || "").replace(/\D/g, "");

    if (!/^234\d{10}$/.test(number)) {
      throw new Error(
        "The store WhatsApp checkout number has not been configured correctly."
      );
    }

    return number;
  },

  // CREATE CHECKOUT SESSION
  async createCheckoutSession({ customer, note, deliveryFee = 0 }) {
    const {
      fullName,
      email,
      phone,
      address,
      city,
      state,
    } = customer;

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
      throw new Error("Please log in before checking out.");
    }

    const { data: sessionId, error } = await supabase.rpc(
      "create_zlit_checkout_session",
      {
        p_customer_name: fullName.trim(),
        p_customer_email: email?.trim() || null,
        p_customer_phone: phone.trim(),
        p_shipping_address: {
          address_line1: address.trim(),
          city: city.trim(),
          state: state.trim(),
          country: "Nigeria",
        },
        p_customer_note: note?.trim() || null,
        p_delivery_fee: deliveryFee,
      }
    );

    if (error) throw error;

    if (!sessionId) {
      throw new Error("Checkout session could not be created.");
    }

    return { id: sessionId };
  },

  // SUBMIT WHATSAPP ORDER REQUEST
  async submitWhatsAppOrder(sessionId) {
    if (!sessionId) {
      throw new Error("A checkout session ID is required.");
    }

    const { data, error } = await supabase.rpc(
      "submit_zlit_whatsapp_order",
      {
        p_session_id: sessionId,
      }
    );

    if (error) throw error;

    if (!data) {
      throw new Error("Your WhatsApp order request could not be submitted.");
    }

    return data;
  },

  // GET CUSTOMER ORDERS
  async getMyOrders(userId) {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data || [];
  },

  // GET ONE CUSTOMER ORDER
  async getOrder(orderId, userId) {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", orderId)
      .eq("user_id", userId)
      .single();

    if (error) throw error;

    return data;
  },

  // GET ALL ADMIN ORDERS
  async listAll() {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data || [];
  },

  // GET AWAITING WHATSAPP REQUESTS
  async getWhatsAppRequests() {
    const { data, error } = await supabase.rpc(
      "get_zlit_whatsapp_requests"
    );

    if (error) throw error;

    if (Array.isArray(data)) return data;

    if (Array.isArray(data?.requests)) {
      return data.requests;
    }

    return [];
  },

  // CONFIRM WHATSAPP ORDER
  async confirmWhatsAppOrder(sessionId) {
    if (!sessionId) {
      throw new Error("A checkout session ID is required.");
    }

    const { data, error } = await supabase.rpc(
      "confirm_zlit_whatsapp_order",
      {
        p_session_id: sessionId,
      }
    );

    if (error) throw error;

    return data;
  },

  // REJECT WHATSAPP ORDER
  async rejectWhatsAppOrder(sessionId, reason = null) {
    if (!sessionId) {
      throw new Error("A checkout session ID is required.");
    }

    const { data, error } = await supabase.rpc(
      "reject_zlit_whatsapp_order",
      {
        p_session_id: sessionId,
        p_reason: reason,
      }
    );

    if (error) throw error;

    return data;
  },

  // UPDATE EXISTING ORDER STATUS
  async updateStatus(id, status, adminNote = null) {
    const functions = {
      confirmed: "confirm_order",
      processing: "process_order",
      shipped: "ship_order",
      delivered: "mark_order_delivered",
      cancelled: "cancel_order",
    };

    const functionName = functions[status];

    if (!functionName) {
      throw new Error(`Unsupported order status: ${status}`);
    }

    const params = {
      p_order_id: id,
      ...(status === "cancelled"
        ? { p_reason: adminNote }
        : { p_admin_note: adminNote }),
    };

    const { data, error } = await supabase.rpc(
      functionName,
      params
    );

    if (error) throw error;

    return data;
  },

  
async getMyWhatsAppRequests() {
  const { data, error } = await supabase.rpc(
    "get_my_zlit_whatsapp_requests"
  );

  if (error) throw error;

  if (Array.isArray(data)) return data;

  return data?.requests || data?.data || [];
},

};


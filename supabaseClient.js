// KOGA STREET — Supabase client
// Vite exposes only variables prefixed with VITE_ to browser code.
// NEVER put the Supabase service_role key or database password here.
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    "Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env."
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

// AUTH
export async function signUp(email, password, fullName) {
  return supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
}

export async function signIn(email, password) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signOut() {
  return supabase.auth.signOut();
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user ?? null;
}

export async function getCurrentProfile() {
  const user = await getCurrentUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) return null;
  return data;
}

// PRODUCTS
export async function getProducts() {
  return supabase
    .from("products")
    .select("*")
    .eq("active", true)
    .order("created_at", { ascending: false });
}

export async function createProduct(product) {
  return supabase.from("products").insert(product).select().single();
}

// ORDERS / PIX
export async function createOrder(order) {
  return supabase.from("orders").insert(order).select().single();
}

// This should normally be performed by a trusted server/Edge Function
// after the Pix provider confirms payment. Do not expose service_role keys.
export async function markOrderPaid(orderId, pixTxid) {
  return supabase
    .from("orders")
    .update({ status: "paid", pix_txid: pixTxid })
    .eq("id", orderId);
}

// FEEDBACK
export async function getFeedbacks() {
  return supabase
    .from("feedbacks")
    .select("*")
    .eq("approved", true)
    .order("created_at", { ascending: false });
}

export async function submitFeedback({ user_id, name, rating, text }) {
  return supabase
    .from("feedbacks")
    .insert({ user_id, name, rating, text })
    .select()
    .single();
}

export async function updateProduct(id, product) {
  return supabase.from("products").update(product).eq("id", id).select().single();
}

export async function deleteProduct(id) {
  return supabase.from("products").delete().eq("id", id);
}

export async function getAllOrders() {
  return supabase
    .from("orders")
    .select("*, products(name, image_url)")
    .order("created_at", { ascending: false });
}

export async function updateOrderStatus(id, status) {
  return supabase.from("orders").update({ status }).eq("id", id).select().single();
}

export async function getAllFeedbacks() {
  return supabase
    .from("feedbacks")
    .select("*")
    .order("created_at", { ascending: false });
}

export async function updateFeedback(id, changes) {
  return supabase.from("feedbacks").update(changes).eq("id", id).select().single();
}

export async function deleteFeedback(id) {
  return supabase.from("feedbacks").delete().eq("id", id);
}

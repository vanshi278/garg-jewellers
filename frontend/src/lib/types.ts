// TypeScript shapes mirroring the FastAPI response schemas.

export interface Category {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  image_url: string | null;
  sort_order: number;
}

export interface Variant {
  id: number;
  label: string;
  sku: string;
  weight_grams: string | null;
  price: string;
  stock_qty: number;
}

export interface ProductCard {
  id: number;
  name: string;
  slug: string;
  metal: string;
  base_price: string;
  images: string[];
  in_stock: boolean;
  tryon_size_mm: string | null;
  finish: string | null;
  is_bestseller: boolean;
}

/** Multi-valued filter facets (keys from lib/taxonomy.ts). */
export interface ProductFacets {
  audience: string[];
  occasions: string[];
  styles: string[];
  stones: string[];
  gift_for: string[];
}

export interface ProductDetail extends ProductCard, ProductFacets {
  description: string | null;
  category: Category;
  variants: Variant[];
}

/** What the owner's screens get: also the photos hidden from customers. */
export interface AdminProduct extends ProductDetail {
  is_active: boolean;
  hidden_images: string[];
}

export interface AdminProductRow extends ProductCard {
  is_active: boolean;
  description: string | null;
}

export interface ProductList {
  items: ProductCard[];
  total: number;
  page: number;
  page_size: number;
  /** facet -> option key -> count (within the current category/search scope). */
  facets?: Record<string, Record<string, number>>;
}

export interface CartLine {
  item_id: number;
  variant_id: number;
  product_name: string;
  product_slug: string;
  variant_label: string;
  image: string | null;
  unit_price: string;
  qty: number;
  line_total: string;
  stock_qty: number;
  in_stock: boolean;
}

export interface Cart {
  token: string;
  lines: CartLine[];
  subtotal: string;
  item_count: number;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export type Role = "customer" | "owner";

export interface User {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
}

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  phone?: boolean;
}

export interface PublicConfig {
  whatsapp_number: string;
  razorpay_key_id: string;
  currency: string;
  free_shipping_threshold: string;
  /** Present only when Google / mobile-OTP sign-in is set up. */
  firebase?: FirebaseWebConfig | null;
}

export interface PincodeInfo {
  pincode: string;
  valid: boolean;
  place: string | null;
  state: string | null;
  delivery_days: string;
  express_available: boolean;
  free_shipping_threshold: string;
  shipping_fee: string;
}

export interface PaymentInit {
  order_number: string;
  provider_order_id: string;
  amount: number;
  currency: string;
  key_id: string;
  mock: boolean;
}

export interface OrderItem {
  product_name: string;
  variant_label: string;
  sku: string;
  unit_price: string;
  qty: number;
}

export interface Order {
  number: string;
  status: string;
  subtotal: string;
  shipping_fee: string;
  total: string;
  ship_name: string;
  ship_city: string;
  ship_state: string;
  ship_pincode: string;
  created_at: string;
  items: OrderItem[];
}

// ---- Admin ----
export interface DashboardStats {
  total_products: number;
  active_products: number;
  low_stock_variants: number;
  orders_pending: number;
  orders_paid: number;
  revenue_paid: string;
  unread_messages: number;
}

export interface AdminOrderRow {
  number: string;
  status: string;
  total: string;
  ship_name: string;
  ship_city: string;
  created_at: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  phone: string;
  channel: string;
  product_slug: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
] as const;

// ---- AI photoshoot ----
export interface GenCandidate {
  id: number;
  label: string;
  url: string;
  approved: boolean;
  comment: string | null;
  /** ai | fallback (Gemini failed — owner's photo) | stub (AI off) | unknown */
  source?: string;
}

export interface GenJob {
  id: number;
  product_id: number;
  preset: string;
  extra_prompt: string | null;
  feedback: string | null;
  reference_urls: string[];
  readiness_hint: string | null;
  /** described (awaiting owner check) | ready | failed */
  status: string;
  piece_description?: string | null;
  piece_kind?: string | null;
  size_answers?: Record<string, string | number>;
  /** Metal colour the AI saw in the photos (a finish key). */
  finish_seen?: string | null;
  last_error?: string | null;
  created_at: string;
  candidates: GenCandidate[];
}

export interface AiBudget {
  ai_enabled: boolean;
  limit_inr: string;
  spent_inr: string;
  remaining_inr: string;
  image_cost_inr: string;
  images_left: number;
  month: string;
}

export interface SizeQuestion {
  key: string;
  label: string;
  type: "choice" | "number";
  required: boolean;
  unit?: string;
  help?: string;
  options?: [string, string][];
}

export interface SizeQuestionConfig {
  kinds: { key: string; label: string }[];
  questions: Record<string, SizeQuestion[]>;
  /** Shots that are made from the approved main photo. */
  set_shots?: { key: string; label: string }[];
  main_label?: string;
  /** Kinds whose dimension photo reuses the main photo (no AI cost). */
  free_dimension_kinds?: string[];
}

export interface PromptPreview {
  shots: { key?: string; label: string; free?: boolean; prompt: string }[];
  cost_inr: string | number;
}

// ---- Live metal prices ----
export interface MetalPoint {
  t: number;
  v: number;
}
export interface MetalInfo {
  unit: string;
  price: number;
  change_pct: number;
  series: MetalPoint[];
}
export interface MetalMarket {
  open: boolean;
  label: string;
  as_of: string;
}
export interface MetalsResponse {
  range: string;
  updated?: number;
  available: boolean;
  stale?: boolean;
  gold?: MetalInfo;
  silver?: MetalInfo;
  market?: MetalMarket;
}
export const METAL_RANGES = ["1W", "1M", "1Y", "5Y"] as const;

export const PHOTOSHOOT_PRESETS: { value: string; label: string }[] = [
  { value: "white_studio", label: "White studio" },
  { value: "dark_luxe", label: "Dark luxe" },
  { value: "on_model", label: "On model" },
  { value: "lifestyle", label: "Lifestyle" },
];

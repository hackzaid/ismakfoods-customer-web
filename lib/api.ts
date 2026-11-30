export const API_BASE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.ismakfoods.com/api/v1").replace(/\/$/, "");

export const API_ORIGIN =
  (process.env.NEXT_PUBLIC_API_ORIGIN ?? "https://api.ismakfoods.com").replace(/\/$/, "");

export type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  token?: string | null;
  branchId?: number | null;
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  timeoutMs?: number;
  /** Sent as multipart form data instead of JSON (for image uploads). */
  form?: FormData;
};

export class ApiError extends Error {
  status?: number;
  payload?: unknown;

  constructor(message: string, status?: number, payload?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

export type Branch = {
  id: number;
  name: string;
  address?: string;
  preparationTime?: number;
  latitude?: number | null;
  longitude?: number | null;
  /** Delivery radius in kilometres. */
  coverageKm?: number | null;
};

export type PaymentGateway = {
  gateway: string;
  label: string;
  status: number;
  enabledForCheckout: boolean;
  gatewayTitle: string;
  clientFlow: string;
  checkoutEndpoint?: string | null;
  statusEndpoint?: string | null;
};

export type PaymentGatewayContract = {
  digitalPaymentEnabled: boolean;
  activeGateway?: string | null;
  activeGateways: string[];
  foregroundGateways: string[];
  deferredGateways: string[];
  multipleActiveGateways: boolean;
  configurationError?: string | null;
  gateways: PaymentGateway[];
};

export type CustomerPaymentOption = {
  key: "cash_on_delivery" | "mobile_money" | "card" | "offline_payment";
  label: string;
  enabled: boolean;
  flow: string;
  fields: string[];
  description: string;
};

export type CustomerPaymentOptionsContract = {
  digitalPaymentEnabled: boolean;
  statusPolling: boolean;
  activeProcessor?: string | null;
  configurationError?: string | null;
  options: CustomerPaymentOption[];
};

export type AppConfig = {
  restaurantName: string;
  logoUrl?: string | null;
  logoPath?: string | null;
  faviconUrl?: string | null;
  faviconPath?: string | null;
  baseUrls: Record<string, string>;
  currencySymbol: string;
  currencySymbolPosition: "left" | "right";
  deliveryCharge: number;
  minimumOrderValue: number;
  delivery: boolean;
  selfPickup: boolean;
  guestCheckout: boolean;
  checkoutAuthRequired: boolean;
  cashOnDelivery: boolean;
  digitalPayment: boolean;
  offlinePayment: boolean;
  branches: Branch[];
  socialLogin: {
    google: boolean;
    facebook: boolean;
    apple: boolean;
  };
  loginOptions: {
    manual: boolean;
    otp: boolean;
    social: boolean;
  };
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  openTime?: string | null;
  closeTime?: string | null;
  maintenance: boolean;
  vegLabels: boolean;
  halalLabels: boolean;
  scheduleSlotMinutes: number;
  wallet: boolean;
  loyalty: { on: boolean; earnPercent: number; exchangeRate: number; minimum: number };
  referral: { on: boolean; friendDiscount: number; friendDiscountType: string };
  paymentGatewayContract?: PaymentGatewayContract;
  customerPaymentOptions?: CustomerPaymentOptionsContract;
};

export type SocialMedium = "google" | "facebook" | "apple";

export type SocialLoginResult = {
  token: string;
  needsRegistration: boolean;
  tempToken?: string;
};

export type ProductOption = {
  id: string;
  name: string;
  price: number;
  source?: "variation" | "add_on";
  addOnId?: number;
};

export type ProductVariation = {
  id: string;
  name: string;
  type: "single" | "multi";
  required: boolean;
  min: number;
  max: number;
  values: ProductOption[];
};

export type Product = {
  id: number;
  name: string;
  description: string;
  imageUrl?: string | null;
  price: number;
  discountPrice?: number | null;
  /** Average of real reviews, or null when there are none. */
  rating: number | null;
  /** Number of reviews when the API reports it, otherwise null. */
  reviewCount: number | null;
  restaurantName: string;
  deliveryEta: string;
  variations: ProductVariation[];
  categoryIds: number[];
  available: boolean;
  recommended: boolean;
  veg: boolean;
  halal: boolean;
};

export type Category = {
  id: number;
  name: string;
  priority: number;
  imageUrl?: string | null;
};

function normalizeCategory(entry: unknown, imageBase?: string | null): Category {
  const record = getPayload(entry);
  return {
    id: number(record.id),
    name: text(record.name),
    priority: number(record.priority, 99),
    imageUrl: text(record.image) ? getPublicAssetUrl(text(record.image), imageBase ?? `${API_ORIGIN}/storage-proxy.php?path=category`) : null
  };
}

export type Address = {
  id: number;
  label: string;
  address: string;
  contactName: string;
  contactPhone: string;
  isDefault: boolean;
  latitude?: number | null;
  longitude?: number | null;
};

/** "YYYY-MM-DD" in the device's own time zone (toISOString would use UTC and can be a day off). */
export function localDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export type CartLinePayload = {
  product_id: number;
  quantity: number;
  variant: Record<string, unknown>[];
  variations: Record<string, unknown>[];
  add_on_ids: number[];
  add_on_qtys: number[];
};

export type OrderPlacementResult = {
  orderId: number;
  amount: number;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  orderStatus?: string | null;
  transactionReference?: string | null;
  raw: Record<string, unknown>;
};

export type PaymentSession = {
  orderId: number;
  state: string;
  checkoutUrl?: string | null;
  statusUrl?: string | null;
  reference?: string | null;
  message: string;
  raw: Record<string, unknown>;
};

export type PaymentStatus = {
  orderId: number;
  state: string;
  paymentStatus: string;
  orderStatus: string;
  transactionReference?: string | null;
  raw: Record<string, unknown>;
};

export type OrderSummary = {
  id: number;
  amount: number;
  paymentStatus: string;
  paymentMethod?: string | null;
  transactionReference?: string | null;
  status: string;
  createdAt?: string | null;
  itemCount: number;
};

export type OrderDetails = {
  id: number;
  status: string;
  paymentStatus: string;
  paymentMethod?: string | null;
  transactionReference?: string | null;
  totalAmount: number;
  items: { productId: number; name: string; quantity: number; totalPrice: number; variations: string[] }[];
};

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return [];
}

function bool(value: unknown): boolean {
  const normalized = typeof value === "string" ? value.toLowerCase() : value;
  return normalized === true || normalized === 1 || normalized === "1" || normalized === "true" || normalized === "on" || normalized === "yes";
}

function number(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function text(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) {
    return fallback;
  }
  return String(value).trim() || fallback;
}

function getPayload(data: unknown): Record<string, unknown> {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    if (record.data && typeof record.data === "object" && !Array.isArray(record.data)) {
      return record.data as Record<string, unknown>;
    }
    return record;
  }
  return {};
}

function apiMessage(payload: unknown): string {
  const record = getPayload(payload);
  const errors = record.errors;

  if (Array.isArray(errors) && errors[0] && typeof errors[0] === "object") {
    return text((errors[0] as Record<string, unknown>).message, "The request could not be completed.");
  }

  if (errors && typeof errors === "object") {
    const first = Object.values(errors as Record<string, unknown>)[0];
    if (Array.isArray(first) && first.length) {
      return text(first[0], "The request could not be completed.");
    }
  }

  return text(record.message, "The request could not be completed.");
}

function apiPath(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (normalized.startsWith("/api/v1/")) {
    return `${API_ORIGIN}${normalized}`;
  }

  return `${API_BASE_URL}${normalized}`;
}

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const url = new URL(apiPath(path));
  Object.entries(options.query ?? {}).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), options.timeoutMs ?? 25000);

  try {
    const response = await fetch(url.toString(), {
      method: options.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(options.form ? {} : { "Content-Type": "application/json" }),
        "X-localization": "en",
        ...(options.branchId ? { "branch-id": String(options.branchId), branch_id: String(options.branchId) } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {})
      },
      body: options.form ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
      signal: controller.signal
    });

    const contentType = response.headers.get("content-type") ?? "";
    const data = contentType.includes("application/json") ? await response.json() : await response.text();

    if (!response.ok) {
      throw new ApiError(apiMessage(data), response.status, data);
    }

    const payload = getPayload(data);
    const status = payload.status;
    if (status === false || status === "error" || payload.status_code === 401) {
      throw new ApiError(apiMessage(data), response.status, data);
    }

    return data as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function serverApiRequest<T>(
  path: string,
  options: { branchId?: number | null; query?: Record<string, string | number>; revalidate?: number } = {}
): Promise<T> {
  const url = new URL(apiPath(path));
  Object.entries(options.query ?? {}).forEach(([key, value]) => url.searchParams.set(key, String(value)));
  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      "X-localization": "en",
      ...(options.branchId ? { "branch-id": String(options.branchId), branch_id: String(options.branchId) } : {})
    },
    next: { revalidate: options.revalidate ?? 60 }
  });
  if (!response.ok) {
    throw new Error(`API request failed with ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export function getPublicAssetUrl(value?: string | null, base?: string | null): string | null {
  if (!value) {
    return null;
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  if (!base) {
    return `${API_ORIGIN}/storage-proxy.php?path=restaurant/${value.replace(/^\/+/, "")}`;
  }

  return `${base.replace(/\/$/, "")}/${value.replace(/^\/+/, "")}`;
}

function normalizeGateway(entry: Record<string, unknown>): PaymentGateway {
  return {
    gateway: text(entry.gateway),
    label: text(entry.label ?? entry.gateway_title ?? entry.gateway),
    status: number(entry.status),
    enabledForCheckout: bool(entry.enabled_for_checkout),
    gatewayTitle: text(entry.gateway_title ?? entry.label ?? entry.gateway),
    clientFlow: text(entry.client_flow),
    checkoutEndpoint: text(entry.checkout_endpoint) || null,
    statusEndpoint: text(entry.status_endpoint) || null
  };
}

function normalizePaymentGatewayContract(raw: unknown): PaymentGatewayContract | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const record = raw as Record<string, unknown>;

  return {
    digitalPaymentEnabled: bool(record.digital_payment_enabled),
    activeGateway: text(record.active_gateway) || null,
    activeGateways: asArray(record.active_gateways).map((entry) => text(entry)).filter(Boolean),
    foregroundGateways: asArray(record.foreground_gateways).map((entry) => text(entry)).filter(Boolean),
    deferredGateways: asArray(record.deferred_gateways).map((entry) => text(entry)).filter(Boolean),
    multipleActiveGateways:
      record.multiple_active_gateways === true || asArray(record.multiple_active_gateways).length > 0,
    configurationError: text(record.configuration_error) || null,
    gateways: asArray(record.gateways)
      .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object" && !Array.isArray(entry))
      .map(normalizeGateway)
  };
}

function normalizeCustomerPaymentOptions(raw: unknown): CustomerPaymentOptionsContract | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const record = raw as Record<string, unknown>;

  return {
    digitalPaymentEnabled: bool(record.digital_payment_enabled),
    statusPolling: record.status_polling !== false,
    activeProcessor: text(record.active_processor) || null,
    configurationError: text(record.configuration_error) || null,
    options: asArray(record.options)
      .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object" && !Array.isArray(entry))
      .map((entry) => ({
        key: text(entry.key, "cash_on_delivery") as CustomerPaymentOption["key"],
        label: text(entry.label, "Payment"),
        enabled: bool(entry.enabled),
        flow: text(entry.flow, "offline"),
        fields: asArray(entry.fields).map((field) => text(field)).filter(Boolean),
        description: text(entry.description)
      }))
  };
}

export function normalizeConfig(raw: unknown): AppConfig {
  const record = getPayload(raw);

  return {
    restaurantName: text(record.restaurant_name, "Ismak Foods"),
    logoUrl: text(record.restaurant_logo_url) || null,
    logoPath: text(record.restaurant_logo) || null,
    faviconUrl: text(record.restaurant_fav_icon_url) || null,
    faviconPath: text(record.restaurant_fav_icon) || null,
    baseUrls: (record.base_urls && typeof record.base_urls === "object" ? record.base_urls : {}) as Record<string, string>,
    currencySymbol: text(record.currency_symbol, "UGX"),
    currencySymbolPosition: record.currency_symbol_position === "right" ? "right" : "left",
    deliveryCharge: number(record.delivery_charge),
    minimumOrderValue: number(record.minimum_order_value),
    delivery: bool(record.delivery),
    selfPickup: bool(record.self_pickup),
    guestCheckout: bool(record.guest_checkout),
    checkoutAuthRequired: record.checkout_auth_required === true || !bool(record.guest_checkout),
    cashOnDelivery: bool(record.cash_on_delivery),
    digitalPayment: bool(record.digital_payment),
    offlinePayment: bool(record.offline_payment),
    branches: asArray(record.branches)
      .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object" && !Array.isArray(entry))
      .map((entry) => ({
        id: number(entry.id),
        name: text(entry.name, "Branch"),
        address: text(entry.address),
        preparationTime: number(entry.preparation_time, 30),
        latitude: Number.isFinite(Number.parseFloat(String(entry.latitude))) ? Number.parseFloat(String(entry.latitude)) : null,
        longitude: Number.isFinite(Number.parseFloat(String(entry.longitude))) ? Number.parseFloat(String(entry.longitude)) : null,
        coverageKm: number(entry.coverage, 0) || null
      }))
      .filter((branch) => branch.id > 0),
    socialLogin: {
      google: bool((record.social_login as Record<string, unknown> | undefined)?.google),
      facebook: bool((record.social_login as Record<string, unknown> | undefined)?.facebook),
      apple: bool((record.apple_login as Record<string, unknown> | undefined)?.status)
    },
    loginOptions: (() => {
      const options = getPayload(getPayload(record.customer_login).login_option);
      const hasOptions = Object.keys(options).length > 0;
      return {
        manual: hasOptions ? bool(options.manual_login) : true,
        otp: hasOptions ? bool(options.otp_login) : false,
        social: hasOptions ? bool(options.social_media_login) : true
      };
    })(),
    phone: text(record.restaurant_phone) || null,
    email: text(record.restaurant_email) || null,
    address: text(record.restaurant_address) || null,
    openTime: text(record.restaurant_open_time) || null,
    closeTime: text(record.restaurant_close_time) || null,
    maintenance: bool(record.maintenance_mode),
    vegLabels: bool(record.is_veg_non_veg_active),
    halalLabels: bool(record.halal_tag_status),
    scheduleSlotMinutes: number(record.schedule_order_slot_duration, 0),
    wallet: bool(record.wallet_status),
    loyalty: {
      on: bool(record.loyalty_point_status),
      earnPercent: number(record.loyalty_point_item_purchase_point),
      exchangeRate: number(record.loyalty_point_exchange_rate),
      minimum: number(record.loyalty_point_minimum_point)
    },
    referral: {
      on: bool(record.ref_earning_status),
      friendDiscount: bool(record.customer_referred_discount_status) ? number(record.customer_referred_discount_amount) : 0,
      friendDiscountType: text(record.customer_referred_discount_type, "amount")
    },
    paymentGatewayContract: normalizePaymentGatewayContract(record.payment_gateway_contract),
    customerPaymentOptions: normalizeCustomerPaymentOptions(record.customer_payment_options)
  };
}

export async function getConfig(): Promise<AppConfig> {
  const raw = await serverApiRequest<unknown>("/config");
  return normalizeConfig(raw);
}

/** Server-side menu load for the default branch, so the menu is in the first HTML response. */
export async function getServerMenu(config: AppConfig, branchId: number | null): Promise<{ categories: Category[]; products: Product[] }> {
  const [rawCategories, rawProducts] = await Promise.all([
    serverApiRequest<unknown>("/categories", { branchId, query: { limit: 100, offset: 1 } }),
    serverApiRequest<unknown>("/products/latest", { branchId, query: { limit: 200, offset: 1 } })
  ]);
  const categoryPayload = getPayload(rawCategories);
  const categories = (asArray(categoryPayload.categories).length ? asArray(categoryPayload.categories) : asArray(rawCategories))
    .map((entry) => normalizeCategory(entry, config.baseUrls.category_image_url))
    .filter((category) => category.id > 0 && category.name)
    .sort((left, right) => left.priority - right.priority || left.name.localeCompare(right.name));
  const productPayload = getPayload(rawProducts);
  const products = (asArray(productPayload.products).length ? asArray(productPayload.products) : asArray(rawProducts))
    .map((entry) => normalizeProduct(entry, config))
    .filter((product) => product.id > 0);
  return { categories, products };
}

export function normalizeProduct(raw: unknown, config: AppConfig): Product {
  const record = getPayload(raw);
  const branchProduct = getPayload(record.branch_product);
  const price = number(record.price ?? branchProduct.price);
  const discountedPrice = number(record.discounted_price ?? branchProduct.discounted_price ?? price);
  const image = Array.isArray(record.image) ? record.image[0] : record.image;
  const prep = number(branchProduct.preparation_time, 25);

  return {
    id: number(record.id),
    name: text(record.name, "Menu item"),
    description: text(record.description ?? record.details, "Freshly prepared by Ismak Foods."),
    imageUrl: getPublicAssetUrl(text(image), config.baseUrls.product_image_url),
    price,
    discountPrice: discountedPrice && discountedPrice !== price ? discountedPrice : null,
    ...(() => {
      const summary = Array.isArray(record.rating) ? getPayload(record.rating[0]) : getPayload(record.rating);
      const average = number(summary.average ?? record.avg_rating, 0);
      const count = number(summary.total ?? record.reviews_count, NaN);
      return { rating: average > 0 ? Math.round(average * 10) / 10 : null, reviewCount: Number.isFinite(count) ? count : null };
    })(),
    restaurantName: text(record.restaurant_name ?? record.branch_name, config.restaurantName),
    deliveryEta: `${prep}-${prep + 10} min`,
    variations: normalizeProductVariations(record),
    categoryIds: asArray(record.category_ids)
      .map((entry) => number(getPayload(entry).id ?? entry))
      .filter((id) => id > 0),
    recommended: bool(record.is_recommended),
    veg: text(record.product_type) === "veg",
    halal: bool(branchProduct.halal_status ?? record.halal_status),
    available: Object.keys(branchProduct).length ? bool(branchProduct.is_available ?? 1) && number(record.status, 1) === 1 : number(record.status, 1) === 1
  };
}

export async function fetchCategories(branchId?: number | null, imageBase?: string | null): Promise<Category[]> {
  const raw = await apiRequest<unknown>("/categories", { branchId, query: { limit: 100, offset: 1 } });
  const payload = getPayload(raw);
  const source = asArray(payload.categories).length ? asArray(payload.categories) : asArray(raw);
  return source
    .map((entry) => normalizeCategory(entry, imageBase))
    .filter((category) => category.id > 0 && category.name)
    .sort((left, right) => left.priority - right.priority || left.name.localeCompare(right.name));
}

export async function fetchMenu(config: AppConfig, branchId?: number | null): Promise<Product[]> {
  const raw = await apiRequest<unknown>("/products/latest", {
    query: { limit: 200, offset: 1 },
    branchId
  });
  const payload = getPayload(raw);
  const source = asArray(payload.products).length ? asArray(payload.products) : asArray(raw);
  return source.map((entry) => normalizeProduct(entry, config)).filter((product) => product.id > 0);
}

export type CustomerInfo = {
  name: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
};

export async function fetchCustomerInfo(token: string): Promise<CustomerInfo> {
  const record = getPayload(await apiRequest<unknown>("/customer/info", { token }));
  const firstName = text(record.f_name);
  const lastName = text(record.l_name);
  return {
    name: [firstName, lastName].filter(Boolean).join(" ") || text(record.name),
    firstName,
    lastName,
    phone: text(record.phone),
    email: text(record.email)
  };
}

export async function updateCustomerInfo(token: string, input: { firstName: string; lastName: string; phone: string; email: string }): Promise<void> {
  await apiRequest<unknown>("/customer/update-profile", {
    method: "PUT",
    token,
    body: { f_name: input.firstName, l_name: input.lastName, phone: input.phone, email: input.email }
  });
}

function optionPrice(option: Record<string, unknown>): number {
  return number(option.price ?? option.option_price ?? option.optionPrice);
}

function hasOptionValues(entry: unknown): entry is Record<string, unknown> {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    return false;
  }
  const record = entry as Record<string, unknown>;
  return asArray(record.values ?? record.options).length > 0;
}

function uniqueVariationGroups(groups: ProductVariation[]): ProductVariation[] {
  const seen = new Set<string>();
  return groups.filter((group) => {
    const key = `${group.name.toLowerCase()}:${group.values.map((value) => value.name.toLowerCase()).join("|")}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function normalizeProductVariations(record: Record<string, unknown>): ProductVariation[] {
  const branchProduct = getPayload(record.branch_product);
  const rawVariationSources = [
    ...asArray(branchProduct.variations),
    ...asArray(record.variations ?? record.variation)
  ];
  const groupedSource = [
    ...rawVariationSources.filter(hasOptionValues),
    ...asArray(record.variations_json),
    ...asArray(record.choice_options ?? record.choiceOptions),
    ...asArray(record.option_groups)
  ];
  const flatSource = rawVariationSources.filter((entry) => !hasOptionValues(entry));

  const flatByName = new Map<string, number>();
  flatSource.forEach((entry) => {
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const value = entry as Record<string, unknown>;
      const name = text(value.name ?? value.type ?? value.label).toLowerCase();
      if (name) {
        flatByName.set(name, optionPrice(value));
      }
    }
  });

  if (groupedSource.length) {
    const variationGroups = groupedSource
      .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object" && !Array.isArray(entry))
      .map((group, groupIndex) => {
        const sourceValues = asArray(group.values ?? group.options);
        const required = bool(group.required);
        const type: ProductVariation["type"] =
          ["multi", "multiple"].includes(text(group.type ?? group.selection_type, "single").toLowerCase()) ? "multi" : "single";
        const min = Math.max(required ? 1 : 0, number(group.min ?? group.min_select ?? group.minimum, required ? 1 : 0));
        const max = Math.max(type === "single" ? 1 : min, number(group.max ?? group.max_select ?? group.maximum, type === "single" ? 1 : 99));
        const values = sourceValues
          .map((option, optionIndex): ProductOption | null => {
            const optionRecord =
              option && typeof option === "object" && !Array.isArray(option)
                ? (option as Record<string, unknown>)
                : { name: option, value: option };
            const name = text(optionRecord.name ?? optionRecord.title ?? optionRecord.label ?? optionRecord.value, `Option ${optionIndex + 1}`);
            const fallbackPrice = flatByName.get(name.toLowerCase()) ?? 0;
            return {
              id: text(optionRecord.id ?? optionRecord.value ?? optionRecord.name ?? `${groupIndex}-${optionIndex}`),
              name,
              price: optionPrice(optionRecord) || fallbackPrice,
              source: "variation"
            };
          })
          .filter((value): value is ProductOption => Boolean(value));

        return {
          id: text(group.id ?? group.name ?? group.title ?? groupIndex),
          name: text(group.name ?? group.title, `Option group ${groupIndex + 1}`),
          type,
          required: required || min > 0,
          min,
          max,
          values
        };
      })
      .filter((group) => group.values.length);

    return uniqueVariationGroups(variationGroups).concat(normalizeProductAddOns(record));
  }

  const values = flatSource
    .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object" && !Array.isArray(entry))
    .map((entry, index) => ({
      id: text(entry.id ?? entry.type ?? entry.name ?? index),
      name: text(entry.name ?? entry.label ?? entry.type, `Variation ${index + 1}`),
      price: optionPrice(entry),
      source: "variation" as const
    }))
    .filter((entry) => entry.name);

  const flatGroups: ProductVariation[] = values.length
    ? [
        {
          id: "variation",
          name: "Variation",
          type: "single",
          required: true,
          min: 1,
          max: 1,
          values
        }
      ]
    : [];
  return flatGroups.concat(normalizeProductAddOns(record));
}

function normalizeProductAddOns(record: Record<string, unknown>): ProductVariation[] {
  const addOns = asArray(record.add_ons ?? record.addOns)
    .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object" && !Array.isArray(entry))
    .map((entry): ProductOption | null => {
      const id = number(entry.id);
      const name = text(entry.name ?? entry.label);
      if (!id || !name) {
        return null;
      }
      return {
        id: `add-on-${id}`,
        name,
        price: optionPrice(entry),
        source: "add_on",
        addOnId: id
      };
    })
    .filter((entry): entry is ProductOption => Boolean(entry));

  return addOns.length
    ? [
        {
          id: "add_ons",
          name: "Extras",
          type: "multi",
          required: false,
          min: 0,
          max: addOns.length,
          values: addOns
        }
      ]
    : [];
}

export async function fetchProducts(config: AppConfig, branchId?: number | null): Promise<Product[]> {
  const raw = await apiRequest<unknown>("/products/latest", {
    query: { limit: 40, offset: 1 },
    branchId
  });
  const payload = getPayload(raw);
  const source = asArray(payload.products).length ? asArray(payload.products) : asArray(raw);
  return source.map((entry) => normalizeProduct(entry, config)).filter((product) => product.id > 0);
}

export async function searchProducts(config: AppConfig, search: string, branchId?: number | null): Promise<Product[]> {
  const raw = await apiRequest<unknown>("/products/search", {
    method: "POST",
    branchId,
    body: { name: search, limit: 40, offset: 1 }
  });
  const payload = getPayload(raw);
  return asArray(payload.products).map((entry) => normalizeProduct(entry, config)).filter((product) => product.id > 0);
}

export async function loginWithPassword(identifier: string, password: string): Promise<string> {
  const emailLike = identifier.includes("@");
  const response = await apiRequest<unknown>("/auth/login", {
    method: "POST",
    body: {
      email_or_phone: identifier.trim(),
      password,
      type: emailLike ? "email" : "phone"
    }
  });
  return text(getPayload(response).token);
}

export async function socialLogin(input: {
  token: string;
  uniqueId: string;
  email?: string;
  medium: SocialMedium;
}): Promise<SocialLoginResult> {
  const response = await apiRequest<unknown>("/auth/social-login", {
    method: "POST",
    body: {
      token: input.token,
      unique_id: input.uniqueId,
      email: input.email,
      medium: input.medium
    }
  });
  const payload = getPayload(response);
  return {
    token: text(payload.token),
    needsRegistration: Boolean(payload.temp_token),
    tempToken: text(payload.temp_token) || undefined
  };
}

export async function registerWithSocialMedia(name: string, phone: string, email: string, medium: SocialMedium): Promise<string> {
  const response = await apiRequest<unknown>("/auth/registration-with-social-media", {
    method: "POST",
    body: { name, phone, email, medium }
  });
  return text(getPayload(response).token);
}

export async function registerWithOtp(name: string, phone: string, email?: string): Promise<string> {
  const response = await apiRequest<unknown>("/auth/registration-with-otp", {
    method: "POST",
    body: { name, phone, email: email || null }
  });
  return text(getPayload(response).token);
}

export async function requestPhoneOtp(phone: string): Promise<string> {
  const response = await apiRequest<unknown>("/auth/check-phone", {
    method: "POST",
    body: { phone }
  });
  return text(getPayload(response).message, "OTP sent.");
}

export async function verifyPhoneOtp(phone: string, token: string): Promise<string> {
  const response = await apiRequest<unknown>("/auth/verify-otp", {
    method: "POST",
    body: { phone, token }
  });
  return text(getPayload(response).token);
}

export async function fetchAddresses(token: string): Promise<Address[]> {
  const response = await apiRequest<unknown>("/customer/address/list", { token });
  return asArray(response).map((entry) => {
    const record = getPayload(entry);
    return {
      id: number(record.id),
      label: text(record.address_type, "Address"),
      address: text(record.address),
      contactName: text(record.contact_person_name),
      contactPhone: text(record.contact_person_number),
      isDefault: bool(record.is_default),
      latitude: Number.isFinite(Number.parseFloat(text(record.latitude))) ? Number.parseFloat(text(record.latitude)) : null,
      longitude: Number.isFinite(Number.parseFloat(text(record.longitude))) ? Number.parseFloat(text(record.longitude)) : null
    };
  });
}

export type AddressInput = {
  label: string;
  address: string;
  contactName: string;
  contactPhone: string;
  latitude?: number | null;
  longitude?: number | null;
  makeDefault?: boolean;
};

function addressBody(input: AddressInput) {
  const body: Record<string, unknown> = {
    address_type: input.label,
    address: input.address,
    contact_person_name: input.contactName,
    contact_person_number: input.contactPhone,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null
  };
  // The API clears the current default whenever `is_default` is present at all, so only send it to set one.
  if (input.makeDefault) body.is_default = 1;
  return body;
}

export async function addAddress(token: string, input: AddressInput): Promise<void> {
  await apiRequest<unknown>("/customer/address/add", { method: "POST", token, body: addressBody(input) });
}

export async function updateAddress(token: string, id: number, input: AddressInput): Promise<void> {
  await apiRequest<unknown>(`/customer/address/update/${id}`, { method: "PUT", token, body: addressBody(input) });
}

export async function deleteAddress(token: string, id: number): Promise<void> {
  await apiRequest<unknown>("/customer/address/delete", { method: "DELETE", token, query: { address_id: id } });
}

/* ---------------- Search ---------------- */

export async function fetchSearchSuggestions(term: string, branchId?: number | null): Promise<string[]> {
  const raw = await apiRequest<unknown>("/products/search-suggestion", { branchId, query: { name: term }, timeoutMs: 8000 });
  return asArray(raw).map((entry) => text(entry)).filter(Boolean).slice(0, 8);
}

export async function fetchPopularTags(): Promise<string[]> {
  const raw = await apiRequest<unknown>("/tag/popular", { timeoutMs: 8000 });
  return asArray(raw).map((entry) => text(entry)).filter(Boolean).slice(0, 8);
}

/* ---------------- Cart suggestions and re-order ---------------- */

export async function fetchFrequentlyBought(config: AppConfig, branchId?: number | null): Promise<Product[]> {
  const raw = await apiRequest<unknown>("/products/frequently-bought", { branchId, query: { limit: 12, offset: 1 }, timeoutMs: 10000 });
  const payload = getPayload(raw);
  return asArray(payload.products).map((entry) => normalizeProduct(entry, config)).filter((product) => product.id > 0);
}

export type ReorderLine = { productId: number; quantity: number; hadOptions: boolean };

/** What an earlier order contained, and the same dishes as they are on the menu now. */
export async function fetchReorder(token: string, orderId: number, config: AppConfig, branchId?: number | null): Promise<{ lines: ReorderLine[]; products: Product[] }> {
  const [detailsRaw, reorderRaw] = await Promise.all([
    apiRequest<unknown>("/customer/order/details", { token, query: { order_id: orderId } }),
    apiRequest<unknown>("/products/re-order", { method: "POST", token, branchId, body: { order_id: orderId } })
  ]);
  const lines = asArray(detailsRaw).map((entry) => {
    const record = getPayload(entry);
    const addOns = asArray(record.add_on_ids);
    const variations = asArray(record.variation ?? record.variations);
    return { productId: number(record.product_id), quantity: Math.max(1, number(record.quantity, 1)), hadOptions: addOns.length > 0 || variations.length > 0 };
  }).filter((line) => line.productId > 0);
  const products = asArray(getPayload(reorderRaw).products).map((entry) => normalizeProduct(entry, config)).filter((product) => product.id > 0);
  return { lines, products };
}

/* ---------------- Coupons ---------------- */

export type Coupon = {
  code: string;
  title: string;
  discountType: "percent" | "amount";
  discount: number;
  maxDiscount: number;
  minPurchase: number;
};

function normalizeCoupon(raw: unknown): Coupon {
  const record = getPayload(raw);
  return {
    code: text(record.code),
    title: text(record.title, text(record.code)),
    discountType: text(record.discount_type) === "percent" ? "percent" : "amount",
    discount: number(record.discount),
    maxDiscount: number(record.max_discount),
    minPurchase: number(record.min_purchase)
  };
}

export async function fetchCoupons(token: string, amount: number): Promise<{ available: Coupon[]; unavailable: Coupon[] }> {
  const raw = getPayload(await apiRequest<unknown>("/coupon/list", { token, query: { amount } }));
  return { available: asArray(raw.available).map(normalizeCoupon).filter((c) => c.code), unavailable: asArray(raw.unavailable).map(normalizeCoupon).filter((c) => c.code) };
}

export async function applyCoupon(token: string, code: string): Promise<Coupon> {
  return normalizeCoupon(await apiRequest<unknown>("/coupon/apply", { token, query: { code: code.trim() } }));
}

/** The saving a coupon gives on a subtotal: a percentage capped at max_discount, or a fixed amount. */
export function couponDiscount(coupon: Coupon | null, subtotal: number): number {
  if (!coupon || subtotal < coupon.minPurchase) return 0;
  const raw = coupon.discountType === "percent" ? (subtotal * coupon.discount) / 100 : coupon.discount;
  const capped = coupon.discountType === "percent" && coupon.maxDiscount > 0 ? Math.min(raw, coupon.maxDiscount) : raw;
  return Math.max(0, Math.min(Math.round(capped), subtotal));
}

/* ---------------- Managing an order ---------------- */

export async function cancelOrder(token: string, orderId: number): Promise<void> {
  await apiRequest<unknown>("/customer/order/cancel", { method: "PUT", token, body: { order_id: orderId, _method: "put" } });
}

export async function changeOrderPaymentMethod(token: string, orderId: number, paymentMethod: string): Promise<void> {
  await apiRequest<unknown>("/customer/order/payment-method", { method: "PUT", token, body: { order_id: orderId, payment_method: paymentMethod } });
}

/* ---------------- Password reset ---------------- */

export function identifierType(value: string): "email" | "phone" {
  return value.includes("@") ? "email" : "phone";
}

export async function requestPasswordReset(identifier: string): Promise<void> {
  await apiRequest<unknown>("/auth/forgot-password", { method: "POST", body: { email_or_phone: identifier.trim(), type: identifierType(identifier) } });
}

export async function verifyResetCode(identifier: string, code: string): Promise<void> {
  await apiRequest<unknown>("/auth/verify-token", { method: "POST", body: { email_or_phone: identifier.trim(), reset_token: code.trim() } });
}

export async function resetPassword(identifier: string, code: string, password: string): Promise<void> {
  await apiRequest<unknown>("/auth/reset-password", {
    method: "PUT",
    body: { email_or_phone: identifier.trim(), reset_token: code.trim(), type: identifierType(identifier), password, confirm_password: password }
  });
}

/* ---------------- Address search (Google Places through the API) ---------------- */

export type PlaceSuggestion = { placeId: string; label: string };

/** Returns [] whenever the API's map key is not set up, so callers can hide the feature. */
export async function searchPlaces(term: string): Promise<PlaceSuggestion[]> {
  try {
    const raw = getPayload(await apiRequest<unknown>("/mapapi/place-api-autocomplete", { query: { search_text: term }, timeoutMs: 8000 }));
    return asArray(raw.suggestions)
      .map((entry) => getPayload(getPayload(entry).placePrediction))
      .map((prediction) => ({ placeId: text(prediction.placeId), label: text(getPayload(prediction.text).text) }))
      .filter((place) => place.placeId && place.label)
      .slice(0, 5);
  } catch {
    return [];
  }
}

export async function placeDetails(placeId: string): Promise<{ address: string; latitude: number; longitude: number } | null> {
  try {
    const raw = getPayload(await apiRequest<unknown>("/mapapi/place-api-details", { query: { placeid: placeId }, timeoutMs: 8000 }));
    const location = getPayload(raw.location);
    const latitude = number(location.latitude, Number.NaN), longitude = number(location.longitude, Number.NaN);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return { address: text(raw.formattedAddress ?? getPayload(raw.displayName).text), latitude, longitude };
  } catch {
    return null;
  }
}

export async function placeOrder(input: {
  token: string;
  branchId: number;
  cart: CartLinePayload[];
  orderAmount: number;
  paymentMethod: string;
  orderType: "delivery" | "take_away";
  deliveryAddressId?: number | null;
  orderNote?: string;
  /** Omitted = as soon as possible. Otherwise the slot start, "HH:MM", on `scheduledDate`. */
  scheduledTime?: string | null;
  scheduledDate?: string | null;
  distanceKm?: number | null;
  coupon?: { code: string; title: string; discount: number } | null;
}): Promise<OrderPlacementResult> {
  const scheduled = Boolean(input.scheduledTime && input.scheduledDate);
  const body: Record<string, unknown> = {
    cart: input.cart,
    // The amount after any coupon, before delivery: the API adds its own delivery charge.
    order_amount: input.orderAmount,
    payment_method: input.paymentMethod,
    order_type: input.orderType,
    branch_id: input.branchId,
    delivery_time: scheduled ? input.scheduledTime : "now",
    delivery_date: scheduled ? input.scheduledDate : localDate(new Date()),
    // Used only when the branch charges by distance; 2 km stays the fallback when the address has no coordinates.
    distance: input.distanceKm != null ? Math.round(input.distanceKm * 10) / 10 : 2,
    is_partial: 0,
    order_note: input.orderNote ?? ""
  };
  if (input.coupon && input.coupon.discount > 0) {
    body.coupon_code = input.coupon.code;
    body.coupon_discount_amount = input.coupon.discount;
    body.coupon_discount_title = input.coupon.title;
  }

  if (input.orderType === "delivery" && input.deliveryAddressId) {
    body.delivery_address_id = input.deliveryAddressId;
  }

  const response = await apiRequest<unknown>("/customer/order/place", {
    method: "POST",
    token: input.token,
    branchId: input.branchId,
    body
  });
  const payload = getPayload(response);

  return {
    orderId: number(payload.order_id ?? payload.id),
    amount: number(payload.order_amount ?? payload.amount ?? input.orderAmount),
    paymentMethod: text(payload.payment_method) || null,
    paymentStatus: text(payload.payment_status) || null,
    orderStatus: text(payload.order_status) || null,
    transactionReference: text(payload.transaction_reference) || null,
    raw: payload
  };
}

export async function initiatePayment(input: {
  token: string;
  endpoint: string;
  orderId: number;
  method: "mobile_money" | "card";
  phone?: string;
}): Promise<PaymentSession> {
  const response = await apiRequest<unknown>(input.endpoint || "/payment/initiate", {
    method: "POST",
    token: input.token,
    body: {
      order_id: input.orderId,
      method: input.method,
      channel: "web",
      phone: input.phone || undefined
    }
  });
  const payload = getPayload(response);

  return {
    orderId: number(payload.order_id ?? payload.orderId ?? input.orderId),
    state: text(payload.state, "waiting_for_payment"),
    checkoutUrl: text(payload.checkout_url ?? payload.checkoutUrl) || null,
    statusUrl: text(payload.status_url ?? payload.statusUrl) || null,
    reference: text(payload.reference) || null,
    message: text(payload.message, "Payment is waiting for backend confirmation."),
    raw: payload
  };
}

export async function fetchPaymentStatus(input: {
  token: string;
  orderId: number;
  endpoint?: string | null;
  statusUrl?: string | null;
}): Promise<PaymentStatus> {
  const endpoint = input.statusUrl || (input.endpoint ? input.endpoint.replace("{orderId}", String(input.orderId)) : `/payment/status/${input.orderId}`);
  const response = await apiRequest<unknown>(endpoint, { token: input.token });
  const payload = getPayload(response);

  return {
    orderId: number(payload.order_id ?? payload.orderId ?? input.orderId),
    state: text(payload.state, "pending"),
    paymentStatus: text(payload.payment_status ?? payload.paymentStatus, "pending"),
    orderStatus: text(payload.order_status ?? payload.orderStatus, "pending"),
    transactionReference: text(payload.transaction_reference ?? payload.transactionReference) || null,
    raw: payload
  };
}

export async function fetchOrders(token: string): Promise<OrderSummary[]> {
  const response = await apiRequest<unknown>("/customer/order/list", {
    token,
    query: { order_filter: "all", limit: 20, offset: 1 }
  });
  const payload = getPayload(response);
  const source = asArray(payload.orders).length ? asArray(payload.orders) : asArray(response);

  return source.map((entry) => {
    const record = getPayload(entry);
    return {
      id: number(record.id),
      amount: number(record.order_amount ?? record.amount),
      paymentStatus: text(record.payment_status, "unpaid"),
      paymentMethod: text(record.payment_method) || null,
      transactionReference: text(record.transaction_reference) || null,
      status: text(record.order_status, "pending"),
      createdAt: text(record.created_at) || null,
      itemCount: number(record.total_quantity ?? record.details_count)
    };
  });
}

export async function fetchOrderDetails(token: string, orderId: number): Promise<OrderDetails> {
  const response = await apiRequest<unknown>("/customer/order/details", {
    token,
    query: { order_id: orderId }
  });
  const lines = asArray(response);
  const first = getPayload(lines[0]);
  const order = getPayload(first.order);
  const items = lines.map((line) => {
    const record = getPayload(line);
    const details = getPayload(record.product_details);
    const variationLabels = asArray(record.variation).flatMap((variation) => {
      const value = getPayload(variation);
      if (Array.isArray(value.values)) {
        return value.values.map((entry) => `${text(value.name, "Option")}: ${text(getPayload(entry).label ?? getPayload(entry).name)}`);
      }
      return text(value.type ?? value.name) ? [text(value.type ?? value.name)] : [];
    });
    const qty = number(record.quantity);
    const unit = number(record.price);

    return {
      productId: number(record.product_id ?? details.id),
      name: text(details.name, "Order item"),
      quantity: qty,
      totalPrice: qty * unit,
      variations: variationLabels
    };
  });

  return {
    id: number(order.id ?? first.order_id ?? orderId),
    status: text(order.order_status, "pending"),
    paymentStatus: text(order.payment_status, "unpaid"),
    paymentMethod: text(order.payment_method) || null,
    transactionReference: text(order.transaction_reference) || null,
    totalAmount: number(order.order_amount, items.reduce((sum, item) => sum + item.totalPrice, 0)),
    items
  };
}

/* ---------------- Live order: tracking, rider, chat (Phase 3) ---------------- */

export type GeoPoint = { latitude: number; longitude: number };

export type TrackedOrder = {
  id: number;
  status: string;
  orderType: string;
  paymentMethod: string | null;
  paymentStatus: string;
  transactionReference: string | null;
  createdAt: string | null;
  /** "YYYY-MM-DD" and "HH:MM:SS" as the branch scheduled it. */
  deliveryDate: string | null;
  deliveryTime: string | null;
  /** Minutes the branch needs to prepare this order. */
  preparationMinutes: number;
  amount: number;
  deliveryCharge: number;
  couponDiscount: number;
  couponCode: string | null;
  tax: number;
  extraDiscount: number;
  note: string | null;
  branch: ({ id: number; name: string; address: string | null; phone: string | null } & Partial<GeoPoint>) | null;
  address: ({ address: string; contactName: string | null; contactPhone: string | null } & Partial<GeoPoint>) | null;
  rider: { id: number; name: string; phone: string | null; imageUrl: string | null; rating: number | null } | null;
};

function coordinate(value: unknown): number | undefined {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed !== 0 ? parsed : undefined;
}

function jsonRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      return getPayload(JSON.parse(value));
    } catch {
      return {};
    }
  }
  return getPayload(value);
}

export async function fetchTrackedOrder(token: string, orderId: number): Promise<TrackedOrder> {
  const response = await apiRequest<unknown>("/customer/order/track", { token, query: { order_id: orderId } });
  const order = getPayload(response);
  const branch = jsonRecord(order.branch);
  const address = jsonRecord(order.delivery_address);
  const rider = jsonRecord(order.delivery_man);
  const ratings = asArray(rider.rating);
  const average = ratings.length ? number(getPayload(ratings[0]).average, NaN) : NaN;
  const riderImage = text(rider.image);
  const preparation = number(order.preparation_time) || number(branch.preparation_time) || 30;

  return {
    id: number(order.id, orderId),
    status: text(order.order_status, "pending"),
    orderType: text(order.order_type, "delivery"),
    paymentMethod: text(order.payment_method) || null,
    paymentStatus: text(order.payment_status, "unpaid"),
    transactionReference: text(order.transaction_reference) || null,
    createdAt: text(order.created_at) || null,
    deliveryDate: text(order.delivery_date) || null,
    deliveryTime: text(order.delivery_time) || null,
    preparationMinutes: preparation,
    amount: number(order.order_amount),
    deliveryCharge: number(order.delivery_charge),
    couponDiscount: number(order.coupon_discount_amount),
    couponCode: text(order.coupon_code) || null,
    tax: number(order.total_tax_amount),
    extraDiscount: number(order.extra_discount),
    note: text(order.order_note) || null,
    branch: branch.id
      ? { id: number(branch.id), name: text(branch.name, "Branch"), address: text(branch.address) || null, phone: text(branch.phone) || null, latitude: coordinate(branch.latitude), longitude: coordinate(branch.longitude) }
      : null,
    address: text(address.address)
      ? {
          address: text(address.address),
          contactName: text(address.contact_person_name) || null,
          contactPhone: text(address.contact_person_number) || null,
          latitude: coordinate(address.latitude),
          longitude: coordinate(address.longitude)
        }
      : null,
    rider: rider.id
      ? {
          id: number(rider.id),
          name: [text(rider.f_name), text(rider.l_name)].filter(Boolean).join(" ") || "Your rider",
          phone: text(rider.phone) || null,
          imageUrl: riderImage ? getPublicAssetUrl(riderImage, `${API_ORIGIN}/storage-proxy.php?path=delivery-man`) : null,
          rating: Number.isFinite(average) && average > 0 ? Math.round(average * 10) / 10 : null
        }
      : null
  };
}

/** The rider's last reported position for this order, or null before the first report. */
export async function fetchRiderLocation(token: string, orderId: number, riderId: number): Promise<(GeoPoint & { at: string | null }) | null> {
  // The API only shows the rider to the order's owner, so this needs the customer's token.
  const response = await apiRequest<unknown>("/delivery-man/last-location", { token, query: { order_id: orderId, deliveryman_id: riderId } });
  const record = getPayload(response);
  const latitude = coordinate(record.latitude);
  const longitude = coordinate(record.longitude);
  if (latitude === undefined || longitude === undefined) return null;
  return { latitude, longitude, at: text(record.time ?? record.updated_at) || null };
}

export type ChatMessage = { id: string; mine: boolean; text: string; images: string[]; at: string | null; sender: string | null };

function imageList(value: unknown): string[] {
  const list = typeof value === "string" ? (() => { try { return JSON.parse(value); } catch { return []; } })() : value;
  return asArray(list).map((entry) => text(entry)).filter(Boolean);
}

/** Messages between the customer and the rider on one order, oldest first. */
export async function fetchOrderMessages(token: string, orderId: number): Promise<ChatMessage[]> {
  const response = await apiRequest<unknown>("/customer/message/get-order-message", { token, query: { order_id: orderId, limit: 50, offset: 1 } });
  return asArray(getPayload(response).messages)
    .map((entry) => {
      const record = getPayload(entry);
      const customer = getPayload(record.customer_id);
      const rider = getPayload(record.deliveryman_id);
      const mine = record.customer_id !== null && record.customer_id !== undefined;
      return {
        id: `m${text(record.id)}`,
        mine,
        text: text(record.message),
        images: imageList(record.attachment),
        at: text(record.created_at) || null,
        sender: text(mine ? customer.name : rider.name) || null
      };
    })
    .reverse();
}

/** Messages with the Ismak Foods team, oldest first. Each record can hold the customer's message and the team's reply. */
export async function fetchSupportMessages(token: string): Promise<ChatMessage[]> {
  const response = await apiRequest<unknown>("/customer/message/get-admin-message", { token, query: { limit: 50, offset: 1 } });
  return asArray(getPayload(response).messages)
    .flatMap((entry) => {
      const record = getPayload(entry);
      const at = text(record.created_at) || null;
      const out: ChatMessage[] = [];
      const images = imageList(record.image);
      if (text(record.message) || (images.length && !record.is_reply)) out.push({ id: `s${text(record.id)}`, mine: true, text: text(record.message), images, at, sender: null });
      if (text(record.reply)) out.push({ id: `r${text(record.id)}`, mine: false, text: text(record.reply), images: record.is_reply ? images : [], at: text(record.updated_at) || at, sender: "Ismak Foods" });
      return out;
    })
    .reverse();
}

function messageForm(message: string, images: File[], extra: Record<string, string> = {}) {
  const form = new FormData();
  Object.entries(extra).forEach(([key, value]) => form.append(key, value));
  if (message.trim()) form.append("message", message.trim());
  images.forEach((file) => form.append("image[]", file));
  return form;
}

export async function sendOrderMessage(token: string, orderId: number, message: string, images: File[] = []) {
  await apiRequest("/customer/message/send/customer", { method: "POST", token, form: messageForm(message, images, { order_id: String(orderId) }) });
}

export async function sendSupportMessage(token: string, message: string, images: File[] = []) {
  await apiRequest("/customer/message/send-admin-message", { method: "POST", token, form: messageForm(message, images) });
}

/* ---------------- Loyalty and growth (Phase 4) ---------------- */

export type Review = { id: number; name: string; rating: number; comment: string; images: string[]; at: string | null };
export type ReviewSummary = { average: number; total: number; groups: Record<number, number>; reviews: Review[] };

export async function fetchProductReviews(productId: number, config: AppConfig): Promise<ReviewSummary> {
  const response = getPayload(await apiRequest<unknown>(`/products/reviews/${productId}`, { query: { limit: 10, offset: 1 } }));
  const info = getPayload(response.rating_info);
  const groups: Record<number, number> = {};
  asArray(info.rating_group_count).forEach((entry) => {
    const record = getPayload(entry);
    groups[Math.round(number(record.rating))] = number(record.total);
  });
  const base = config.baseUrls.review_image_url ?? `${API_ORIGIN}/storage-proxy.php?path=review`;
  const reviews = asArray(getPayload(response.reviews).reviews).map((entry) => {
    const record = getPayload(entry);
    const customer = getPayload(record.customer);
    const first = text(customer.f_name);
    const last = text(customer.l_name);
    return {
      id: number(record.id),
      // First name and initial only: reviews are public.
      name: first ? `${first}${last ? ` ${last.charAt(0)}.` : ""}` : "Customer",
      rating: number(record.rating),
      comment: text(record.comment),
      images: asArray(record.attachment).map((image) => getPublicAssetUrl(text(image), base)).filter((url): url is string => !!url),
      at: text(record.created_at) || null
    };
  });
  return { average: number(info.average_rating), total: number(info.total_review), groups, reviews };
}

export async function submitReview(token: string, input: { productId: number; orderId: number; rating: number; comment: string; images?: File[] }) {
  const form = new FormData();
  form.append("product_id", String(input.productId));
  form.append("order_id", String(input.orderId));
  form.append("rating", String(input.rating));
  form.append("comment", input.comment.trim());
  (input.images ?? []).forEach((file) => form.append("attachment[]", file));
  await apiRequest("/products/reviews/submit", { method: "POST", token, form });
}

export async function fetchWishlist(token: string, config: AppConfig, branchId?: number | null): Promise<Product[]> {
  const response = getPayload(await apiRequest<unknown>("/customer/wish-list", { token, branchId, query: { limit: 100, offset: 1 } }));
  return asArray(response.products).map((entry) => normalizeProduct(entry, config)).filter((product) => product.id > 0);
}

export async function addToWishlist(token: string, productId: number) {
  await apiRequest("/customer/wish-list/add", { method: "POST", token, body: { product_id: productId } });
}

export async function removeFromWishlist(token: string, productId: number) {
  await apiRequest("/customer/wish-list/remove", { method: "DELETE", token, body: { type: "single", product_id: productId } });
}

export type Banner = { id: number; title: string; imageUrl: string; href: string | null };

export async function fetchBanners(config: AppConfig, branchId?: number | null): Promise<Banner[]> {
  const response = await apiRequest<unknown>("/banners", { branchId });
  const base = config.baseUrls.banner_image_url ?? `${API_ORIGIN}/storage-proxy.php?path=banner`;
  return asArray(response)
    .map((entry) => {
      const record = getPayload(entry);
      const productId = number(record.product_id);
      const categoryId = number(record.category_id);
      return {
        id: number(record.id),
        title: text(record.title),
        imageUrl: getPublicAssetUrl(text(record.image), base) ?? "",
        href: productId ? `/product/${productId}` : categoryId ? `/menu#category-${categoryId}` : null
      };
    })
    .filter((banner) => banner.id && banner.imageUrl);
}

export type Rewards = { walletBalance: number; points: number; referCode: string | null; ordersCount: number };

export async function fetchRewards(token: string): Promise<Rewards> {
  const record = getPayload(await apiRequest<unknown>("/customer/info", { token }));
  return {
    walletBalance: number(record.wallet_balance),
    points: number(record.point),
    referCode: text(record.refer_code) || null,
    ordersCount: number(record.orders_count)
  };
}

export type Transaction = { id: string; label: string; credit: number; debit: number; at: string | null };

const WALLET_LABELS: Record<string, string> = {
  add_fund_by_admin: "Credit from Ismak Foods",
  add_fund: "Money added",
  add_fund_bonus: "Bonus",
  loyalty_point_to_wallet: "Points converted",
  referral_order_place: "Referral reward",
  referrer: "Referral reward",
  order_place: "Order payment",
  order_refund: "Refund"
};

function transactions(response: unknown, typeKey: string, labels: Record<string, string>): Transaction[] {
  const payload = getPayload(response);
  const source = asArray(payload.data).length ? asArray(payload.data) : asArray(payload);
  return source.map((entry) => {
    const record = getPayload(entry);
    const type = text(record[typeKey]);
    return {
      id: text(record.transaction_id ?? record.id),
      label: labels[type] ?? (type ? type.replaceAll("_", " ") : "Transaction"),
      credit: number(record.credit),
      debit: number(record.debit),
      at: text(record.created_at) || null
    };
  });
}

export async function fetchWalletTransactions(token: string): Promise<Transaction[]> {
  return transactions(await apiRequest<unknown>("/customer/wallet-transactions", { token, query: { limit: 20, offset: 1 } }), "transaction_type", WALLET_LABELS);
}

export async function fetchPointTransactions(token: string): Promise<Transaction[]> {
  return transactions(await apiRequest<unknown>("/customer/loyalty-point-transactions", { token, query: { limit: 20, offset: 1, type: "all" } }), "type", {
    order_place: "Earned on an order",
    loyalty_point_to_wallet: "Converted to wallet credit",
    point_to_wallet: "Converted to wallet credit"
  });
}

export async function transferPointsToWallet(token: string, points: number) {
  await apiRequest("/customer/transfer-point-to-wallet", { method: "POST", token, body: { point: points } });
}

export async function subscribeNewsletter(email: string) {
  await apiRequest("/subscribe-newsletter", { method: "POST", body: { email: email.trim() } });
}

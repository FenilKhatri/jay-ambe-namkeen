import type {
  FeedbackKind,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ReturnKind,
  ReturnReason,
  ReturnStatus,
} from './constants/orders';
import type { Permission } from './constants/permissions';
import type {
  HomepageSectionKey,
  NotificationType,
  ReviewStatus,
  SupportCategory,
  SupportPriority,
  SupportStatus,
} from './constants/notifications';
import type { PackUnit } from './schemas/catalog';
import type { DeliveryRules, PricingBreakdown } from './utils/pricing';

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'TOKEN_EXPIRED'
  | 'FORBIDDEN'
  | 'CSRF_INVALID'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA'
  | 'ACCOUNT_SUSPENDED'
  | 'MFA_REQUIRED'
  | 'MFA_SETUP_REQUIRED'
  | 'OUT_OF_STOCK'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    fields?: Record<string, string>;
  };
}

export interface ImageDTO {
  url: string;
  alt: string;
  publicId?: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  kind: 'customer' | 'admin';
  avatarUrl: string | null;
  phone: string | null;
  whatsapp: string | null;
  emailVerified: boolean;
  hasPassword: boolean;
  googleLinked: boolean;
  mfaEnabled: boolean;
  roleName: string | null;
  permissions: Permission[];
}

export type LoginResult =
  | { status: 'ok'; user: SessionUser }
  | { status: 'mfa_required' }
  | { status: 'mfa_setup_required'; otpauthUrl: string; secret: string };

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: ImageDTO | null;
  productCount: number;
  seo: { title?: string; description?: string };
}

export interface VariantDTO {
  id: string;
  sku: string;
  packSize: { value: number; unit: PackUnit };
  packLabel: string;
  price: number;
  salePrice: number | null;
  unitPrice: number;
  inStock: boolean;
  /** Only exposed as a bounded number so customers can't scrape exact inventory. */
  availableQuantity: number;
  lowStock: boolean;
}

export interface ProductCardDTO {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  images: ImageDTO[];
  category: { id: string; name: string; slug: string } | null;
  variants: VariantDTO[];
  ratingAverage: number;
  ratingCount: number;
  inStock: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
}

export interface ProductDetailDTO extends ProductCardDTO {
  description: string;
  ingredients: string[];
  highlights: string[];
  storage: string | null;
  shelfLife: string | null;
  tags: string[];
  seo: { title?: string; description?: string };
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProductFacets {
  packSizes: string[];
  priceRange: { min: number; max: number };
}

export type CartItemIssue = 'unavailable' | 'out_of_stock' | 'insufficient_stock';

export interface CartItemDTO {
  id: string;
  productId: string;
  variantId: string;
  name: string;
  slug: string;
  image: ImageDTO | null;
  sku: string;
  packLabel: string;
  mrp: number;
  unitPrice: number;
  quantity: number;
  availableQuantity: number;
  lineTotal: number;
  issue: CartItemIssue | null;
}

export interface CartDTO {
  items: CartItemDTO[];
  itemCount: number;
  pricing: PricingBreakdown;
  coupon: { code: string; description: string; discount: number } | null;
  couponError: string | null;
  deliveryRules: DeliveryRules;
  canCheckout: boolean;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface AddressDTO {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  whatsapp: string | null;
  line1: string;
  line2: string | null;
  area: string;
  city: string;
  state: string;
  pincode: string;
  landmark: string | null;
  location: GeoPoint | null;
  isDefault: boolean;
  serviceable: boolean;
}

export interface OrderItemDTO {
  id: string;
  productId: string;
  variantId: string;
  name: string;
  slug: string;
  sku: string;
  packLabel: string;
  image: ImageDTO | null;
  mrp: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  reviewed?: boolean;
}

export interface OrderStatusEventDTO {
  from: OrderStatus | null;
  to: OrderStatus;
  remarks: string | null;
  at: string;
  actorName: string | null;
  actorKind: 'customer' | 'admin' | 'system';
}

export interface PaymentDTO {
  status: PaymentStatus;
  preferredMethod: PaymentMethod | null;
  method: PaymentMethod | null;
  amountReceived: number | null;
  reference: string | null;
  confirmedAt: string | null;
  confirmedByName: string | null;
}

export interface OrderSummaryDTO {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  total: number;
  itemCount: number;
  firstItemImage: ImageDTO | null;
  firstItemName: string;
  createdAt: string;
  customer?: { id: string; name: string; phone: string };
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  items: OrderItemDTO[];
  pricing: PricingBreakdown;
  coupon: { code: string; discount: number } | null;
  address: Omit<AddressDTO, 'id' | 'isDefault' | 'serviceable' | 'label'>;
  instructions: string | null;
  payment: PaymentDTO;
  history: OrderStatusEventDTO[];
  cancelReason: string | null;
  createdAt: string;
  deliveredAt: string | null;
  canCancel: boolean;
  returnEligibleUntil: string | null;
  feedback: Partial<Record<FeedbackKind, { rating: number; comment: string | null }>>;
  returns: ReturnRequestDTO[];
  customer?: { id: string; name: string; email: string; phone: string | null };
}

export interface ReturnRequestDTO {
  id: string;
  orderId: string;
  orderNumber: string;
  kind: ReturnKind;
  reason: ReturnReason;
  details: string;
  status: ReturnStatus;
  items: { itemId: string; name: string; packLabel: string; quantity: number }[];
  images: ImageDTO[];
  resolutionNote: string | null;
  createdAt: string;
  customer?: { id: string; name: string };
}

export interface ReviewDTO {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  authorName: string;
  verifiedPurchase: boolean;
  createdAt: string;
  product?: { id: string; name: string; slug: string; image: ImageDTO | null };
  status?: ReviewStatus;
  showOnHomepage?: boolean;
}

export interface ReviewSummaryDTO {
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface NotificationDTO {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  starred: boolean;
  createdAt: string;
}

export interface NotificationCounts {
  total: number;
  unread: number;
  read: number;
  starred: number;
}

export interface CampaignDTO {
  id: string;
  title: string;
  message: string;
  category: string;
  link: string | null;
  audience: 'all' | 'specific' | 'selected';
  targetedCount: number;
  createdCount: number;
  readCount: number;
  unreadCount: number;
  status: 'sending' | 'completed' | 'failed';
  createdByName: string;
  createdAt: string;
}

export interface TicketMessageDTO {
  id: string;
  body: string;
  attachments: ImageDTO[];
  senderKind: 'customer' | 'admin';
  senderName: string;
  createdAt: string;
  readByOther: boolean;
}

export interface TicketDTO {
  id: string;
  ticketNumber: string;
  category: SupportCategory;
  subject: string;
  status: SupportStatus;
  priority: SupportPriority;
  order: { id: string; orderNumber: string } | null;
  product: { id: string; name: string; slug: string } | null;
  unreadCount: number;
  lastMessageAt: string;
  lastMessagePreview: string;
  createdAt: string;
  customer?: { id: string; name: string; email: string };
  assignee?: { id: string; name: string } | null;
}

export interface TicketDetailDTO extends TicketDTO {
  messages: TicketMessageDTO[];
  internalNotes?: { id: string; body: string; authorName: string; createdAt: string }[];
}

export interface BannerDTO {
  id: string;
  eyebrow: string | null;
  headline: string;
  accent: string | null;
  description: string;
  image: ImageDTO;
  mobileImage: ImageDTO | null;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string | null;
  secondaryCtaHref: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface ContentItemDTO {
  title: string;
  description: string;
  icon: string;
}

export interface HomepageSectionConfigDTO {
  key: HomepageSectionKey;
  isVisible: boolean;
  order: number;
  eyebrow: string | null;
  title: string | null;
  accent: string | null;
  subtitle: string | null;
  limit: number;
  productIds: string[];
  reviewIds: string[];
  items: ContentItemDTO[];
  ctaLabel: string | null;
  ctaHref: string | null;
  image: ImageDTO | null;
}

export type HomeSectionDTO =
  | (HomepageSectionConfigDTO & { key: 'categories'; categories: CategoryDTO[] })
  | (HomepageSectionConfigDTO & { key: 'featured'; products: ProductCardDTO[] })
  | (HomepageSectionConfigDTO & { key: 'best_sellers'; products: ProductCardDTO[] })
  | (HomepageSectionConfigDTO & { key: 'all_products'; products: ProductCardDTO[] })
  | (HomepageSectionConfigDTO & { key: 'reviews'; reviews: ReviewDTO[] })
  | (HomepageSectionConfigDTO & { key: 'why_choose_us' })
  | (HomepageSectionConfigDTO & { key: 'how_it_works' })
  | (HomepageSectionConfigDTO & { key: 'cta' });

export interface HomeDTO {
  banners: BannerDTO[];
  sections: HomeSectionDTO[];
}

export interface PublicSettingsDTO {
  store: {
    storeName: string;
    tagline: string;
    description: string;
    logo: ImageDTO | null;
    favicon: ImageDTO | null;
    announcement: string | null;
    seoTitle: string;
    seoDescription: string;
    theme: { accent: string; unreadTone: string; readTone: string };
  };
  contact: {
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
    supportHours: string | null;
    instagram: string | null;
    facebook: string | null;
    youtube: string | null;
    x: string | null;
  };
  delivery: {
    deliveryEnabled: boolean;
    freeDeliveryThreshold: number;
    deliveryCharge: number;
    minimumOrderAmount: number;
    estimatedDeliveryText: string;
    coverageNote: string;
  };
  policy: {
    allowReturns: boolean;
    allowReplacements: boolean;
    returnWindowHours: number;
    requireImagesForDamage: boolean;
    policyNote: string;
  };
  maps: { provider: 'osm' | 'mapbox'; defaultCenter: GeoPoint };
}

export interface DashboardDTO {
  totals: {
    salesPaid: number;
    salesBooked: number;
    orders: number;
    pendingOrders: number;
    deliveredOrders: number;
    pendingPayments: number;
    pendingPaymentAmount: number;
    customers: number;
  };
  revenueSeries: { date: string; booked: number; collected: number; orders: number }[];
  recentOrders: OrderSummaryDTO[];
  recentCustomers: { id: string; name: string; email: string; createdAt: string }[];
  popularProducts: { id: string; name: string; slug: string; image: ImageDTO | null; unitsSold: number; revenue: number }[];
  lowStock: { productId: string; productName: string; sku: string; packLabel: string; stock: number; threshold: number }[];
  recentNotifications: NotificationDTO[];
}

export interface AuditLogDTO {
  id: string;
  actorName: string;
  actorEmail: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  summary: string;
  ip: string | null;
  createdAt: string;
}

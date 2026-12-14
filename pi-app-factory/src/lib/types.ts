export type Network = "testnet" | "mainnet";
export type AIMode = "system" | "byok";
export type ByokProvider = "anthropic" | "openai-compatible" | "gemini";

export interface User {
  id: string;
  piUid: string;
  username: string;
  plan: "free" | "creator" | "pro" | "factory";
  createdAt: string;
  /**
   * Tài khoản này trùng tên Pi với một tài khoản có sẵn nhưng khác Pi UID (UID là định danh riêng theo từng app Pi).
   * Thường là token lấy từ app Pi khác đem sang → không bao giờ được quyền quản trị theo tên.
   */
  aliasOf?: string;
}

export interface AIProviderConfig {
  userId: string;
  mode: AIMode;
  provider?: ByokProvider;
  model?: string;
  baseUrl?: string; // cho openai-compatible (OpenAI, OpenRouter, mô hình tự host…)
  encryptedKey?: string;
  spendLimitCredits?: number;
}

export interface LedgerEntry {
  id: string;
  userId: string;
  delta: number;
  reason: string;
  refType?: string;
  refId?: string;
  piPaymentId?: string;
  txid?: string;
  createdAt: string;
}

export type StepState = "locked" | "todo" | "running" | "waiting_user" | "done" | "failed";

export interface StepRun {
  key: string;
  state: StepState;
  evidence?: Record<string, unknown>;
  error?: string;
  updatedAt: string;
}

export interface IdeaBrief {
  appName: string;
  tagline: string;
  goal: string;
  audience: string;
  features: string[];
  piUsage: string;
  language: string;
  style: string;
  suggestedSkills: string[];
  domainProfile?: {
    keywords: string[];
    industry: string;
    concepts: { name: string; description: string }[];
  };
  policy: { allowed: boolean; reasons: string[]; alternatives?: PolicyAlternative[] };
}

/** Hướng đi thay thế an toàn khi ý tưởng/domain vướng chính sách — người dùng chọn hoặc tự sửa. */
export interface PolicyAlternative {
  title: string;
  direction: string;
  why: string;
}

export interface Blueprint {
  appType: string;
  skills: string[];
  pages: { id: string; title: string; purpose: string }[];
  products?: { id: string; name: string; description: string; pricePi: number }[];
  paymentFlows: string[];
  colors: { primary: string; background: string; text: string };
  /** Ghi chú giao diện của người dùng (phong cách, bố cục, nội dung trang chủ…) cho bước sinh app. */
  styleNotes?: string;
  /** Hệ thiết kế chọn từ kho «Design reference». */
  design?: { styleId: string; home: string; onboarding: string; nav: string; pay: string };
  estimatedCredits: number;
}

export interface ProjectVersion {
  version: number;
  html: string;
  changelog: string;
  createdBy: "ai" | "user";
  createdAt: string;
}

export interface PiRegistration {
  network: Network;
  appName?: string;
  encryptedApiKey?: string;
  validationKey?: string;
  walletAddress?: string; // chỉ địa chỉ công khai, KHÔNG BAO GIỜ lưu passphrase
  sandbox?: boolean;
  registeredAt?: string;
}

export interface Deployment {
  network: Network;
  hostSlug: string;
  version: number;
  deployedAt: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  slug: string;
  idea: string;
  domainPi?: string;
  language: string;
  /** Định hướng nội dung người dùng chọn/viết để tránh vi phạm chính sách. */
  direction?: string;
  /** Mẫu app (thư viện theo ngành) người dùng chọn khi tạo. */
  templateId?: string;
  /** Tính năng dựng sẵn (Feature Kit) người dùng chọn — xem lib/features.ts */
  features?: string[];
  /** AI đang sửa app theo chat (chạy nền). */
  chatBusy?: boolean;
  brief?: IdeaBrief;
  blueprint?: Blueprint;
  versions: ProjectVersion[];
  currentVersion: number;
  steps: StepRun[];
  registrations: Partial<Record<Network, PiRegistration>>;
  deployments: Partial<Record<Network, Deployment>>;
  integrations?: ProjectIntegrations;
  /** Hồ sơ niêm yết (listing / hackathon): tên & mô tả tiếng Anh, logo, ảnh xem trước, kịch bản demo. */
  listing?: ProjectListing;
  /** Hồ sơ dự thi Pi Next. */
  hackathon?: ProjectHackathon;
  /** App có sẵn nhập từ GitHub (chạy trên hosting riêng, backend thanh toán riêng). */
  external?: ExternalSource;
  checklist: Record<string, boolean>;
  chat: { role: "user" | "assistant"; text: string; at: string }[];
  batchId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppPayment {
  id: string; // = Pi paymentId
  projectId?: string; // undefined = thanh toán nạp credit của Studio
  userId?: string;
  network: Network;
  amount: number;
  memo: string;
  status: "created" | "approved" | "completed" | "cancelled" | "failed";
  txid?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface BatchJob {
  id: string;
  userId: string;
  items: { line: string; projectId?: string; status: "queued" | "running" | "done" | "failed"; error?: string }[];
  status: "queued" | "running" | "done";
  createdAt: string;
}

export interface AIUsageLog {
  id: string;
  userId: string;
  projectId?: string;
  stage: string;
  provider: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  costCredits: number;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target?: string;
  payload?: unknown;
  createdAt: string;
}

/** Định tuyến AI cho một bước (do quản trị chọn). Giá USD / 1 triệu token để tính credit. */
export interface AIRoute {
  provider: "anthropic" | "openai" | "gemini";
  model: string;
  priceIn: number;
  priceOut: number;
}

export interface PluginEvent {
  plugin: string;
  action: string;
  ok: boolean;
  detail?: string;
  projectId?: string;
  at: string;
}

export interface ProjectListing {
  nameEn?: string;
  taglineEn?: string;
  descShortEn?: string;
  descLongEn?: string;
  category?: string;
  keywords?: string[];
  logoSvg?: string;
  previews?: string[]; // data URL JPEG/PNG, tối đa 5
  demoScript?: string;
  demoVideoDone?: boolean;
  updatedAt?: string;
}

/** Kết quả xuất bản ra dịch vụ ngoài của một dự án. */
export interface ProjectIntegrations {
  github?: {
    url: string;
    repo: string;
    version: number;
    commit: string;
    at: string;
    /** Nhánh đồng bộ (mặc định main). */
    branch?: string;
    /** git blob sha của src/index.html ở lần đồng bộ gần nhất. */
    sourceSha?: string;
    /** Tự đẩy mỗi phiên bản mới (mặc định bật). */
    autoPush?: boolean;
    /** Đã tạo webhook GitHub → Factory để tự kéo về. */
    hook?: boolean;
    /** Mô tả xung đột nếu cả hai bên cùng thay đổi. */
    conflict?: string;
    lastPullAt?: string;
  };
  vercel?: { url: string; deploymentId: string; version: number; at: string };
  netlify?: { url: string; siteId: string; deploymentId: string; version: number; at: string };
  cloudflare?: { hosts: string[]; at: string };
}

export interface DB {
  pluginSettings?: { aiRoutes?: Record<string, AIRoute>; log?: PluginEvent[] };
  users: User[];
  aiConfigs: AIProviderConfig[];
  ledger: LedgerEntry[];
  projects: Project[];
  payments: AppPayment[];
  batches: BatchJob[];
  aiUsage: AIUsageLog[];
  audit: AuditLog[];
}

export interface HackathonMember { name: string; piUsername?: string; role?: string; registered?: boolean }
export interface ProjectHackathon {
  teamName?: string;
  members?: HackathonMember[];
  pinetUrl?: string;
  pinetDone?: boolean;
  videoUrl?: string;
  submitted?: boolean;
  notes?: string;
  updatedAt?: string;
}

export interface ExternalSource {
  repo: string;
  branch: string;
  framework: string;
  score: number;
  auditAt: string;
  appUrl?: string;
}

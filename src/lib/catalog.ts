import type { Lang, PayoutMethod } from "@/lib/types";

export type Brand = "apple" | "xbox" | "steam" | "playstation" | "nintendo" | "google" | "amazon" | "netflix" | "truemoney" | "dana" | "momo" | "neutral";

export type Product = {
  id: string;
  categoryId: string;
  brand: Exclude<Brand, "neutral">;
  image: string;
  mark: string;
  zh: string;
  en: string;
  blurbZh: string;
  blurbEn: string;
  faces: number[];
  sold: number;
  hot: boolean;
};

export type Category = {
  id: string;
  zh: string;
  en: string;
};

export const categories: Category[] = [{ id: "gift", zh: "礼品卡", en: "Gift cards" }];

export const products: Product[] = [
  {
    id: "apple",
    categoryId: "gift",
    brand: "apple",
    image: "/brands/apple.svg",
    mark: "Apple",
    zh: "Apple 礼品卡",
    en: "Apple Gift Card",
    blurbZh: "用于 App Store、Apple Music 等 Apple 服务。",
    blurbEn: "For the App Store, Apple Music, and other Apple services.",
    faces: [25, 50, 100, 200],
    sold: 18420,
    hot: true,
  },
  {
    id: "xbox",
    categoryId: "gift",
    brand: "xbox",
    image: "/brands/xbox.svg",
    mark: "Xbox",
    zh: "Xbox 礼品卡",
    en: "Xbox Gift Card",
    blurbZh: "用于 Xbox 商店与 Xbox 游戏。",
    blurbEn: "For the Xbox store and Xbox games.",
    faces: [15, 25, 50, 100],
    sold: 12110,
    hot: true,
  },
  {
    id: "steam",
    categoryId: "gift",
    brand: "steam",
    image: "/brands/steam.svg",
    mark: "Steam",
    zh: "Steam 钱包卡",
    en: "Steam Wallet Card",
    blurbZh: "用于 Steam 钱包与 Steam 游戏。",
    blurbEn: "For Steam Wallet and Steam games.",
    faces: [20, 50, 100],
    sold: 15660,
    hot: true,
  },
  {
    id: "playstation",
    categoryId: "gift",
    brand: "playstation",
    image: "/brands/playstation.svg",
    mark: "PlayStation",
    zh: "PlayStation 礼品卡",
    en: "PlayStation Gift Card",
    blurbZh: "用于 PlayStation Store。",
    blurbEn: "For PlayStation Store.",
    faces: [25, 50, 100],
    sold: 9804,
    hot: true,
  },
  {
    id: "nintendo",
    categoryId: "gift",
    brand: "nintendo",
    image: "/brands/nintendo.svg",
    mark: "Nintendo",
    zh: "Nintendo eShop 卡",
    en: "Nintendo eShop Card",
    blurbZh: "用于 Nintendo eShop。",
    blurbEn: "For the Nintendo eShop.",
    faces: [20, 35, 50],
    sold: 6420,
    hot: false,
  },
  {
    id: "google",
    categoryId: "gift",
    brand: "google",
    image: "/brands/googleplay.svg",
    mark: "Google Play",
    zh: "Google Play 礼品卡",
    en: "Google Play Gift Card",
    blurbZh: "用于 Google Play 商店。",
    blurbEn: "For the Google Play store.",
    faces: [10, 25, 50, 100],
    sold: 11002,
    hot: false,
  },,
  {
    id: "amazon",
    categoryId: "gift",
    brand: "amazon",
    image: "https://cdn.simpleicons.org/amazon/FF9900",
    mark: "Amazon",
    zh: "Amazon 礼品卡",
    en: "Amazon Gift Card",
    blurbZh: "用于 Amazon 指定地区的商品购买。",
    blurbEn: "For eligible purchases in the selected Amazon region.",
    faces: [10, 25, 50, 100],
    sold: 0,
    hot: false,
  },
  {
    id: "netflix",
    categoryId: "gift",
    brand: "netflix",
    image: "https://cdn.simpleicons.org/netflix/E50914",
    mark: "Netflix",
    zh: "Netflix 礼品卡",
    en: "Netflix Gift Card",
    blurbZh: "用于符合条件地区的 Netflix 会员服务。",
    blurbEn: "For Netflix memberships in eligible regions.",
    faces: [15, 30, 60],
    sold: 0,
    hot: false,
  },
  {
    id: "truemoney",
    categoryId: "gift",
    brand: "truemoney",
    image: "https://cdn.simpleicons.org/truemoney/FF6E00",
    mark: "TrueMoney",
    zh: "TrueMoney 钱包充值卡",
    en: "TrueMoney Wallet Top-up",
    blurbZh: "泰国本地钱包充值，面值与可用性以商品配置为准。",
    blurbEn: "Thailand wallet top-up; denominations and availability follow catalog settings.",
    faces: [100, 300, 500],
    sold: 0,
    hot: false,
  },
  {
    id: "dana",
    categoryId: "gift",
    brand: "dana",
    image: "https://cdn.simpleicons.org/dana/118EEA",
    mark: "DANA",
    zh: "DANA 钱包充值卡",
    en: "DANA Wallet Top-up",
    blurbZh: "印度尼西亚本地钱包充值，面值与可用性以商品配置为准。",
    blurbEn: "Indonesia wallet top-up; denominations and availability follow catalog settings.",
    faces: [50000, 100000],
    sold: 0,
    hot: false,
  },
  {
    id: "momo",
    categoryId: "gift",
    brand: "momo",
    image: "https://cdn.simpleicons.org/momo/AF2070",
    mark: "MoMo",
    zh: "MoMo 钱包充值卡",
    en: "MoMo Wallet Top-up",
    blurbZh: "越南本地钱包充值，面值与可用性以商品配置为准。",
    blurbEn: "Vietnam wallet top-up; denominations and availability follow catalog settings.",
    faces: [100000, 200000],
    sold: 0,
    hot: false,
  }
];

export function productName(p: Product, lang: Lang) {
  return lang === "zh" ? p.zh : p.en;
}

export function productBlurb(p: Product, lang: Lang) {
  return lang === "zh" ? p.blurbZh : p.blurbEn;
}

export function findProduct(id: string | undefined) {
  return products.find((p) => p.id === id);
}

const likeBase: Record<string, number> = {
  apple: 4860,
  google: 4120,
  steam: 3570,
  xbox: 2140,
  playstation: 1680,
  nintendo: 920,
};

export function shownLikes(productId: string, clicks = 0) {
  return (likeBase[productId] ?? 0) + clicks;
}

export type Banner = {
  id: string;
  image: string;
  zh: string;
  en: string;
  to: "/shop" | "/activity" | "/product/$id";
  productId?: string;
};

export const banners: Banner[] = [
  { id: "b1", image: "/splash/cards-a.png", zh: "Apple 礼品卡", en: "Apple Gift Card", to: "/shop" },
  { id: "b2", image: "/splash/cards-b.png", zh: "Xbox 礼品卡", en: "Xbox Gift Card", to: "/product/$id", productId: "xbox" },
  { id: "b3", image: "/splash/cards-a.png", zh: "Steam 钱包卡", en: "Steam Wallet", to: "/product/$id", productId: "steam" },
  { id: "b4", image: "/splash/cards-b.png", zh: "新用户礼遇", en: "New member offer", to: "/activity" },
];

export const payoutMethods: { id: PayoutMethod; zh: string; en: string; group: "fiat" | "chain" }[] = [
  { id: "bank", zh: "当地国家银行卡", en: "Local bank card", group: "fiat" },
  { id: "wallet", zh: "当地国家网上支付钱包", en: "Local e-wallet", group: "fiat" },
  { id: "trc20", zh: "TRC 20", en: "TRC 20", group: "chain" },
  { id: "bep20", zh: "BEP20", en: "BEP20", group: "chain" },
  { id: "eth", zh: "ETH", en: "ETH", group: "chain" },
  { id: "sol", zh: "Solana", en: "Solana", group: "chain" },
];

export function methodLabel(id: PayoutMethod, lang: Lang) {
  const row = payoutMethods.find((m) => m.id === id);
  if (!row) return id;
  return lang === "zh" ? row.zh : row.en;
}

export const DEMO_EMAIL = "demo@lanli.study";
export const DEMO_PHONE = "+12025550148";
export const DEMO_USER = "LL100086";
export const DEMO_PASS = "STUDY086";

export const payoutSamples = {
  holder: "Alex Chen",
  cardNo: "6222021234567890",
  bank: "Demo Bank",
  account: "lanli.study",
  trc20: "T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb",
  evm: "0x1111111111111111111111111111111111111111",
  sol: "11111111111111111111111111111111",
};

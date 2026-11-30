import { products } from "@/lib/catalog";

const maxFace = Math.max(...products.flatMap((product) => product.faces));

export const remote = {
  memberLevels: [
    { id: "1", zh: "普通会员", en: "Member", commissionRate: 0 },
    { id: "2", zh: "高级会员", en: "Plus", commissionRate: 0.01 },
  ],
  defaultLevelId: "1",
  commissionRate: 0,
  withdrawFeeRate: 0.02,
  rechargeFeeRate: 0,
  rakeRate: 0,
  rechargeAmounts: [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000],
  withdrawAmounts: [10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter((amount) => amount <= maxFace),
  rechargeMin: 0.5,
  rechargeMax: 2000,
  withdrawMin: 10,
  withdrawMax: maxFace,
  cardPrice: 1,
  gameRoundLimit: 0,
  maxGameQty: 20,
  winChance: 0.5,
  redeemCodes: [{ code: "WELCOME", amount: 88 }],
  popup: {
    id: "",
    enabled: false,
    zh: "",
    en: "",
  },
};

export const notices = [
  {
    id: "scope",
    time: "2026-11-12T02:00:00Z",
    zh: "购买说明",
    en: "How orders work",
    bodyZh: "选择面额和数量后下单。礼品卡会进入你的资产，可兑换为余额或继续使用。",
    bodyEn: "Choose a value and quantity, then place the order. The card is added to your assets and can be converted to balance.",
  },
  {
    id: "codes",
    time: "2026-11-10T08:30:00Z",
    zh: "兑换码",
    en: "Redeem codes",
    bodyZh: "在活动页输入兑换码。成功后金额计入平台余额。每个码只能使用一次。",
    bodyEn: "Enter a code on the activity page. A successful code is added to your balance once.",
  },
  {
    id: "payout",
    time: "2026-11-08T11:00:00Z",
    zh: "提款信息",
    en: "Payout details",
    bodyZh: "绑定银行卡、本地钱包或数字货币地址后，才能发起提款。请确认账户信息无误。",
    bodyEn: "Bind a bank card, local wallet, or crypto address before you withdraw. Check the account details carefully.",
  },
];

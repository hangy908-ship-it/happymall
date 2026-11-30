export type Lang = "zh" | "en";

export type ChainMethod = "trc20" | "bep20" | "eth" | "sol";
export type PayoutMethod = "bank" | "wallet" | ChainMethod;

export type Payout =
  | { method: "bank"; holder: string; cardNo: string; bank: string }
  | { method: "wallet"; account: string }
  | { method: ChainMethod; address: string };

export type GiftStack = {
  productId: string;
  face: number;
  qty: number;
};

export type DemoUser = {
  id: string;
  regId: string;
  username: string;
  password: string;
  email: string;
  phone: string;
  bound: boolean;
  payout: Payout | null;
  giftBalance: number;
  giftCards: GiftStack[];
  usedCodes: string[];
  levelId: string;
  registerIp: string;
  rounds: number;
  entryProductId?: string;
  paidAmount?: number;
  minRecharge?: number;
};

export type Issued = {
  username: string;
  password: string;
  email: string;
};

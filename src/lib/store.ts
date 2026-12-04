import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { products } from "@/lib/catalog";
import { phoneDigits } from "@/lib/format";
import { remote } from "@/lib/remote";
import { type TickerRow } from "@/lib/ticker";
import type { DemoUser, GiftStack, Issued, Lang, Payout } from "@/lib/types";

type PersistSlice = {
  lang: Lang;
  forceNet: boolean;
  users: DemoUser[];
  sessionId: string | null;
  guestMode: boolean;
  issued: Issued | null;
  recordedTokens: string[];
  boundKeys: string[];
  wins: TickerRow[];
  likes: Record<string, number>;
};

type Store = PersistSlice & {
  ready: boolean;
  setReady: (ready: boolean) => void;
  setLang: (lang: Lang) => void;
  toggleForceNet: () => void;
  register: (email: string, phone: string, password: string) =>
    | { ok: true; user: DemoUser }
    | { ok: false; reason: "email" | "phone" };
  login: (username: string, password: string) => { ok: true } | { ok: false };
  enterGuestMode: () => void;
  syncAuthenticatedUser: (profile: { id: string; username: string; email: string; phone: string; bound: boolean }) => void;
  bind: (payout: Payout) => { ok: true } | { ok: false; reason: "used" };
  logout: () => void;
  resetDemo: () => void;
  dismissIssued: () => void;
  releaseNetSim: () => void;
  redeemCode: (code: string) =>
    | { ok: true; amount: number; balance: number }
    | { ok: false; reason: "used" | "fail" };
  recordOrder: (token: string, productId: string, face: number, qty: number, outcome?: { win: boolean; multiplier: number }) =>
    | { ok: true; win: boolean }
    | { ok: false; reason: "limit" | "done" | "fail" };
  convertToBalance: (picks: GiftStack[]) => { ok: true; amount: number } | { ok: false };
  redeemCard: (productId: string, face: number) => { ok: true; balance: number } | { ok: false };
  applyWithdraw: (amount: number) => void;
  applyRecharge: (paid: number, credit: number) => void;
  setGiftBalance: (balance: number) => void;
  notePurchase: (productId: string) => void;
  likeProduct: (productId: string) => void;
  enterBoard: (mode: "guest" | "bind" | "mall") => void;
};

function payoutKey(payout: Payout) {
  if (payout.method === "bank") return `card:${payout.cardNo.replace(/\D/g, "")}`;
  if (payout.method === "wallet") return `acct:${payout.account.trim().toLowerCase()}`;
  const raw = payout.address.trim();
  const value = /^0x/i.test(raw) ? raw.toLowerCase() : raw;
  return `addr:${value}`;
}

const fresh = (): PersistSlice => ({
  lang: "en",
  forceNet: false,
  users: [],
  sessionId: null,
  guestMode: false,
  issued: null,
  recordedTokens: [],
  boundKeys: [],
  wins: [],
  likes: {},
});

function nextRegId(users: { regId?: string }[]) {
  const start = 100001;
  const step = 3;
  const taken = new Set(users.map((user) => user.regId));
  let next = start;
  while (taken.has(String(next))) next += step;
  return String(next);
}

function patchUser(users: DemoUser[], id: string, recipe: (user: DemoUser) => DemoUser) {
  return users.map((user) => (user.id === id ? recipe(user) : user));
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...fresh(),
      ready: false,
      setReady: (ready) => set({ ready }),
      setLang: (lang) => set({ lang }),
      toggleForceNet: () => set({ forceNet: !get().forceNet }),
      register: (email, phone, password) => {
        const users = get().users;
        const mail = email.trim().toLowerCase();
        const digits = phoneDigits(phone);
        if (users.some((user) => user.email.toLowerCase() === mail || user.username.toLowerCase() === mail)) {
          return { ok: false, reason: "email" };
        }
        if (users.some((user) => phoneDigits(user.phone) === digits)) {
          return { ok: false, reason: "phone" };
        }
        const regId = nextRegId(users);
        const user: DemoUser = {
          id: `u_${Date.now()}`,
          regId,
          username: mail,
          password,
          email: mail,
          phone: phone.replace(/[\s-]/g, ""),
          bound: false,
          payout: null,
          giftBalance: 0,
          giftCards: [],
          usedCodes: [],
          levelId: remote.defaultLevelId,
          registerIp: "",
          rounds: 0,
        };
        set({
          users: [...users, user],
          sessionId: user.id,
          issued: { username: mail, password, email: mail },
        });
        return { ok: true, user };
      },
      syncAuthenticatedUser: (profile) => {
        const currentUsers = get().users;
        const existing = currentUsers.find(
          (user) => user.id === profile.id || user.email.toLowerCase() === profile.email.toLowerCase(),
        );
        const user: DemoUser = {
          id: profile.id,
          regId: existing?.regId ?? nextRegId(currentUsers),
          username: profile.username || profile.email.split("@")[0] || "Member",
          password: "",
          email: profile.email,
          phone: profile.phone,
          bound: profile.bound,
          payout: null,
          giftBalance: existing?.giftBalance ?? 0,
          giftCards: existing?.giftCards ?? [],
          usedCodes: existing?.usedCodes ?? [],
          levelId: existing?.levelId ?? remote.defaultLevelId,
          registerIp: existing?.registerIp ?? "",
          rounds: existing?.rounds ?? 0,
          entryProductId: existing?.entryProductId,
          paidAmount: existing?.paidAmount,
          minRecharge: existing?.minRecharge,
        };
        const users = currentUsers.filter(
          (item) => item.id !== profile.id && item.email.toLowerCase() !== profile.email.toLowerCase(),
        );
        set({ users: [...users, user], sessionId: profile.id, guestMode: false });
      },
      login: (username, password) => {
        const user = get().users.find(
          (item) => item.username.toLowerCase() === username.trim().toLowerCase() && item.password === password,
        );
        if (!user) return { ok: false };
        set({ sessionId: user.id });
        return { ok: true };
      },
      bind: (payout) => {
        const id = get().sessionId;
        const users = get().users;
        const current = users.find((user) => user.id === id);
        if (!id || !current) return { ok: false, reason: "used" };
        const key = payoutKey(payout);
        const own = current.payout ? payoutKey(current.payout) : null;
        const used = new Set(get().boundKeys ?? []);
        if (used.has(key) && key !== own) return { ok: false, reason: "used" };
        set({
          users: patchUser(users, id, (user) => ({ ...user, bound: true, payout })),
          boundKeys: used.has(key) ? [...used] : [...used, key],
        });
        return { ok: true };
      },
      enterGuestMode: () => set({ sessionId: null, issued: null, guestMode: true }),
      logout: () => set({ sessionId: null, guestMode: false }),
      resetDemo: () => set({ ...fresh(), ready: true }),
      dismissIssued: () => set({ issued: null }),
      releaseNetSim: () => set({ forceNet: false }),
      redeemCode: (code) => {
        const id = get().sessionId;
        const user = get().users.find((item) => item.id === id);
        if (!user) return { ok: false, reason: "fail" };
        const normalized = code.trim().toUpperCase();
        if (user.usedCodes.includes(normalized)) {
          return { ok: false, reason: "used" };
        }
        const offer = remote.redeemCodes.find((item) => item.code === normalized);
        if (!offer) return { ok: false, reason: "fail" };
        const amount = offer.amount;
        const balance = user.giftBalance + amount;
        set({
          users: patchUser(get().users, user.id, (item) => ({
            ...item,
            giftBalance: balance,
            usedCodes: [...item.usedCodes, normalized],
          })),
        });
        return { ok: true, amount, balance };
      },
      recordOrder: (token, productId, _face, qty, outcome) => {
        const { sessionId, recordedTokens, users } = get();
        if (!sessionId || qty < 1) return { ok: false, reason: "fail" };
        if (recordedTokens.includes(token)) return { ok: false, reason: "done" };
        const current = users.find((user) => user.id === sessionId);
        if (!current) return { ok: false, reason: "fail" };
        if (remote.maxGameQty > 0 && qty > remote.maxGameQty) return { ok: false, reason: "fail" };
        if (remote.gameRoundLimit > 0 && current.rounds >= remote.gameRoundLimit) return { ok: false, reason: "limit" };
        const win = outcome ? outcome.win : Math.random() < remote.winChance;
        const multiplier = win ? (outcome?.multiplier ?? 1) : 0;
        set({
          recordedTokens: [...recordedTokens, token].slice(-40),
          users: patchUser(users, sessionId, (user) => {
            if (!win) return { ...user, rounds: user.rounds + 1 };
            const credit = Math.round(remote.cardPrice * qty * multiplier * 100) / 100;
            return {
              ...user,
              giftBalance: Math.round((user.giftBalance + credit) * 100) / 100,
              rounds: user.rounds + 1,
              entryProductId: user.entryProductId || productId,
            };
          }),
        });
        return { ok: true, win };
      },
      convertToBalance: (picks) => {
        const id = get().sessionId;
        const user = get().users.find((item) => item.id === id);
        if (!user) return { ok: false };
        let amount = 0;
        const next = user.giftCards.map((card) => ({ ...card }));
        for (const pick of picks) {
          if (pick.qty < 1) continue;
          const row = next.find((card) => card.productId === pick.productId && card.face === pick.face);
          if (!row || row.qty < pick.qty) return { ok: false };
          row.qty -= pick.qty;
          amount += pick.face * pick.qty;
        }
        if (amount <= 0) return { ok: false };
        set({
          users: patchUser(get().users, user.id, (item) => ({
            ...item,
            giftBalance: item.giftBalance + amount,
            giftCards: next.filter((card) => card.qty > 0),
          })),
        });
        return { ok: true, amount };
      },
      redeemCard: (productId, face) => {
        const id = get().sessionId;
        const user = get().users.find((item) => item.id === id);
        const product = products.find((item) => item.id === productId);
        if (!id || !user || !product || !product.faces.includes(face)) return { ok: false };
        if (user.giftBalance < face) return { ok: false };
        const cards = user.giftCards.slice();
        const index = cards.findIndex((card) => card.productId === productId && card.face === face);
        if (index >= 0) {
          const row = cards[index];
          if (row) cards[index] = { ...row, qty: row.qty + 1 };
        } else cards.push({ productId, face, qty: 1 });
        const paid = user.minRecharge ?? user.paidAmount;
        const prize =
          paid !== undefined && paid > 0 && !(paid > face)
            ? { id: `r_${Date.now()}`, regId: user.regId, productId, paid, won: face }
            : null;
        const balance = Math.round((user.giftBalance - face) * 100) / 100;
        set({
          wins: prize ? [prize, ...get().wins].slice(0, 12) : get().wins,
          users: patchUser(get().users, id, (item) => ({ ...item, giftBalance: balance, giftCards: cards })),
        });
        return { ok: true, balance };
      },
      applyWithdraw: (amount) => {
        const id = get().sessionId;
        const user = get().users.find((item) => item.id === id);
        if (!id || !user) return;
        set({
          users: patchUser(get().users, id, (item) => ({
            ...item,
            giftBalance: Math.max(0, Math.round((item.giftBalance - amount) * 100) / 100),
          })),
        });
      },
      applyRecharge: (paid, credit) => {
        const id = get().sessionId;
        if (!id) return;
        set({
          users: patchUser(get().users, id, (user) => ({
            ...user,
            minRecharge: user.minRecharge === undefined ? paid : Math.min(user.minRecharge, paid),
            paidAmount: user.paidAmount && user.paidAmount > 0 ? user.paidAmount : paid,
            giftBalance: Math.round((user.giftBalance + credit) * 100) / 100,
          })),
        });
      },
      setGiftBalance: (balance) => {
        const id = get().sessionId;
        if (!id) return;
        set({
          users: patchUser(get().users, id, (user) => ({
            ...user,
            giftBalance: Math.round(balance * 100) / 100,
          })),
        });
      },
      notePurchase: (productId) => {
        const id = get().sessionId;
        if (!id) return;
        set({
          users: patchUser(get().users, id, (item) => ({ ...item, entryProductId: productId })),
        });
      },
      likeProduct: (productId) => {
        const likes = get().likes ?? {};
        set({ likes: { ...likes, [productId]: (likes[productId] ?? 0) + 1 } });
      },
      enterBoard: (mode) => {
        if (mode === "guest") {
          set({ sessionId: null, issued: null });
          return;
        }
        if (mode === "mall") {
          set({ sessionId: "seed", issued: null });
          return;
        }
        const id = "board-bind";
        const users = get().users.some((user) => user.id === id)
          ? get().users
          : [
              ...get().users,
              {
                id,
                regId: nextRegId(get().users),
                username: "LL100099",
                password: "BOARD099",
                email: "bind@lanli.shop",
                phone: "+12025550199",
                bound: false,
                payout: null,
                giftBalance: 0,
                giftCards: [],
                usedCodes: [],
                levelId: remote.defaultLevelId,
                registerIp: "",
                rounds: 0,
              },
            ];
        set({ users, sessionId: id, issued: null });
      },
    }),
    {
      name: "lanli-global",
      storage: createJSONStorage(() =>
        typeof window === "undefined"
          ? { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }
          : localStorage,
      ),
      skipHydration: true,
      version: 6,
      migrate: (persisted) => {
        const state = persisted as { users?: DemoUser[]; boundKeys?: string[]; guestMode?: boolean };
        if (!state.users) return persisted as PersistSlice;
        state.guestMode = state.guestMode ?? false;
        state.users = state.users.map((user, index) => ({
          ...user,
          regId: /^\d+$/.test(user.regId ?? "") ? user.regId : String(100000 + index),
          levelId: user.levelId || remote.defaultLevelId,
          registerIp: user.registerIp ?? "",
          rounds: user.rounds ?? 0,
        }));
        const keys = new Set(state.boundKeys ?? []);
        for (const user of state.users) {
          if (user.payout) keys.add(payoutKey(user.payout));
        }
        state.boundKeys = [...keys];
        const next = state as PersistSlice;
        next.wins = next.wins ?? [];
        next.likes = next.likes ?? {};
        return next;
      },
      partialize: (state) => ({
        lang: state.lang,
        forceNet: state.forceNet,
        users: state.users,
        sessionId: state.sessionId,
        guestMode: state.guestMode,
        issued: state.issued,
        recordedTokens: state.recordedTokens,
        boundKeys: state.boundKeys,
        wins: state.wins,
        likes: state.likes,
      }),
    },
  ),
);

export function useSession() {
  return useStore((state) => state.users.find((user) => user.id === state.sessionId) ?? null);
}

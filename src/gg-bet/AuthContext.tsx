import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
import { useStore } from "@/lib/store";

type User = { balance: number };

type AuthContextData = {
  userInformation: User;
  setUserInformation: Dispatch<SetStateAction<User>>;
};

const AuthContext = createContext<AuthContextData>({
  userInformation: { balance: 0 },
  setUserInformation: () => undefined,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const balance = useStore((state) => state.users.find((user) => user.id === state.sessionId)?.giftBalance ?? 0);
  const setUserInformation: Dispatch<SetStateAction<User>> = (action) => {
    const current = useStore.getState().users.find((user) => user.id === useStore.getState().sessionId)?.giftBalance ?? 0;
    const next = typeof action === "function" ? action({ balance: current }) : action;
    useStore.getState().setGiftBalance(next.balance);
  };
  return <AuthContext.Provider value={{ userInformation: { balance }, setUserInformation }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";

export interface Me {
  user: { id: string; username: string; plan: string; piUid?: string; aliasOf?: string } | null;
  isAdmin?: boolean;
  settings: {
    appName: string;
    allowDevLogin: boolean;
    creditsPerPi: number;
    sandbox: boolean;
    network?: "testnet" | "mainnet";
    topupEnabled: boolean;
    systemModel: string;
    systemAIEnabled: boolean;
    oauth: { clientId: string; hosts: string[] } | null;
  };
  balance?: number;
  ledger?: { id: string; delta: number; reason: string; createdAt: string }[];
  ai?: { mode: "system" | "byok"; provider?: string; model?: string; baseUrl?: string; hasKey: boolean };
}

export function useMe() {
  const [me, setMe] = useState<Me | null>(null);
  const reload = useCallback(() => api<Me>("/api/me").then(setMe).catch(() => undefined), []);
  useEffect(() => {
    reload();
    const h = () => reload();
    window.addEventListener("paf:me", h);
    return () => window.removeEventListener("paf:me", h);
  }, [reload]);
  return { me, reload };
}

export const refreshMe = () => window.dispatchEvent(new Event("paf:me"));

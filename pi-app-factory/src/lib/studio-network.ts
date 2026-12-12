// Mạng Pi của CHÍNH Pi App Factory theo tên miền truy cập.
// Một container phục vụ song song: Testnet (vd studio.topfine.io) và Mainnet (vd topfine.io).
// Mỗi mạng là một app riêng trên Developer Portal → API key và validation key riêng.
//   PI_MAINNET_HOSTS="topfine.io,www.topfine.io"
//   PI_API_KEY (Testnet) · PI_API_KEY_MAINNET
//   PI_VALIDATION_KEY (Testnet) · PI_VALIDATION_KEY_MAINNET
// Chưa đặt PI_MAINNET_HOSTS → hành vi cũ: mọi host theo PI_NETWORK (mặc định testnet).
import { headers } from "next/headers";
import type { Network } from "./types";

const env = (k: string) => (process.env[k] || "").trim();
const hostsOf = (k: string) => env(k).toLowerCase().split(",").map((h) => h.trim()).filter(Boolean);

export async function requestHost() {
  const h = await headers();
  return (h.get("x-forwarded-host") || h.get("host") || "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
}

export function networkForHost(host: string): Network {
  if (hostsOf("PI_MAINNET_HOSTS").includes(host)) return "mainnet";
  if (hostsOf("PI_TESTNET_HOSTS").includes(host)) return "testnet";
  return env("PI_NETWORK") === "mainnet" ? "mainnet" : "testnet";
}

export function studioKeys(network: Network) {
  const legacyMain = env("PI_NETWORK") === "mainnet";
  if (network === "mainnet")
    return {
      apiKey: env("PI_API_KEY_MAINNET") || (legacyMain ? env("PI_API_KEY") : ""),
      validationKey: env("PI_VALIDATION_KEY_MAINNET") || (legacyMain ? env("PI_VALIDATION_KEY") : ""),
      sandbox: false,
    };
  return {
    apiKey: env("PI_API_KEY_TESTNET") || (legacyMain ? "" : env("PI_API_KEY")),
    validationKey: env("PI_VALIDATION_KEY_TESTNET") || (legacyMain ? "" : env("PI_VALIDATION_KEY")),
    sandbox: process.env.NEXT_PUBLIC_PI_SANDBOX === "true",
  };
}

export async function studioNetwork() {
  const host = await requestHost();
  const network = networkForHost(host);
  return { host, network, ...studioKeys(network) };
}

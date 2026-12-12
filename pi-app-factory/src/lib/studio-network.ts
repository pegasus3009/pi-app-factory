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

// Giá trị CÔNG KHAI của app TopFine Mainnet trên Developer Portal (không phải bí mật — Pi đọc công khai qua /validation-key.txt).
// Biến môi trường cùng tên luôn được ưu tiên.
const PUBLIC_DEFAULTS: Record<string, string> = {
  // App TopFine Testnet (studio.topfine.io) — trước đây nằm ở public/validation-key.txt
  PI_VALIDATION_KEY_TESTNET:
    "5d7b773ce693e835e37f8c25373a4c6412ab5569fd133c0adcd53e697187810c96e77c31f667964fd67e1dbb7923a245f61c93dc638915d531080e41020d22a4",
  // topfinestudio4827.pinet.com = subdomain PiNet của app TopFine Mainnet (Portal → PiNet Settings)
  PI_MAINNET_HOSTS: "topfine.io,www.topfine.io,topfinestudio4827.pinet.com",
  PI_VALIDATION_KEY_MAINNET:
    "f9801fdb9e3c6c8317c7f2cdd2ae35713bc4ccfe81bd0629065a623cf6c9f74d4d8833ac1bf0fa8854ac6dae4010f6f905447e09f30981b62ac8ead3a653a252",
};
const envOr = (k: string) => env(k) || PUBLIC_DEFAULTS[k] || "";
const hostsOf = (k: string) => envOr(k).toLowerCase().split(",").map((h) => h.trim()).filter(Boolean);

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
      validationKey: env("PI_VALIDATION_KEY_MAINNET") || (legacyMain ? env("PI_VALIDATION_KEY") : "") || PUBLIC_DEFAULTS.PI_VALIDATION_KEY_MAINNET,
      sandbox: false,
    };
  return {
    apiKey: env("PI_API_KEY_TESTNET") || (legacyMain ? "" : env("PI_API_KEY")),
    validationKey: env("PI_VALIDATION_KEY_TESTNET") || (legacyMain ? "" : env("PI_VALIDATION_KEY")) || PUBLIC_DEFAULTS.PI_VALIDATION_KEY_TESTNET,
    sandbox: process.env.NEXT_PUBLIC_PI_SANDBOX === "true",
  };
}

export async function studioNetwork() {
  const host = await requestHost();
  const network = networkForHost(host);
  return { host, network, ...studioKeys(network) };
}

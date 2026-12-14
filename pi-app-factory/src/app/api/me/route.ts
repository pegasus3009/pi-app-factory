import { handle, currentUser, isAdmin } from "@/lib/session";
import { balance, history } from "@/lib/credits";
import { getAIConfig } from "@/lib/ai/providers";
import { config } from "@/lib/config";
import { studioNetwork } from "@/lib/studio-network";
import { creditRate } from "@/lib/payments";

export const GET = handle(async () => {
  const user = await currentUser();
  const net = await studioNetwork();
  const settings = {
    appName: config.appName,
    allowDevLogin: config.allowDevLogin,
    creditsPerPi: creditRate(net.network),
    sandbox: net.sandbox,
    network: net.network,
    topupEnabled: Boolean(net.apiKey),
    systemModel: config.systemModel,
    systemAIEnabled: Boolean(process.env.ANTHROPIC_API_KEY),
    oauth: config.piOAuthClientId ? { clientId: config.piOAuthClientId, hosts: config.piOAuthHosts } : null,
  };
  if (!user) return { user: null, settings };
  const ai = await getAIConfig(user.id);
  return {
    user,
    isAdmin: isAdmin(user),
    settings,
    balance: await balance(user.id),
    ledger: await history(user.id),
    ai: { mode: ai.mode, provider: ai.provider, model: ai.model, baseUrl: ai.baseUrl, hasKey: Boolean(ai.encryptedKey) },
  };
});

import VisualGuide from "@/components/VisualGuide";
import { GUIDES } from "@/lib/visual-guides";

export const metadata = { title: "Hướng dẫn bằng hình / Visual guides" };

export default function GuidesPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold">📖 Hướng dẫn bằng hình / Visual guides</h1>
        <p className="text-sm text-violet-900/70">
          Những việc chỉ bạn tự làm được (Factory không làm thay): đăng nhập Console, đăng ký app, tạo ví Testnet, KYC, claim domain .pi.
          Không bao giờ chia sẻ passphrase ví với ai.
        </p>
      </div>
      {GUIDES.map((g) => <VisualGuide key={g.id} g={g} />)}
    </main>
  );
}

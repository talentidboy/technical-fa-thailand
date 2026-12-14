import { requirePlayer, playerQrSvg } from "@/lib/talent-id/data";
import { fullName } from "@/lib/talent-id/constants";
import { PlayerChrome } from "@/components/talent-id/PlayerChrome";

export const metadata = { title: "Player Portal — Talent ID", robots: { index: false } };

// หน้าของนักกีฬา (ต้องล็อกอินบัญชีนักกีฬา) — โครงเดียวกับฝั่งเจ้าหน้าที่ แต่เมนูเป็น PLAYER PORTAL
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, player } = await requirePlayer();
  const qr = player ? await playerQrSvg(player.qrToken) : null;
  return (
    <PlayerChrome name={player ? fullName(player) : user.email} code={player?.code ?? null} gender={player?.gender ?? null} qr={qr}>
      {children}
    </PlayerChrome>
  );
}

import { getProvider } from "@/lib/providers";
import { redactSecretsFromText } from "@/lib/security";

export async function GET() {
  try {
    const muse = await getProvider().health();
    const accounts =
      "accounts" in muse && typeof (muse as { accounts?: unknown }).accounts === "number"
        ? (muse as { accounts: number }).accounts
        : 0;
    return Response.json(
      { ok: muse.status === "ready", muse: { status: muse.status, accounts } },
      {
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  } catch (err) {
    return Response.json(
      {
        ok: false,
        error: redactSecretsFromText(err instanceof Error ? err.message : String(err)),
      },
      {
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  }
}

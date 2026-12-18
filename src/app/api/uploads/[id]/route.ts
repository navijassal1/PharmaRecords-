import { NextRequest, NextResponse } from "next/server";
import { handleError } from "@/lib/api";
import { requireTenantContext, notFound } from "@/lib/tenant";
import { findStoreRecord } from "@/lib/records";
import { cloudinaryProvider } from "@/lib/cloudinary/provider";

// GET /api/uploads/[recordId] — record-level authorized bill image delivery.
// The id is the customer record id; tenant + ownership are verified first,
// then a short-lived signed Cloudinary URL is fetched server-side and proxied.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const t = await requireTenantContext();
    const { id } = await params;
    const r = await findStoreRecord(id, t.storeId);
    if (!r) notFound();
    if (t.role === "chemist" && r.createdBy !== t.ctx.user.id) notFound();

    const deliveryUrl = await cloudinaryProvider.getAuthorizedDelivery(
      t.storeId,
      r.billCloudinaryId,
    );
    const upstream = await fetch(deliveryUrl);
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "Image unavailable" }, { status: 502 });
    }
    const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return handleError(e);
  }
}

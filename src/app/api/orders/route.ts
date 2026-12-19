import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

const errors: Record<string, [number, string]> = {
  INVALID_CART: [400, "Check the items and quantities in your cart."],
  ITEM_UNAVAILABLE: [409, "An item is unavailable in this quantity. Review your cart and try again."],
  COUPON_UNAVAILABLE: [409, "This coupon is no longer valid for your order. Remove or reapply it and try again."],
  TOTAL_CHANGED: [409, "Your cart price or discount changed. Review the updated total before placing your order."],
  ORDER_RETRY_MISMATCH: [409, "These checkout details changed. Review your cart and try again."],
};

const field = (v: unknown, max: number) =>
  typeof v === "string" && v.trim().length <= max ? v.trim() : "";
const amount = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e9 ? Math.round(v * 100) / 100 : null;

export async function POST(request: NextRequest) {
  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid checkout details." }, { status: 400 });
  }
  const customer = field(body?.customerName, 120);
  const phone = field(body?.phone, 24);
  const address = field(body?.address, 800);
  const notes = field(body?.notes, 500);
  const coupon = field(body?.couponCode, 64);
  const token = field(body?.checkoutId, 36);
  const subtotal = amount(body?.subtotal);
  const discount = amount(body?.discount ?? 0);
  const items = body?.items;
  if (!customer || !/^\+?[\d ()-]+$/.test(phone) || !/^(?:91)?\d{10}$/.test(phone.replace(/\D/g, "")) ||
    !address || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(token) ||
    subtotal === null || discount === null || discount > subtotal ||
    !Array.isArray(items) || items.length < 1 || items.length > 50 ||
    items.some(item => !field(item?.productId, 150) ||
      (item?.variantId != null && !field(item.variantId, 150)) ||
      !Number.isInteger(item?.quantity) || item.quantity < 1 || item.quantity > 99)) {
    return NextResponse.json({ error: "Check the contact details and items in your cart." }, { status: 400 });
  }

  try {
    const { data, error } = await createAdminClient().rpc("place_store_order", {
      p_id: `ORD-${token.replace(/-/g, "").toUpperCase()}`,
      p_name: customer, p_phone: phone, p_address: address,
      p_items: items.map(item => ({
        productId: item.productId.trim(), variantId: item.variantId?.trim() ?? null, quantity: item.quantity,
      })),
      p_coupon: coupon.toUpperCase() || null, p_notes: notes || null,
      p_expected_subtotal: subtotal, p_expected_discount: discount,
    }).single();
    if (error || !data) {
      const known = error?.message ? errors[error.message] : undefined;
      if (known) return NextResponse.json({ error: known[1], reason: error!.message }, { status: known[0] });
      return NextResponse.json({ error: "We couldn't confirm your order. Try again without changing your cart." }, { status: 503 });
    }
    const saved = data as { id: string; subtotal: number; discount: number | null; total: number; receipt_token: string };
    if (!saved.receipt_token) throw new Error("Missing order receipt token");
    const response = NextResponse.json({
      id: saved.id, subtotal: Number(saved.subtotal), discount: saved.discount === null ? null : Number(saved.discount), total: Number(saved.total),
    }, { status: 201 });
    response.cookies.set("kargopick-receipt", saved.receipt_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: `/order-confirmation/${saved.id}`,
      maxAge: 60 * 60 * 24,
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    return NextResponse.json({ error: "We couldn't confirm your order. Try again without changing your cart." }, { status: 503 });
  }
}

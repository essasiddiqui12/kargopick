import { createAdminClient } from "@/lib/supabase/server";
import { rowToOrder } from "@/lib/supabase/mappers";
import { Order, OrderStatus } from "@/types";

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length > 10) return digits.slice(-10);
  return digits;
}

export async function getOrders(): Promise<Order[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => rowToOrder(row));
}

export async function getOrderById(id: string): Promise<Order | undefined> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? rowToOrder(data) : undefined;
}

export async function getOrderForConfirmation(id: string, token: string): Promise<Order | undefined> {
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(token)) return undefined;
  const { data, error } = await createAdminClient()
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("receipt_token", token)
    .maybeSingle();
  if (error) return undefined;
  return data ? rowToOrder(data) : undefined;
}

export async function trackOrder(
  orderId: string,
  phone: string
): Promise<Order | null> {
  const order = await getOrderById(orderId.trim().toUpperCase());
  if (!order) return null;
  if (normalizePhone(order.phone) !== normalizePhone(phone)) return null;
  return order;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<Order | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? rowToOrder(data) : null;
}

export async function deleteOrder(id: string): Promise<boolean> {
  const supabase = createAdminClient();
  const { error, count } = await supabase
    .from("orders")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}

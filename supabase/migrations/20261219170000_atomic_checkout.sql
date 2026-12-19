alter table public.orders add column if not exists receipt_token uuid not null default gen_random_uuid();

-- Keep stock, coupon consumption and the order write in a single transaction.
-- Only the trusted Next.js server may call this function.
create or replace function public.place_store_order(
  p_id text, p_name text, p_phone text, p_address text,
  p_items jsonb, p_coupon text, p_notes text,
  p_expected_subtotal numeric, p_expected_discount numeric
)
returns public.orders
language plpgsql
security invoker
set search_path = ''
as $$
declare
  line record;
  product public.products%rowtype;
  variant public.product_variants%rowtype;
  coupon public.coupons%rowtype;
  receipt public.orders%rowtype;
  result_items jsonb := '[]'::jsonb;
  item_price numeric;
  subtotal numeric := 0;
  discount numeric := 0;
begin
  if coalesce(jsonb_typeof(p_items), '') <> 'array' then raise exception using message = 'INVALID_CART'; end if;
  if jsonb_array_length(p_items) not between 1 and 50 or
    exists (select 1 from jsonb_to_recordset(p_items) as i("productId" text, "variantId" text, quantity int)
      where coalesce(length(i."productId"), 0) not between 1 and 150
      or (i."variantId" is not null and length(i."variantId") not between 1 and 150)
      or coalesce(i.quantity, 0) not between 1 and 99) then
    raise exception using message = 'INVALID_CART';
  end if;

  -- A retry of the same checkout can never reserve the same order twice.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_id, 0));
  select * into receipt from public.orders where id = p_id;
  if found then
    if receipt.customer_name <> p_name or receipt.phone <> p_phone or receipt.address <> p_address then
      raise exception using message = 'ORDER_RETRY_MISMATCH';
    end if;
    return receipt;
  end if;

  -- Consistent lock ordering prevents checkout-to-checkout deadlocks.
  for line in
    select i."productId" as product_id, i."variantId" as variant_id, sum(i.quantity) as quantity
    from jsonb_to_recordset(p_items) as i("productId" text, "variantId" text, quantity int)
    group by i."productId", i."variantId" order by i."productId", i."variantId"
  loop
    if line.quantity not between 1 and 99 then raise exception using message = 'INVALID_CART'; end if;
    select * into product from public.products where id = line.product_id for update;
    if not found then raise exception using message = 'ITEM_UNAVAILABLE'; end if;
    if line.variant_id is not null then
      select * into variant from public.product_variants
        where id = line.variant_id and product_id = product.id and is_active for update;
      if not found or variant.stock < line.quantity then raise exception using message = 'ITEM_UNAVAILABLE'; end if;
      item_price := variant.price;
      update public.product_variants set stock = stock - line.quantity where id = variant.id;
    else
      if not product.in_stock or product.stock < line.quantity or
        exists (select 1 from public.product_variants where product_id = product.id and is_active) then
        raise exception using message = 'ITEM_UNAVAILABLE';
      end if;
      item_price := product.price;
      update public.products set stock = stock - line.quantity, in_stock = stock > line.quantity where id = product.id;
    end if;
    if item_price < 0 then raise exception using message = 'ITEM_UNAVAILABLE'; end if;
    subtotal := subtotal + item_price * line.quantity;
    result_items := result_items || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'productId', product.id, 'name', product.name, 'price', item_price, 'quantity', line.quantity,
      'variantId', line.variant_id,
      'variantName', case when line.variant_id is not null then variant.name end,
      'sku', case when line.variant_id is not null then variant.sku end
    )));
  end loop;

  if p_coupon is not null then
    select * into coupon from public.coupons where upper(code) = p_coupon for update;
    if not found or not coupon.active or coalesce(coupon.expires_at < now(), false)
      or coalesce(coupon.used_count >= coupon.max_uses, false) or subtotal < coalesce(coupon.min_order, 0) then
      raise exception using message = 'COUPON_UNAVAILABLE';
    end if;
    discount := least(subtotal, case when coupon.type = 'percentage' then round(subtotal * coupon.value / 100) else coupon.value end);
    if discount <= 0 then raise exception using message = 'COUPON_UNAVAILABLE'; end if;
  end if;

  if p_expected_subtotal is distinct from subtotal or p_expected_discount is distinct from discount then
    raise exception using message = 'TOTAL_CHANGED';
  end if;
  if p_coupon is not null then
    update public.coupons set used_count = used_count + 1 where id = coupon.id;
  end if;
  insert into public.orders (id, customer_name, phone, address, items, subtotal, discount, coupon_code, total, notes)
    values (p_id, p_name, p_phone, p_address, result_items, subtotal, nullif(discount, 0), p_coupon, subtotal - discount, p_notes)
    returning * into receipt;
  return receipt;
end;
$$;
revoke execute on function public.place_store_order(text,text,text,text,jsonb,text,text,numeric,numeric) from public, anon, authenticated;
grant execute on function public.place_store_order(text,text,text,text,jsonb,text,text,numeric,numeric) to service_role;

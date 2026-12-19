// Run against a disposable PostgreSQL runtime only:
// npm install --prefix /tmp/kargo-checkout-test @electric-sql/pglite
// CHECKOUT_PGLITE=/tmp/kargo-checkout-test/node_modules/@electric-sql/pglite/dist/index.js node tests/atomic-checkout.mjs
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const modulePath = process.env.CHECKOUT_PGLITE || "@electric-sql/pglite";
const { PGlite } = await import(modulePath);
const db = new PGlite();
await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
  CREATE FUNCTION public.update_updated_at_column() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
`);
for (const name of ["20260711143000_initial_schema.sql", "20260716220000_product_variants.sql", "20261219170000_atomic_checkout.sql"]) {
  await db.exec(await readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8"));
}
await db.exec(`
  INSERT INTO public.products (id,name,description,price,category,image,stock)
  VALUES ('plain','Fixture: Plain','Test only',100,'protein','/',7), ('options','Fixture: Options','Test only',150,'protein','/',4);
  INSERT INTO public.product_variants (id,product_id,name,price,stock)
  VALUES ('one','options','Fixture: Option',200,3);
  INSERT INTO public.coupons (id,code,type,value,max_uses) VALUES ('c','TEST','percentage',10,1);
`);
const invoke = (id, items, subtotal, discount = 0, coupon = null) => db.query(
  "select * from public.place_store_order($1,$2,$3,$4,$5::jsonb,$6,NULL,$7,$8)",
  [id,"Fixture Customer","0000000000","Fixture only",JSON.stringify(items),coupon,subtotal,discount],
);
const state = async () => (await db.query(
  "select (select stock from public.products where id='plain') as stock, (select stock from public.product_variants where id='one') as variant_stock, (select used_count from public.coupons where id='c') as uses, (select count(*)::int from public.orders) as orders"
)).rows[0];
const expectedStart = {stock:7,variant_stock:3,uses:0,orders:0};
const lines = [{ productId:"plain", quantity:2, price:1 },{ productId:"options", variantId:"one", quantity:1 }];
await assert.rejects(invoke("tampered",lines,400,300,"TEST"), /TOTAL_CHANGED/);
await assert.rejects(invoke("mismatch",[{productId:"plain",variantId:"one",quantity:1}],200), /ITEM_UNAVAILABLE/);
await assert.rejects(invoke("bypass",[{productId:"options",quantity:1}],150), /ITEM_UNAVAILABLE/);
await assert.rejects(invoke("duplicate",[{productId:"plain",quantity:4},{productId:"plain",quantity:4}],800), /ITEM_UNAVAILABLE/);
assert.deepEqual(await state(),expectedStart);
await db.exec("alter table public.orders add constraint test_force_error check (id <> 'bad-write')");
await assert.rejects(invoke("bad-write",lines,400,40,"TEST"), /test_force_error/);
assert.deepEqual(await state(),expectedStart);
const receipt=(await invoke("safe-order",lines,400,40,"TEST")).rows[0];
assert.equal(receipt.status,"pending");
assert.match(receipt.receipt_token,/^[a-f0-9-]{36}$/);
const verifyReceipt = token => db.query("select status from public.orders where id = 'safe-order' and receipt_token = $1", [token]);
assert.equal((await verifyReceipt("00000000-0000-0000-0000-000000000000")).rows.length, 0);
assert.equal((await verifyReceipt(receipt.receipt_token)).rows[0].status, "pending");
assert.equal(Number(receipt.total),360);
assert.equal(receipt.items.find(i=>i.productId==="plain").price,100);
assert.deepEqual(await state(),{stock:5,variant_stock:2,uses:1,orders:1});
assert.equal((await invoke("safe-order",lines,400,40,"TEST")).rows[0].id,"safe-order");
await assert.rejects(invoke("used-coupon",lines,400,40,"TEST"), /COUPON_UNAVAILABLE/);
assert.deepEqual(await state(),{stock:5,variant_stock:2,uses:1,orders:1});
await db.exec("update public.orders set status='confirmed' where id='safe-order'");
assert.equal((await db.query("select status from public.orders where id='safe-order' and phone='0000000000'")).rows[0].status,"confirmed");
const grants=(await db.query(`
select has_function_privilege('anon','public.place_store_order(text,text,text,text,jsonb,text,text,numeric,numeric)','execute') as anon,
  has_function_privilege('authenticated','public.place_store_order(text,text,text,text,jsonb,text,text,numeric,numeric)','execute') as authenticated,
  has_function_privilege('service_role','public.place_store_order(text,text,text,text,jsonb,text,text,numeric,numeric)','execute') as server
`)).rows[0];
assert.deepEqual(grants,{anon:false,authenticated:false,server:true});
await db.close();
console.log("PostgreSQL checkout fixture: price integrity, variants, rollback, stock, coupon, retry, tracking state and function grants passed.");

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SITE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_WHATSAPP_NUMBER",
];
let errors = 0;
for (const key of required) {
  const value = process.env[key];
  const ok = Boolean(value?.trim()) && !/[\r\n]|\\[rn]/.test(value);
  console.log(`${key}: ${ok ? "configured" : "missing or malformed"}`);
  if (!ok) errors++;
}
const admin = process.env.KARGOPICK_ADMIN_PASSWORD;
if (!admin) console.log("Admin access: disabled until a new secret is configured");
else if (admin.length < 24 || /[\r\n]/.test(admin)) {
  console.log("Admin access: secret does not meet requirements");
  errors++;
} else console.log("Admin access: secret configured");
process.exitCode = errors > 0 ? 1 : 0;

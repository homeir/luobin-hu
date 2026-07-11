const zoneName = "luobin.hu";
const target = "luobin-hu.pages.dev";
const token = process.env.CLOUDFLARE_API_TOKEN;

if (!token) {
  console.error("Missing CLOUDFLARE_API_TOKEN.");
  console.error("Create a Cloudflare API token with Zone:Read and DNS:Edit for luobin.hu, then run:");
  console.error("CLOUDFLARE_API_TOKEN=your_token npm run cf:dns");
  process.exit(1);
}

if (token === "你的_token" || /[^\x20-\x7e]/.test(token)) {
  console.error("CLOUDFLARE_API_TOKEN must be the real Cloudflare API token, not the placeholder text.");
  console.error("Use the token copied from Cloudflare, for example:");
  console.error("CLOUDFLARE_API_TOKEN='paste_real_token_here' npm run cf:dns");
  process.exit(1);
}

async function cloudflare(path, init = {}) {
  const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  const data = await response.json();
  if (!data.success) {
    const message = data.errors?.map((error) => `${error.code}: ${error.message}`).join("; ");
    throw new Error(message || `Cloudflare API failed with HTTP ${response.status}`);
  }
  return data.result;
}

const zones = await cloudflare(`/zones?name=${encodeURIComponent(zoneName)}`);
const zone = zones[0];
if (!zone) {
  throw new Error(`Cloudflare zone not found: ${zoneName}`);
}

const records = await cloudflare(`/zones/${zone.id}/dns_records?name=${encodeURIComponent(zoneName)}`);
const conflicting = records.filter((record) => ["A", "AAAA", "CNAME"].includes(record.type));

for (const record of conflicting) {
  await cloudflare(`/zones/${zone.id}/dns_records/${record.id}`, { method: "DELETE" });
  console.log(`Deleted ${record.type} ${record.name} -> ${record.content}`);
}

const created = await cloudflare(`/zones/${zone.id}/dns_records`, {
  method: "POST",
  body: JSON.stringify({
    type: "CNAME",
    name: zoneName,
    content: target,
    proxied: true,
    ttl: 1,
    comment: "Managed by luobin.hu deployment script",
  }),
});

console.log(`Created CNAME ${created.name} -> ${created.content}`);
console.log("Cloudflare Pages custom domain may take a few minutes to become active.");

import { readFile } from "node:fs/promises";

const accountId = "0e35c4b70fec717c78a1ae6cfb9f2969";
const projectName = "luobin-hu";
const configPath = ".wrangler-home/Library/Preferences/.wrangler/config/default.toml";

const config = await readFile(configPath, "utf8");
const token = config.match(/oauth_token = "([^"]+)"/)?.[1];

if (!token) {
  throw new Error("No Wrangler OAuth token found. Run npm run cf:login first.");
}

const response = await fetch(
  `https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${projectName}/domains`,
  {
    headers: { Authorization: `Bearer ${token}` },
  },
);
const data = await response.json();

if (!data.success) {
  console.error(JSON.stringify(data.errors, null, 2));
  process.exit(1);
}

for (const domain of data.result) {
  const verification = domain.verification_data?.status ?? "unknown";
  console.log(`${domain.name}: ${domain.status} (${verification})`);
}

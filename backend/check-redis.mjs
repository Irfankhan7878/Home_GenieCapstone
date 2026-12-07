/**
 * check-redis.mjs
 * Run: node check-redis.mjs
 * Verifies what is stored in Upstash Redis right now.
 */

import fs from 'fs';
import path from 'path';

// Read credentials from .dev.vars
const devVarsPath = path.join(process.cwd(), '.dev.vars');
const devVars = fs.readFileSync(devVarsPath, 'utf8');

function getVar(name) {
  const match = devVars.match(new RegExp(`${name}="([^"]+)"`));
  return match ? match[1] : null;
}

const UPSTASH_URL = getVar('UPSTASH_REDIS_REST_URL');
const UPSTASH_TOKEN = getVar('UPSTASH_REDIS_REST_TOKEN');

if (!UPSTASH_URL || UPSTASH_URL.includes('YOUR_DB_NAME')) {
  console.error('\n❌ No Upstash credentials found in .dev.vars');
  console.log('👉 Add your UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to backend/.dev.vars first.\n');
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${UPSTASH_TOKEN}`,
  'Content-Type': 'application/json',
};

async function redisCmd(...args) {
  const res = await fetch(`${UPSTASH_URL}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(args),
  });
  const json = await res.json();
  return json.result;
}

async function main() {
  console.log('\n🔴 Upstash Redis Inspector');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`📡 Connecting to: ${UPSTASH_URL}\n`);

  // 1. Ping
  const ping = await redisCmd('PING');
  console.log(`✅ PING → ${ping}`);

  // 2. Get all keys
  const keys = await redisCmd('KEYS', '*');
  
  if (!keys || keys.length === 0) {
    console.log('\n📭 Redis is empty — no keys stored yet.');
    console.log('💡 Tip: Make some API calls first (browse companies, search services, etc.) then run this script again.\n');
    return;
  }

  console.log(`\n📦 ${keys.length} key(s) found in Redis:\n`);

  // 3. Show each key + TTL + size preview
  for (const key of keys) {
    const ttl = await redisCmd('TTL', key);
    const type = await redisCmd('TYPE', key);
    
    let preview = '—';
    if (type === 'string') {
      const val = await redisCmd('GET', key);
      if (val && typeof val === 'string') {
        preview = val.length > 120 ? val.slice(0, 120) + '...' : val;
      } else if (val) {
        const str = JSON.stringify(val);
        preview = str.length > 120 ? str.slice(0, 120) + '...' : str;
      }
    }

    const ttlStr = ttl === -1 ? '∞ no expiry' : ttl === -2 ? '❌ expired' : `${ttl}s remaining`;
    
    console.log(`  🔑 Key:     ${key}`);
    console.log(`     Type:    ${type}`);
    console.log(`     TTL:     ${ttlStr}`);
    console.log(`     Preview: ${preview}`);
    console.log('');
  }

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`✅ Total: ${keys.length} cached entries in Upstash Redis`);
  console.log('📊 View full data at: https://console.upstash.com → Data Browser\n');
}

main().catch(err => {
  console.error('\n❌ Failed to connect to Upstash Redis:', err.message);
  console.log('Check your UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in .dev.vars\n');
  process.exit(1);
});

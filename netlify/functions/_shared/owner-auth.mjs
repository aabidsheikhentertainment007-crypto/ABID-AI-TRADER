import { createHmac, timingSafeEqual, scryptSync } from "node:crypto";

const COOKIE = "abid_owner_session";
const SESSION_SECONDS = 8 * 60 * 60;

function json(statusCode, body, extraHeaders = {}) {
  return { statusCode, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extraHeaders }, body: JSON.stringify(body) };
}
function cookieValue(event, name) {
  const raw = event.headers?.cookie || event.headers?.Cookie || "";
  for (const part of raw.split(";")) {
    const index = part.indexOf("=");
    if (index > -1 && part.slice(0, index).trim() === name) {
      try { return decodeURIComponent(part.slice(index + 1).trim()); } catch { return ""; }
    }
  }
  return "";
}
function sign(value, secret) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}
export function createOwnerSessionToken(email, secret, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ sub: email.toLowerCase(), exp: Math.floor(now / 1000) + SESSION_SECONDS })).toString("base64url");
  return payload + "." + sign(payload, secret);
}
export function isOwnerSessionValid(event, now = Date.now()) {
  const secret = process.env.OWNER_SESSION_SECRET;
  if (!secret || secret.length < 32) return false;
  const token = cookieValue(event, COOKIE);
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return false;
  const expected = sign(payload, secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof data.sub === "string" && data.sub === String(process.env.OWNER_EMAIL || "").toLowerCase()
      && Number.isFinite(data.exp) && data.exp > Math.floor(now / 1000);
  } catch { return false; }
}
export function requireOwner(event) {
  return isOwnerSessionValid(event) ? null : json(401, { error: "Owner login required." });
}
export async function handler(event) {
  const method = event.httpMethod || "GET";
  const action = event.queryStringParameters?.action || "status";
  const secureCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
  if (action === "status" && method === "GET") {
    return isOwnerSessionValid(event) ? json(200, { authenticated: true }) : json(401, { authenticated: false });
  }
  if (action === "logout" && method === "POST") {
    return json(200, { authenticated: false }, { "Set-Cookie": secureCookie });
  }
  if (action !== "login" || method !== "POST") return json(405, { error: "Method not allowed." }, { Allow: "GET, POST" });
  const email = String(process.env.OWNER_EMAIL || "").trim().toLowerCase();
  const stored = String(process.env.OWNER_PASSWORD_HASH || "");
  const sessionSecret = process.env.OWNER_SESSION_SECRET || "";
  if (!email || !stored.includes(":") || sessionSecret.length < 32) {
    return json(503, { error: "Owner authentication is not configured. Set OWNER_EMAIL, OWNER_PASSWORD_HASH and OWNER_SESSION_SECRET in Netlify." });
  }
  let input;
  try { input = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Invalid request." }); }
  const submittedEmail = String(input.email || "").trim().toLowerCase();
  const password = String(input.password || "");
  if (!submittedEmail || !password || password.length > 256) return json(400, { error: "Enter your owner email and password." });
  const [salt, expectedHex] = stored.split(":");
  if (!/^[a-f0-9]{32,128}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(expectedHex)) {
    return json(503, { error: "OWNER_PASSWORD_HASH format is invalid. Follow the setup instructions." });
  }
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  const emailMatches = submittedEmail === email;
  const passwordMatches = actual.length === expected.length && timingSafeEqual(actual, expected);
  if (!emailMatches || !passwordMatches) return json(401, { error: "Incorrect owner email or password." });
  const token = createOwnerSessionToken(email, sessionSecret);
  const cookie = `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`;
  return json(200, { authenticated: true }, { "Set-Cookie": cookie });
}

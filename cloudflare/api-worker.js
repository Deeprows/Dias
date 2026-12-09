/**
 * Dias Marketplace API — Cloudflare Workers + D1 + R2 + Email Service.
 * Firebase is used only to establish Google identity; all Dias accounts and
 * sessions are issued and stored here.
 */
const SESSION_DAYS = 30;
const PASSWORD_ITERATIONS = 210000;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_PRIVATE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const PRIVATE_TYPES = { ...IMAGE_TYPES, "application/pdf": "pdf" };

const nowIso = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
});
const fail = (message, status = 400) => json({ error: message }, status);
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
const decodeB64url = (value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), c => c.charCodeAt(0));
const sha256 = async (value) => b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
const randomToken = (size = 32) => b64url(crypto.getRandomValues(new Uint8Array(size)));
const cleanEmail = (value) => String(value || "").trim().toLowerCase();
const safeEqual = (a, b) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};
const parseJson = async (request) => {
  try { return await request.json(); } catch { throw new Error("Please provide valid JSON."); }
};
const publicUser = (row) => ({
  id: row.id, uid: row.id, email: row.email, emailVerified: !!row.email_verified,
  displayName: row.display_name, phone: row.phone, photoURL: row.photo_url,
  countryCode: row.country_code, city: row.city, bio: row.bio,
  profession: row.profession, role: row.role,
  sellerVerificationStatus: row.seller_verification_status,
  profileCompleted: !!row.profile_completed, createdAt: row.created_at,
});
const cookie = (token, maxAge = SESSION_DAYS * 86400) =>
  `dias_session=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${maxAge}`;
const clearCookie = () => "dias_session=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0";

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
  const headers = { "Vary": "Origin", "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Dias-Client", "Access-Control-Max-Age": "86400" };
  headers["Access-Control-Expose-Headers"] = "x-dias-session";
  if (origin && allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Credentials"] = "true";
  }
  return headers;
}
function response(request, env, data, status = 200, headers = {}) {
  return json(data, status, { ...corsHeaders(request, env), ...headers });
}
function attachCors(res, request, env) {
  const headers = new Headers(res.headers);
  for (const [key, value] of Object.entries(corsHeaders(request, env))) headers.set(key, value);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
function isAllowedOrigin(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin) return true; // native app / server-to-server
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
  return allowed.includes(origin);
}
function cookieValue(request, name) {
  const raw = request.headers.get("Cookie") || "";
  const item = raw.split(";").map(x => x.trim()).find(x => x.startsWith(name + "="));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : "";
}
async function derivePassword(password, salt, iterations = PASSWORD_ITERATIONS) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: decodeB64url(salt), iterations, hash: "SHA-256" }, key, 256);
  return b64url(bits);
}
async function passwordRecord(password) {
  const salt = randomToken(16);
  return { salt, iterations: PASSWORD_ITERATIONS, hash: await derivePassword(password, salt) };
}
async function sendMail(env, to, subject, text, html) {
  if (!env.EMAIL || !env.MAIL_FROM) throw new Error("Cloudflare Email Service is not configured. Add the EMAIL binding and MAIL_FROM address.");
  await env.EMAIL.send({ from: env.MAIL_FROM, to, subject, text, html });
}
async function issueAuthToken(env, userId, purpose, ttlHours) {
  const raw = randomToken(32);
  await env.DB.prepare("INSERT INTO auth_tokens (id,user_id,token_hash,purpose,expires_at) VALUES (?,?,?,?,?)")
    .bind(uuid(), userId, await sha256(raw), purpose, new Date(Date.now() + ttlHours * 3600000).toISOString()).run();
  return raw;
}
async function createSession(request, env, userId) {
  const raw = randomToken(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await env.DB.prepare("INSERT INTO sessions (id,user_id,token_hash,user_agent,expires_at) VALUES (?,?,?,?,?)")
    .bind(uuid(), userId, await sha256(raw), request.headers.get("User-Agent") || "", expires).run();
  const headers = {};
  if (request.headers.get("X-Dias-Client") === "native") headers["x-dias-session"] = raw;
  else headers["Set-Cookie"] = cookie(raw);
  return headers;
}
async function currentUser(request, env) {
  const bearer = (request.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
  const token = bearer || cookieValue(request, "dias_session");
  if (!token) return null;
  const row = await env.DB.prepare(
    "SELECT u.*,s.id AS session_id FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.disabled_at IS NULL LIMIT 1"
  ).bind(await sha256(token), nowIso()).first();
  if (!row) return null;
  await env.DB.prepare("UPDATE sessions SET last_seen_at=? WHERE id=?").bind(nowIso(), row.session_id).run();
  return row;
}
async function requireUser(request, env) {
  const user = await currentUser(request, env);
  if (!user) return { error: fail("Please sign in to continue.", 401) };
  return { user };
}
async function requireAdmin(request, env) {
  const auth = await requireUser(request, env);
  if (auth.error) return auth;
  if (auth.user.role !== "admin") return { error: fail("Administrator access required.", 403) };
  return auth;
}
function sniff(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return "image/webp";
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return "application/pdf";
  return null;
}
async function verifyFirebaseGoogleToken(idToken, projectId) {
  const parts = String(idToken || "").split(".");
  if (parts.length !== 3) throw new Error("Invalid Google sign-in credential.");
  const header = JSON.parse(new TextDecoder().decode(decodeB64url(parts[0])));
  const claims = JSON.parse(new TextDecoder().decode(decodeB64url(parts[1])));
  if (header.alg !== "RS256" || !header.kid) throw new Error("Unsupported Google sign-in credential.");
  const issuer = `https://securetoken.google.com/${projectId}`;
  if (claims.iss !== issuer || claims.aud !== projectId || !claims.sub || claims.sub.length > 128) throw new Error("Google sign-in could not be verified.");
  if (!claims.exp || claims.exp <= Math.floor(Date.now() / 1000) || !claims.iat || claims.iat > Math.floor(Date.now() / 1000) + 60) throw new Error("Google sign-in credential has expired.");
  if (claims.email_verified !== true || !claims.email) throw new Error("Please use a verified Google account.");
  if (claims.firebase?.sign_in_provider !== "google.com") throw new Error("Only Google sign-in is accepted by this identity endpoint.");
  const jwks = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com", { cf: { cacheTtl: 3600 } }).then(r => {
    if (!r.ok) throw new Error("Unable to verify Google sign-in right now.");
    return r.json();
  });
  const jwk = jwks.keys?.find(k => k.kid === header.kid);
  if (!jwk) throw new Error("Google sign-in key is no longer valid. Please try again.");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const signed = new TextEncoder().encode(parts[0] + "." + parts[1]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decodeB64url(parts[2]), signed);
  if (!valid) throw new Error("Google sign-in could not be verified.");
  return claims;
}
async function audit(env, actorId, action, entityType, entityId, details = {}) {
  await env.DB.prepare("INSERT INTO audit_logs (id,actor_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,?,?,?)")
    .bind(uuid(), actorId || null, action, entityType, entityId, JSON.stringify(details)).run();
}

async function createNotification(env, userId, type, title, body, data = {}) {
  await env.DB.prepare("INSERT INTO notifications (id,user_id,type,title,body,data_json) VALUES (?,?,?,?,?,?)")
    .bind(uuid(),userId,type,title,body,JSON.stringify(data)).run();
}

async function allowAuthAttempt(request, env, scope, identity, maxAttempts, windowMs, blockMs = windowMs) {
  const ip=request.headers.get("CF-Connecting-IP")||"unknown";
  const key=await sha256(`${scope}:${ip}:${identity||""}`);
  const now=Date.now(), stamp=new Date(now).toISOString();
  const row=await env.DB.prepare("SELECT * FROM auth_rate_limits WHERE key=?").bind(key).first();
  if(row?.blocked_until && row.blocked_until>stamp)return false;
  if(!row || now-Date.parse(row.window_started_at)>windowMs){
    await env.DB.prepare("INSERT INTO auth_rate_limits (key,attempts,window_started_at,blocked_until) VALUES (?,1,?,NULL) ON CONFLICT(key) DO UPDATE SET attempts=1,window_started_at=excluded.window_started_at,blocked_until=NULL")
      .bind(key,stamp).run();
    return true;
  }
  if(Number(row.attempts)>=maxAttempts){
    const blocked=new Date(now+blockMs).toISOString();
    await env.DB.prepare("UPDATE auth_rate_limits SET blocked_until=? WHERE key=?").bind(blocked,key).run();
    return false;
  }
  await env.DB.prepare("UPDATE auth_rate_limits SET attempts=attempts+1 WHERE key=?").bind(key).run();
  return true;
}
async function notifyAdmins(env, type, title, body, data = {}) {
  const admins=await env.DB.prepare("SELECT id FROM users WHERE role='admin' AND disabled_at IS NULL").all();
  for(const admin of admins.results) await createNotification(env,admin.id,type,title,body,data);
}

async function authRoutes(request, env, url) {
  const path = url.pathname;
  // Email links can point directly to the Worker until the public Pages site exists.
  if (path === "/verify-email" && request.method === "GET") {
    const rawToken = String(url.searchParams.get("token") || "");
    const tokenHash = await sha256(rawToken);
    const token = rawToken
      ? await env.DB.prepare("SELECT * FROM auth_tokens WHERE token_hash=? AND purpose='email_verify' AND used_at IS NULL AND expires_at>?")
          .bind(tokenHash, nowIso()).first()
      : null;
    let status = 200;
    let heading = "Email address verified";
    let message = "Your Dias account email has been verified. You can return to the Dias app and sign in.";
    if (!token) {
      status = 400;
      heading = "Verification link unavailable";
      message = "This verification link is invalid, expired, or has already been used. Return to the Dias app and request another verification email.";
    } else {
      await env.DB.batch([
        env.DB.prepare("UPDATE users SET email_verified=1,updated_at=? WHERE id=?").bind(nowIso(), token.user_id),
        env.DB.prepare("UPDATE auth_tokens SET used_at=? WHERE id=?").bind(nowIso(), token.id),
      ]);
    }
    return new Response(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${heading} - Dias</title><body style="margin:0;background:#f6f3ef;font-family:Arial,sans-serif;display:grid;min-height:100vh;place-items:center;color:#172033"><main style="box-sizing:border-box;background:#fff;max-width:440px;margin:24px;padding:32px;border-radius:20px;text-align:center;box-shadow:0 12px 40px #17203318"><div style="font-size:42px;color:${status === 200 ? "#16a34a" : "#dc2626"}">${status === 200 ? "✓" : "!"}</div><h1>${heading}</h1><p style="line-height:1.6;color:#475569">${message}</p></main></body></html>`, {
      status,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  if (path === "/api/auth/register" && request.method === "POST") {
    const body = await parseJson(request);
    const name = String(body.name || "").trim();
    const email = cleanEmail(body.email);
    const password = String(body.password || "");
    if (!(await allowAuthAttempt(request,env,"register",email,5,3600000))) return fail("Too many registration attempts. Please try again later.",429);
    if (!env.EMAIL || !env.MAIL_FROM || !env.APP_ORIGIN) return fail("Cloudflare Email Service and APP_ORIGIN must be configured before registration.", 503);
    if (name.length < 2 || name.length > 100) return fail("Enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return fail("Enter a valid email address.");
    if (password.length < 10 || password.length > 128) return fail("Use a password with at least 10 characters.");
    const exists = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
    if (exists) return fail("An account with this email already exists. Sign in instead.", 409);
    const pw = await passwordRecord(password);
    const id = uuid();
    await env.DB.prepare("INSERT INTO users (id,email,password_hash,password_salt,password_iterations,display_name,phone) VALUES (?,?,?,?,?,?,?)")
      .bind(id, email, pw.hash, pw.salt, pw.iterations, name, String(body.phone||"").trim()).run();
    const verifyToken = await issueAuthToken(env, id, "email_verify", 24);
    const verifyUrl = `${env.APP_ORIGIN}/verify-email?token=${encodeURIComponent(verifyToken)}`;
    await sendMail(env, email, "Verify your Dias account", `Hello ${name}, verify your email using this link: ${verifyUrl}`,
      `<p>Hello ${escapeHtml(name)},</p><p>Verify your Dias account:</p><p><a href="${verifyUrl}">Verify email address</a></p><p>This link expires in 24 hours.</p>`);
    const headers = await createSession(request, env, id);
    return response(request, env, { user: { id, uid: id, email, displayName: name, phone: String(body.phone||""), emailVerified: false, role: "buyer", profileCompleted: false, sellerVerificationStatus: "not_submitted" }, message: "Account created. Please verify your email." }, 201, headers);
  }
  if (path === "/api/auth/login" && request.method === "POST") {
    const body = await parseJson(request);
    const email = cleanEmail(body.email);
    const password = String(body.password || "");
    if (!(await allowAuthAttempt(request,env,"login",email,8,900000))) return fail("Too many sign-in attempts. Please wait before trying again.",429);
    const row = await env.DB.prepare("SELECT * FROM users WHERE email=? AND disabled_at IS NULL").bind(email).first();
    const valid = row?.password_hash && row.password_salt
      ? safeEqual(await derivePassword(password, row.password_salt, row.password_iterations || PASSWORD_ITERATIONS), row.password_hash)
      : false;
    if (!valid) return fail("Email or password is incorrect.", 401);
    const headers = await createSession(request, env, row.id);
    return response(request, env, { user: publicUser(row), message: row.email_verified ? "Signed in." : "Please verify your email address." }, 200, headers);
  }
  if (path === "/api/auth/google" && request.method === "POST") {
    const body = await parseJson(request);
    if (!(await allowAuthAttempt(request,env,"google","",12,900000))) return fail("Too many Google sign-in attempts. Please wait and try again.",429);
    let claims;
    try { claims = await verifyFirebaseGoogleToken(body.idToken, env.FIREBASE_PROJECT_ID); }
    catch (error) { return fail(error.message || "Google sign-in failed.", 401); }
    const email = cleanEmail(claims.email);
    if (!email.endsWith("@gmail.com")) return fail("Please use a Gmail address ending in @gmail.com to create or access a Dias account.", 403);
    let row = await env.DB.prepare("SELECT * FROM users WHERE google_subject=? OR email=? LIMIT 1").bind(claims.sub, email).first();
    if (row) {
      if (row.google_subject && row.google_subject !== claims.sub) return fail("This email is linked to a different Google account.", 409);
      await env.DB.prepare("UPDATE users SET google_subject=?,email_verified=1,display_name=CASE WHEN display_name='' THEN ? ELSE display_name END,photo_url=COALESCE(photo_url,?),updated_at=? WHERE id=?")
        .bind(claims.sub, claims.name || "", claims.picture || null, nowIso(), row.id).run();
      row = await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(row.id).first();
    } else {
      const id = uuid();
      await env.DB.prepare("INSERT INTO users (id,email,email_verified,google_subject,display_name,photo_url) VALUES (?,?,1,?,?,?)")
        .bind(id, email, claims.sub, claims.name || email.split("@")[0], claims.picture || null).run();
      row = await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(id).first();
    }
    const headers = await createSession(request, env, row.id);
    return response(request, env, { user: publicUser(row) }, 200, headers);
  }
  if (path === "/api/auth/me" && request.method === "GET") {
    const user = await currentUser(request, env);
    return user ? response(request, env, { user: { ...publicUser(user), address: user.address } }) : fail("Not signed in.", 401);
  }
  if (path === "/api/auth/logout" && request.method === "POST") {
    const bearer = (request.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
    const token = bearer || cookieValue(request, "dias_session");
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(token)).run();
    return response(request, env, { ok: true }, 200, { "Set-Cookie": clearCookie(), "x-dias-session": "" });
  }
  if (path === "/api/auth/verify-email/resend" && request.method === "POST") {
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    if(auth.user.email_verified)return response(request,env,{ok:true,message:"Your email is already verified."});
    if(!env.EMAIL||!env.MAIL_FROM||!env.APP_ORIGIN)return fail("Cloudflare Email Service is not configured.",503);
    const token=await issueAuthToken(env,auth.user.id,"email_verify",24);
    const link=`${env.APP_ORIGIN}/verify-email?token=${encodeURIComponent(token)}`;
    await sendMail(env,auth.user.email,"Verify your Dias account",`Verify your email address: ${link}`,`<p><a href="${link}">Verify your email address</a></p><p>This link expires in 24 hours.</p>`);
    return response(request,env,{ok:true,message:"Verification email sent. Check your inbox and spam folder."});
  }
  if (path === "/api/auth/verify-email" && request.method === "POST") {
    const body = await parseJson(request);
    const tokenHash = await sha256(String(body.token || ""));
    const token = await env.DB.prepare("SELECT * FROM auth_tokens WHERE token_hash=? AND purpose='email_verify' AND used_at IS NULL AND expires_at>?").bind(tokenHash, nowIso()).first();
    if (!token) return fail("This verification link is invalid or expired.", 400);
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET email_verified=1,updated_at=? WHERE id=?").bind(nowIso(), token.user_id),
      env.DB.prepare("UPDATE auth_tokens SET used_at=? WHERE id=?").bind(nowIso(), token.id),
    ]);
    return response(request, env, { ok: true, message: "Email address verified." });
  }
  if (path === "/api/auth/password/forgot" && request.method === "POST") {
    const body = await parseJson(request);
    if (!env.EMAIL || !env.MAIL_FROM || !env.APP_ORIGIN) return fail("Cloudflare Email Service and APP_ORIGIN must be configured before password reset.", 503);
    const email = cleanEmail(body.email);
    if (!(await allowAuthAttempt(request,env,"password-reset",email,5,900000))) return fail("Too many password reset requests. Please try again later.",429);
    const user = await env.DB.prepare("SELECT id FROM users WHERE email=? AND disabled_at IS NULL").bind(email).first();
    if (user) {
      const token = await issueAuthToken(env, user.id, "password_reset", 1);
      const link = `${env.APP_ORIGIN}/reset-password?token=${encodeURIComponent(token)}`;
      await sendMail(env, email, "Reset your Dias password", `Reset your password: ${link}`,
        `<p>We received a request to reset your Dias password.</p><p><a href="${link}">Reset password</a></p><p>This link expires in one hour. If you did not request this, ignore this email.</p>`);
    }
    return response(request, env, { ok: true, message: "If an account exists for that address, a reset email has been sent." });
  }
  if (path === "/api/auth/password/reset" && request.method === "POST") {
    const body = await parseJson(request);
    const tokenHash = await sha256(String(body.token || ""));
    const password = String(body.password || "");
    if (password.length < 10 || password.length > 128) return fail("Use a password with at least 10 characters.");
    const token = await env.DB.prepare("SELECT * FROM auth_tokens WHERE token_hash=? AND purpose='password_reset' AND used_at IS NULL AND expires_at>?").bind(tokenHash, nowIso()).first();
    if (!token) return fail("This password reset link is invalid or expired.", 400);
    const pw = await passwordRecord(password);
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET password_hash=?,password_salt=?,password_iterations=?,updated_at=? WHERE id=?").bind(pw.hash,pw.salt,pw.iterations,nowIso(),token.user_id),
      env.DB.prepare("UPDATE auth_tokens SET used_at=? WHERE user_id=? AND purpose='password_reset' AND used_at IS NULL").bind(nowIso(),token.user_id),
      env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(token.user_id),
    ]);
    return response(request, env, { ok: true, message: "Password updated. Please sign in again." });
  }
  return null;
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
async function uploadRoute(request, env, kind) {
  const auth = await requireUser(request, env);
  if (auth.error) return auth.error;
  if (!auth.user.email_verified) return fail("Verify your email before uploading files.", 403);
  const isPrivate = kind === "private";
  if (!(await allowAuthAttempt(request,env,`upload_${kind}`,auth.user.id,isPrivate?20:60,3600000))) return fail("Upload limit reached. Please try again later.",429);
  const max = isPrivate ? MAX_PRIVATE_BYTES : MAX_IMAGE_BYTES;
  let form;
  try { form = await request.formData(); } catch { return fail("Invalid upload form."); }
  const file = form.get("file");
  if (!file || typeof file === "string") return fail("Choose a file to upload.");
  if (file.size < 1 || file.size > max) return fail(`File must be smaller than ${Math.floor(max / 1024 / 1024)} MB.`, 413);
  const buffer = await file.arrayBuffer();
  const type = sniff(new Uint8Array(buffer.slice(0, 12)));
  const allowed = isPrivate ? PRIVATE_TYPES : IMAGE_TYPES;
  if (!type || !allowed[type]) return fail(isPrivate ? "Only JPG, PNG, WebP or PDF files are allowed." : "Only JPG, PNG or WebP images are allowed.", 415);
  const ext = allowed[type];
  const folder = String(form.get("purpose") || (isPrivate ? "verification" : "listing"));
  const allowedFolders = isPrivate ? ["verification","receipt"] : ["listing","profile"];
  if (!allowedFolders.includes(folder)) return fail("Invalid upload purpose.");
  const key = `${auth.user.id}/${folder}/${uuid()}.${ext}`;
  const bucket = isPrivate ? env.PRIVATE_FILES : env.PUBLIC_MEDIA;
  if (!bucket) return fail("Cloudflare R2 storage is not configured.", 503);
  const base = String(env.PUBLIC_MEDIA_BASE_URL || "").replace(/\/$/,"");
  if (!isPrivate && !base) return fail("Set PUBLIC_MEDIA_BASE_URL to your public R2 media domain.", 503);
  await bucket.put(key, buffer, {
    httpMetadata: { contentType: type, cacheControl: isPrivate ? "private, no-store" : "public, max-age=31536000, immutable" },
    customMetadata: { ownerId: auth.user.id, purpose: folder },
  });
  return response(request, env, isPrivate
    ? { key, private: true, fileName: String(file.name || "upload").slice(0,120), contentType: type }
    : { key, url: `${base}/${key}`, contentType: type }, 201);
}
async function listingsRoute(request, env, url) {
  const storefrontMatch = url.pathname.match(/^\/api\/sellers\/([a-f0-9-]+)\/storefront$/i);
  if (storefrontMatch && request.method === "GET") {
    const sellerId = storefrontMatch[1];
    const seller = await env.DB.prepare("SELECT id,display_name,photo_url,bio,country_code,profession,seller_verification_status,role FROM users WHERE id=? AND disabled_at IS NULL")
      .bind(sellerId).first();
    if (!seller) return fail("This seller profile could not be found.",404);
    const rows = await env.DB.prepare("SELECT l.*,u.display_name AS seller_name,u.photo_url AS seller_photo,u.seller_verification_status FROM listings l JOIN users u ON u.id=l.owner_id WHERE l.owner_id=? AND l.status='approved' ORDER BY l.is_promoted DESC,l.created_at DESC LIMIT 100")
      .bind(sellerId).all();
    const ids = rows.results.map(row => row.id);
    let imageRows = [], favoriteRows = [];
    if (ids.length) {
      const placeholders = ids.map(() => "?").join(",");
      imageRows = (await env.DB.prepare(`SELECT listing_id,public_url,sort_order FROM listing_images WHERE listing_id IN (${placeholders}) ORDER BY sort_order`).bind(...ids).all()).results;
      favoriteRows = (await env.DB.prepare(`SELECT listing_id,COUNT(*) AS total FROM favorites WHERE listing_id IN (${placeholders}) GROUP BY listing_id`).bind(...ids).all()).results;
    }
    const imagesByListing = new Map(), favoritesByListing = new Map();
    for (const image of imageRows) imagesByListing.set(image.listing_id,[...(imagesByListing.get(image.listing_id)||[]),image.public_url]);
    for (const favorite of favoriteRows) favoritesByListing.set(favorite.listing_id,Number(favorite.total||0));
    return response(request,env,{
      seller: {
        id:seller.id,name:seller.display_name||"Dias Seller",photo:seller.photo_url||"",
        bio:seller.bio||"",countryCode:seller.country_code||"",profession:seller.profession||"",
        verified:seller.seller_verification_status==="approved",role:seller.role||"buyer",
        listingCount:rows.results.length
      },
      listings:rows.results.map(row=>({
        ...row,images:imagesByListing.get(row.id)||[],favorite_count:favoritesByListing.get(row.id)||0,
        price:row.price_minor,seller:{id:row.owner_id,storeName:row.seller_name,logo:row.seller_photo}
      }))
    });
  }
  if (url.pathname === "/api/listings" && request.method === "GET") {
    const user = await currentUser(request, env);
    const category = url.searchParams.get("category");
    const country = url.searchParams.get("country");
    const city = url.searchParams.get("city");
    const search = url.searchParams.get("q");
    const own = url.searchParams.get("mine") === "1";
    const conditions = [];
    const values = [];
    if (own) {
      if (!user) return fail("Please sign in to view your listings.", 401);
      conditions.push("l.owner_id=?"); values.push(user.id);
    } else if (user?.role === "admin" && url.searchParams.get("all") === "1") {
      // Admin moderation queue can request all statuses.
    } else {
      conditions.push("l.status='approved'");
    }
    if (category) { conditions.push("l.category=?"); values.push(category); }
    if (country) { conditions.push("l.country_code=?"); values.push(country.toUpperCase()); }
    if (city) { conditions.push("l.city=?"); values.push(city); }
    if (search) { conditions.push("(l.title LIKE ? OR l.description LIKE ?)"); values.push(`%${search.slice(0,80)}%`, `%${search.slice(0,80)}%`); }
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 30),1),100);
    const rows = await env.DB.prepare(`SELECT l.*,u.display_name AS seller_name,u.photo_url AS seller_photo,u.seller_verification_status,u.phone FROM listings l JOIN users u ON u.id=l.owner_id ${conditions.length ? "WHERE "+conditions.join(" AND ") : ""} ORDER BY l.is_promoted DESC,l.created_at DESC LIMIT ?`)
      .bind(...values,limit).all();
    const ids = rows.results.map(r => r.id);
    let imageRows = [], favoriteRows = [];
    if (ids.length) {
      const placeholders = ids.map(() => "?").join(",");
      imageRows = (await env.DB.prepare(`SELECT listing_id,public_url,sort_order FROM listing_images WHERE listing_id IN (${placeholders}) ORDER BY sort_order`).bind(...ids).all()).results;
      favoriteRows = (await env.DB.prepare(`SELECT listing_id,COUNT(*) AS total FROM favorites WHERE listing_id IN (${placeholders}) GROUP BY listing_id`).bind(...ids).all()).results;
    }
    const byListing = new Map(), favoritesByListing = new Map();
    for (const image of imageRows) byListing.set(image.listing_id,[...(byListing.get(image.listing_id)||[]),image.public_url]);
    for (const favorite of favoriteRows) favoritesByListing.set(favorite.listing_id,Number(favorite.total||0));
    return response(request, env, { listings: rows.results.map(row => ({ ...row, images: byListing.get(row.id)||[], favorite_count:favoritesByListing.get(row.id)||0, price: row.price_minor, seller: { id: row.owner_id, storeName: row.seller_name, logo: row.seller_photo } })) });
  }
  if (url.pathname === "/api/listings" && request.method === "POST") {
    const auth = await requireUser(request, env);
    if (auth.error) return auth.error;
    if (!auth.user.profile_completed) return fail("Complete your Dias profile and identity submission before posting a listing.", 403);
    if (!auth.user.email_verified) return fail("Verify your email before posting a listing.", 403);
    if (auth.user.role !== "admin" && (auth.user.role !== "seller" || auth.user.seller_verification_status !== "approved")) return fail("Seller verification must be approved before you can post listings.", 403);
    const subscription = await env.DB.prepare("SELECT listing_limit,status,expires_at FROM seller_subscriptions WHERE user_id=?").bind(auth.user.id).first();
    const listingLimit = subscription && subscription.status === "active" && (!subscription.expires_at || subscription.expires_at > nowIso())
      ? Number(subscription.listing_limit || 5) : 5;
    const listingCount = await env.DB.prepare("SELECT COUNT(*) AS total FROM listings WHERE owner_id=? AND status IN ('pending','approved','paused')").bind(auth.user.id).first();
    if (Number(listingCount?.total || 0) >= listingLimit) return fail("You have reached your active listing limit. Upgrade your seller plan to post more.", 403);
    const body = await parseJson(request);
    const title = String(body.title || "").trim();
    const category = String(body.category || "").trim();
    const description = String(body.description || "").trim();
    const videoUrl = String(body.videoUrl || "").trim();
    if (videoUrl) {
      if (videoUrl.length > 2048) return fail("Video link is too long.");
      try {
        const parsedVideoUrl = new URL(videoUrl);
        if (parsedVideoUrl.protocol !== "https:" || !parsedVideoUrl.hostname) return fail("Use a valid HTTPS video link.");
      } catch (_) { return fail("Enter a valid HTTPS video link."); }
    }
    const price = Number(body.priceMinor ?? body.price);
    if (title.length < 5 || title.length > 120) return fail("Listing title must be between 5 and 120 characters.");
    if (!category || category.length > 60) return fail("Choose a valid listing category.");
    if (!Number.isSafeInteger(price) || price < 0) return fail("Enter a valid listing price.");
    const images = Array.isArray(body.imageKeys) ? body.imageKeys.slice(0,10) : [];
    if (!images.length) return fail("Upload at least one listing photo.");
    for (const key of images) {
      if (typeof key !== "string" || !key.startsWith(auth.user.id + "/listing/")) return fail("One or more listing images do not belong to your account.",403);
      const object = await env.PUBLIC_MEDIA.head(key);
      if (!object || object.customMetadata?.ownerId !== auth.user.id) return fail("One of the listing photos could not be verified.",403);
    }
    const id = uuid();
    const base=String(env.PUBLIC_MEDIA_BASE_URL||"").replace(/\/$/,"");
    if(!base)return fail("Listing image delivery is not configured. Please contact support.",503);
    const listingStatements=[
      env.DB.prepare("INSERT INTO listings (id,owner_id,title,description,category,condition,price_minor,currency,negotiable,country_code,city,location_text,attributes_json,video_url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id,auth.user.id,title,description,category,String(body.condition||"used"),price,String(body.currency||"NGN"),body.negotiable?1:0,String(body.countryCode||auth.user.country_code||"NG").toUpperCase(),String(body.city||""),String(body.location||""),JSON.stringify(body.attributes||{}),videoUrl)
    ];
    for (let i=0;i<images.length;i++) {
      const key=images[i];
      listingStatements.push(env.DB.prepare("INSERT INTO listing_images (id,listing_id,owner_id,r2_key,public_url,sort_order) VALUES (?,?,?,?,?,?)")
        .bind(uuid(),id,auth.user.id,key,`${base}/${key}`,i));
    }
    await env.DB.batch(listingStatements);
    await audit(env,auth.user.id,"listing.created","listing",id);
    await notifyAdmins(env,"listing","New listing awaiting review",title,{listingId:id});
    return response(request,env,{ id,status:"pending",message:"Your listing has been submitted for review." },201);
  }
  const match = url.pathname.match(/^\/api\/listings\/([a-f0-9-]+)$/i);
  if (match && request.method === "PATCH") {
    const auth=await requireUser(request,env); if(auth.error)return auth.error;
    const id=match[1], body=await parseJson(request);
    const listing=await env.DB.prepare("SELECT * FROM listings WHERE id=?").bind(id).first();
    if(!listing)return fail("Listing not found.",404);
    if(listing.owner_id!==auth.user.id && auth.user.role!=="admin")return fail("You cannot edit this listing.",403);
    if(auth.user.role!=="admin" && !["title","description","priceMinor","city","location","status"].every(k=>k in body) && body.status && !["paused","sold"].includes(body.status)) return fail("Invalid listing update.",400);
    if(auth.user.role!=="admin" && body.status && !["paused","sold"].includes(body.status))return fail("Sellers may only pause or mark their listing as sold.",403);
    const fields=[], values=[];
    for(const [key,col] of [["title","title"],["description","description"],["priceMinor","price_minor"],["city","city"],["location","location_text"],["status","status"]]){
      if(key in body){fields.push(col+"=?");values.push(key==="title"||key==="description"||key==="city"||key==="location"||key==="status"?String(body[key]):Number(body[key]));}
    }
    if(fields.length){fields.push("updated_at=?");values.push(nowIso());values.push(id);await env.DB.prepare(`UPDATE listings SET ${fields.join(",")} WHERE id=?`).bind(...values).run();}
    if("priceMinor" in body && Number(body.priceMinor)<Number(listing.price_minor)){
      const alerts=await env.DB.prepare("SELECT user_id,target_price_minor FROM price_alerts WHERE listing_id=? AND user_id<>?").bind(id,listing.owner_id).all();
      for(const alert of alerts.results){
        if(Number(body.priceMinor)<=Number(alert.target_price_minor)){
          await createNotification(env,alert.user_id,"price_drop","Price drop alert",`The price of "${listing.title}" has dropped.`,{listingId:id});
          await env.DB.prepare("DELETE FROM price_alerts WHERE user_id=? AND listing_id=?").bind(alert.user_id,id).run();
        }
      }
    }
    await audit(env,auth.user.id,"listing.updated","listing",id,body);
    return response(request,env,{ok:true});
  }
  if(match && request.method==="DELETE"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const listing=await env.DB.prepare("SELECT * FROM listings WHERE id=?").bind(match[1]).first();
    if(!listing)return fail("Listing not found.",404);
    if(listing.owner_id!==auth.user.id && auth.user.role!=="admin")return fail("You cannot delete this listing.",403);
    await env.DB.prepare("UPDATE listings SET status='deleted',updated_at=? WHERE id=?").bind(nowIso(),match[1]).run();
    await audit(env,auth.user.id,"listing.deleted","listing",match[1]);
    return response(request,env,{ok:true});
  }
  return null;
}



async function hmacSha512Hex(secret, message) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function finalizePaystackPayment(env, payment, transaction) {
  if (payment.status === "success") return JSON.parse(payment.order_ids_json || "[]");
  if (transaction.status !== "success" || Number(transaction.amount) !== Number(payment.amount_minor) ||
      String(transaction.currency || "").toUpperCase() !== payment.currency ||
      transaction.reference !== payment.reference) {
    throw new Error("The payment details could not be verified against this order.");
  }

  const claim = await env.DB.prepare("UPDATE order_payments SET status='processing',updated_at=? WHERE id=? AND status='pending'")
    .bind(nowIso(), payment.id).run();
  if (Number(claim.meta?.changes || 0) !== 1) {
    const latest = await env.DB.prepare("SELECT status,order_ids_json FROM order_payments WHERE id=?").bind(payment.id).first();
    if (latest?.status === "success") return JSON.parse(latest.order_ids_json || "[]");
    throw new Error("This payment is already being processed. Refresh your orders shortly.");
  }

  try {
    const snapshot = JSON.parse(payment.cart_snapshot_json || "[]");
    if (!Array.isArray(snapshot) || !snapshot.length) throw new Error("The saved checkout items are missing.");
    const groups = new Map();
    for (const item of snapshot) groups.set(item.seller_id, [...(groups.get(item.seller_id) || []), item]);
    const statements = [];
    const orderIds = [];
    const groupEntries = [...groups.entries()];
    const cartSubtotal = snapshot.reduce((sum, item) => sum + Number(item.price_minor) * Number(item.quantity), 0);
    let feeRemaining = Number(payment.service_fee_minor || 0);
    for (let groupIndex = 0; groupIndex < groupEntries.length; groupIndex++) {
      const [sellerId, items] = groupEntries[groupIndex];
      const orderId = uuid();
      const total = items.reduce((sum, item) => sum + Number(item.price_minor) * Number(item.quantity), 0);
      const allocatedServiceFee = groupIndex === groupEntries.length - 1
        ? feeRemaining
        : Math.round(Number(payment.service_fee_minor || 0) * total / cartSubtotal);
      feeRemaining -= allocatedServiceFee;
      orderIds.push(orderId);
      statements.push(env.DB.prepare("INSERT INTO orders (id,buyer_id,seller_id,status,subtotal_minor,currency,buyer_service_fee_minor,delivery_details_json) VALUES (?,?,?,'pending',?,?,?,?)")
        .bind(orderId, payment.buyer_id, sellerId, total, payment.currency, allocatedServiceFee, JSON.stringify({ paymentReference: payment.reference, deliveryNote: "Payment confirmed. Seller to contact buyer to arrange delivery and inspection details." })));
      for (const item of items) {
        statements.push(env.DB.prepare("INSERT INTO order_items (order_id,listing_id,title_snapshot,price_minor,quantity) VALUES (?,?,?,?,?)")
          .bind(orderId, item.listing_id, item.title, item.price_minor, item.quantity));
        statements.push(env.DB.prepare("DELETE FROM cart_items WHERE user_id=? AND listing_id=?").bind(payment.buyer_id, item.listing_id));
      }
      statements.push(env.DB.prepare("INSERT INTO notifications (id,user_id,type,title,body,data_json) VALUES (?,?, 'order',?,?,?)")
        .bind(uuid(), sellerId, "Paid order received", "A buyer has completed payment for your listing. Review the order and contact the buyer to arrange fulfilment.", JSON.stringify({ orderId, paymentReference: payment.reference })));
    }
    statements.push(env.DB.prepare("UPDATE order_payments SET status='success',order_ids_json=?,paystack_transaction_id=?,paid_at=?,updated_at=? WHERE id=?")
      .bind(JSON.stringify(orderIds), String(transaction.id || ""), nowIso(), nowIso(), payment.id));
    await env.DB.batch(statements);
    await audit(env, payment.buyer_id, "payment.success", "payment", payment.id);
    return orderIds;
  } catch (error) {
    await env.DB.prepare("UPDATE order_payments SET status='pending',updated_at=? WHERE id=? AND status='processing'")
      .bind(nowIso(), payment.id).run();
    throw error;
  }
}

async function paystackWebhook(request, env) {
  if (!env.PAYSTACK_SECRET_KEY) return fail("Payment service is not configured.", 503);
  const raw = await request.text();
  const modernSignature = request.headers.get("Paystack-Signature") || "";
  const legacySignature = request.headers.get("x-paystack-signature") || "";
  let valid = false;

  if (modernSignature && env.PAYSTACK_WEBHOOK_SECRET) {
    const parts = modernSignature.split(",").map(part => part.trim());
    const timestamp = parts.find(part => part.startsWith("t="))?.slice(2) || "";
    const signatures = parts.filter(part => part.startsWith("v1=")).map(part => part.slice(3).split(":").pop());
    const age = Math.abs(Date.now() / 1000 - Number(timestamp));
    if (timestamp && Number.isFinite(age) && age <= 300) {
      const expected = await hmacSha512Hex(env.PAYSTACK_WEBHOOK_SECRET, timestamp + "." + raw);
      valid = signatures.some(signature => safeEqual(signature, expected));
    }
  }
  if (!valid && legacySignature) {
    const expected = await hmacSha512Hex(env.PAYSTACK_SECRET_KEY, raw);
    valid = safeEqual(legacySignature, expected);
  }
  if (!valid) return fail("Invalid Paystack webhook signature.", 401);

  let event;
  try { event = JSON.parse(raw); } catch { return fail("Invalid webhook payload."); }

  if (["transfer.success","transfer.failed","transfer.reversed"].includes(String(event.event || ""))) {
    const data = event.data || {};
    const reference = String(data.reference || "");
    const transferCode = String(data.transfer_code || "");
    let payout = reference ? await env.DB.prepare("SELECT * FROM seller_payout_requests WHERE reference=?").bind(reference).first() : null;
    if (!payout && transferCode) payout = await env.DB.prepare("SELECT * FROM seller_payout_requests WHERE transfer_code=?").bind(transferCode).first();
    if (payout) {
      const transferStatus = event.event === "transfer.success" ? "success" : event.event === "transfer.reversed" ? "reversed" : "failed";
      // Reconcile the ledger even when the payout status already matches.
      // Duplicate Paystack webhooks must remain safe and repair any interrupted ledger update.
      await settlePayoutStatus(env, payout, transferStatus, data);
      if (payout.status !== transferStatus) {
        await audit(env, null, "seller.payout." + transferStatus, "seller_payout", payout.id, { reference, transferCode });
      }
    }
    return response(request, env, { received: true });
  }

  if (String(event.event || "").startsWith("refund.")) {
    const refundData = event.data || {};
    const refundId = String(refundData.id || "");
    const refundReference = String(refundData.refund_reference || refundData.reference || "");
    let refund = refundId ? await env.DB.prepare("SELECT * FROM order_refunds WHERE paystack_refund_id=?").bind(refundId).first() : null;
    if (!refund && refundReference) refund = await env.DB.prepare("SELECT * FROM order_refunds WHERE refund_reference=?").bind(refundReference).first();
    if (refund) {
      const eventStatus = String(event.event).slice("refund.".length).toLowerCase();
      const status = eventStatus === "processed" ? "processed" : eventStatus === "failed" ? "failed" : eventStatus === "needs-attention" ? "needs-attention" : eventStatus === "processing" ? "processing" : "pending";
      await env.DB.prepare("UPDATE order_refunds SET status=?,paystack_refund_id=COALESCE(NULLIF(? ,''),paystack_refund_id),updated_at=?,processed_at=? WHERE id=?")
        .bind(status, refundId, nowIso(), status === "processed" ? nowIso() : null, refund.id).run();
    }
    return response(request, env, { received: true });
  }

  const reference = String(event?.data?.reference || "");
  if (!reference) return response(request, env, { received: true });
  const payment = await env.DB.prepare("SELECT * FROM order_payments WHERE reference=?").bind(reference).first();
  if (!payment) return response(request, env, { received: true });
  if (event.event === "charge.success") {
    const verifiedResponse = await fetch("https://api.paystack.co/transaction/verify/" + encodeURIComponent(reference), {
      headers: { "Authorization": "Bearer " + env.PAYSTACK_SECRET_KEY }
    });
    const verifiedPayload = await verifiedResponse.json().catch(() => ({}));
    if (!verifiedResponse.ok || verifiedPayload.status !== true || verifiedPayload.data?.status !== "success") {
      return fail("Paystack payment verification is temporarily unavailable.", 502);
    }
    await finalizePaystackPayment(env, payment, verifiedPayload.data);
  } else if (event.event === "charge.failed" && payment.status === "pending") {
    await env.DB.prepare("UPDATE order_payments SET status='failed',updated_at=? WHERE id=? AND status='pending'")
      .bind(nowIso(), payment.id).run();
  }

  return response(request, env, { received: true });
}


async function initiateOrderRefund(env, order, actorId, reason) {
  const delivery = JSON.parse(order.delivery_details_json || "{}");
  const paymentReference = String(delivery.paymentReference || "");
  if (!paymentReference) return null; // Legacy order requests were never charged through Dias.
  const payment = await env.DB.prepare("SELECT * FROM order_payments WHERE reference=? AND status='success'")
    .bind(paymentReference).first();
  if (!payment) throw new Error("The original Dias payment could not be found. Contact support before changing this order.");

  const existing = await env.DB.prepare("SELECT * FROM order_refunds WHERE order_id=?").bind(order.id).first();
  if (existing) {
    if (["pending","processing","processed","needs-attention"].includes(existing.status)) return existing;
    throw new Error("A refund attempt already exists for this order. Contact Dias support before retrying.");
  }

  const refundId = uuid();
  const refundReference = "DIASREFUND-" + refundId.replace(/-/g,"").toUpperCase();
  const refundAmountMinor = Number(order.subtotal_minor) + Number(order.buyer_service_fee_minor || 0);
  await env.DB.prepare("INSERT INTO order_refunds (id,order_id,payment_id,refund_reference,amount_minor,status) VALUES (?,?,?,?,?,'pending')")
    .bind(refundId, order.id, payment.id, refundReference, refundAmountMinor).run();
  try {
    const refundResponse = await fetch("https://api.paystack.co/refund", {
      method: "POST",
      headers: { "Authorization": "Bearer " + env.PAYSTACK_SECRET_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        transaction: payment.paystack_transaction_id || payment.reference,
        amount: refundAmountMinor,
        currency: order.currency || "NGN",
        reference: refundReference,
        customer_note: "Refund for order " + order.id,
        merchant_note: "Dias marketplace order " + order.id + " cancelled by " + actorId + ": " + String(reason || "order not proceeding").slice(0,120)
      })
    });
    const payload = await refundResponse.json().catch(() => ({}));
    if (!refundResponse.ok || payload.status !== true) throw new Error(payload.message || "Paystack could not initiate the refund.");
    const rawStatus = String(payload.data?.status || "pending").toLowerCase();
    const status = ["pending","processing","processed","failed","needs-attention"].includes(rawStatus) ? rawStatus : "pending";
    await env.DB.prepare("UPDATE order_refunds SET paystack_refund_id=?,status=?,updated_at=?,processed_at=? WHERE id=?")
      .bind(String(payload.data?.id || ""), status, nowIso(), status === "processed" ? nowIso() : null, refundId).run();
    if (status === "failed") throw new Error("Paystack could not process the refund. Contact Dias support.");
    return { id: refundId, status, refundReference };
  } catch (error) {
    await env.DB.prepare("UPDATE order_refunds SET status='failed',failure_message=?,updated_at=? WHERE id=?")
      .bind(error instanceof Error ? error.message : "Refund request failed.", nowIso(), refundId).run();
    throw error;
  }
}


async function syncSellerSettlements(env, sellerId) {
  const stamp = nowIso();
  const eligible = await env.DB.prepare(`
    SELECT o.* FROM orders o
    JOIN order_payments p ON p.reference=json_extract(o.delivery_details_json,'$.paymentReference') AND p.status='success'
    WHERE o.seller_id=?
      AND o.transaction_model='dias'
      AND o.status='completed'
      AND o.fulfillment_status IN ('delivered','collected')
      AND o.inspection_deadline IS NOT NULL
      AND o.inspection_deadline<=?
      AND NOT EXISTS (
        SELECT 1 FROM order_disputes d WHERE d.order_id=o.id
        AND d.status IN ('pending','reviewing','resolved_buyer')
      )
      AND NOT EXISTS (
        SELECT 1 FROM order_refunds r WHERE r.order_id=o.id
        AND r.status IN ('pending','processing','processed','needs-attention')
      )
    ORDER BY o.created_at ASC
  `).bind(sellerId, stamp).all();

  for (const order of eligible.results) {
    if (order.status === "accepted") {
      await env.DB.batch([
        env.DB.prepare("UPDATE orders SET status='completed',updated_at=? WHERE id=? AND status='accepted'").bind(stamp, order.id),
        env.DB.prepare("UPDATE listings SET status='sold',updated_at=? WHERE id IN (SELECT listing_id FROM order_items WHERE order_id=?)").bind(stamp, order.id)
      ]);
    }
    await env.DB.prepare(`
      INSERT OR IGNORE INTO seller_settlements
      (id,order_id,seller_id,buyer_id,gross_amount_minor,platform_fee_minor,net_amount_minor,currency,status,available_at)
      VALUES (?,?,?,?,?,0,?,?,'available',?)
    `).bind(uuid(), order.id, order.seller_id, order.buyer_id, Number(order.subtotal_minor), Number(order.subtotal_minor), order.currency || "NGN", stamp).run();
  }
}

async function settlePayoutStatus(env, payout, status, transferData = {}) {
  const current = await env.DB.prepare("SELECT status FROM seller_payout_requests WHERE id=?").bind(payout.id).first();
  if (!current) return;
  const stamp = nowIso();
  // A transfer API response may already have written the final status before
  // this helper is called. Always reconcile the linked ledger idempotently.
  if (current.status === status) {
    if (status === "success") {
      await env.DB.prepare("UPDATE seller_settlements SET status='paid',paid_at=COALESCE(paid_at,?) WHERE payout_request_id=?")
        .bind(stamp, payout.id).run();
    } else if (["failed","reversed"].includes(status)) {
      await env.DB.prepare("UPDATE seller_settlements SET status='available',payout_request_id=NULL WHERE payout_request_id=? AND status='payout_pending'")
        .bind(payout.id).run();
    }
    return;
  }
  if (status === "success") {
    await env.DB.batch([
      env.DB.prepare("UPDATE seller_payout_requests SET status='success',paystack_transfer_id=COALESCE(NULLIF(? ,''),paystack_transfer_id),transfer_code=COALESCE(NULLIF(? ,''),transfer_code),processed_at=?,updated_at=?,failure_message=NULL WHERE id=?")
        .bind(String(transferData.id || ""), String(transferData.transfer_code || ""), stamp, stamp, payout.id),
      env.DB.prepare("UPDATE seller_settlements SET status='paid',paid_at=? WHERE payout_request_id=?")
        .bind(stamp, payout.id)
    ]);
    await createNotification(env, payout.seller_id, "payment", "Seller payout sent", "Your Dias seller payout has been marked successful by Paystack.", { payoutRequestId: payout.id, reference: payout.reference });
  } else if (["failed","reversed"].includes(status)) {
    await env.DB.batch([
      env.DB.prepare("UPDATE seller_payout_requests SET status=?,paystack_transfer_id=COALESCE(NULLIF(? ,''),paystack_transfer_id),transfer_code=COALESCE(NULLIF(? ,''),transfer_code),failure_message=?,updated_at=? WHERE id=?")
        .bind(status, String(transferData.id || ""), String(transferData.transfer_code || ""), String(transferData.reason || transferData.failures || ("Paystack transfer " + status)).slice(0,1000), stamp, payout.id),
      env.DB.prepare("UPDATE seller_settlements SET status='available',payout_request_id=NULL WHERE payout_request_id=? AND status='payout_pending'")
        .bind(payout.id)
    ]);
    await createNotification(env, payout.seller_id, "payment", "Seller payout needs attention", "Your transfer was " + status + ". The settlement has been returned to your available balance. Please contact Dias Support before requesting another payout.", { payoutRequestId: payout.id, reference: payout.reference });
  }
}

async function marketplaceRoutes(request, env, url) {
  const path = url.pathname;

  // Member admin applications never change a member's role. Only an existing
  // administrator can approve an application and grant the role in D1.
  if (path === "/api/admin/application" && request.method === "GET") {
    const auth = await requireUser(request, env); if (auth.error) return auth.error;
    const row = await env.DB.prepare("SELECT id,status,full_name,experience,reason,admin_note,created_at,reviewed_at FROM admin_applications WHERE user_id=? ORDER BY created_at DESC LIMIT 1").bind(auth.user.id).first();
    return response(request, env, { application: row || null, isAdmin: auth.user.role === "admin" });
  }
  if (path === "/api/admin/applications" && request.method === "POST") {
    const auth = await requireUser(request, env); if (auth.error) return auth.error;
    if (auth.user.role === "admin") return fail("You already have administrator access.", 409);
    if (!auth.user.email_verified) return fail("Verify your Gmail account before applying.", 403);
    const body = await parseJson(request);
    const fullName = String(body.fullName || auth.user.display_name || "").trim().slice(0,100);
    const experience = String(body.experience || "").trim().slice(0,2000);
    const reason = String(body.reason || "").trim().slice(0,3000);
    if (fullName.length < 2 || experience.length < 20 || reason.length < 30) return fail("Please provide your full name, relevant experience and a clear reason for applying.");
    const existing = await env.DB.prepare("SELECT id,status FROM admin_applications WHERE user_id=? ORDER BY created_at DESC LIMIT 1").bind(auth.user.id).first();
    if (existing?.status === "pending") return fail("Your administrator application is already awaiting review.", 409);
    if (existing?.status === "approved") return fail("Your administrator application has already been approved.", 409);
    const id = uuid(), stamp = nowIso();
    await env.DB.prepare("INSERT INTO admin_applications (id,user_id,full_name,experience,reason,status,created_at,updated_at) VALUES (?,?,?,?,?,'pending',?,?) ON CONFLICT(user_id) DO UPDATE SET full_name=excluded.full_name,experience=excluded.experience,reason=excluded.reason,status='pending',admin_note=NULL,reviewed_by=NULL,reviewed_at=NULL,created_at=excluded.created_at,updated_at=excluded.updated_at")
      .bind(id,auth.user.id,fullName,experience,reason,stamp,stamp).run();
    await notifyAdmins(env,"admin_application","New administrator application",fullName + " has applied to join the Dias admin team.",{applicationId:id,applicantId:auth.user.id});
    await audit(env,auth.user.id,"admin.application.submitted","admin_application",id);
    return response(request,env,{ok:true,message:"Your application has been submitted for review.",status:"pending"},201);
  }
  if (path === "/api/admin/applications" && request.method === "GET") {
    const admin = await requireAdmin(request,env); if (admin.error) return admin.error;
    const rows = await env.DB.prepare("SELECT a.id,a.user_id,a.full_name,a.experience,a.reason,a.status,a.admin_note,a.created_at,a.reviewed_at,u.email,u.phone FROM admin_applications a JOIN users u ON u.id=a.user_id ORDER BY CASE a.status WHEN 'pending' THEN 0 ELSE 1 END,a.created_at DESC LIMIT 200").all();
    return response(request,env,{applications:rows.results});
  }
  const adminApplicationReview = path.match(/^\/api\/admin\/applications\/([a-f0-9-]+)\/review$/i);
  if (adminApplicationReview && request.method === "POST") {
    const admin = await requireAdmin(request,env); if (admin.error) return admin.error;
    const body = await parseJson(request), decision = String(body.status || "").toLowerCase();
    if (!["approved","rejected"].includes(decision)) return fail("Choose approve or reject.");
    const application = await env.DB.prepare("SELECT * FROM admin_applications WHERE id=?").bind(adminApplicationReview[1]).first();
    if (!application) return fail("Application not found.",404);
    if (application.status !== "pending") return fail("This application has already been reviewed.",409);
    const note = String(body.note || "").trim().slice(0,1000), stamp = nowIso();
    const statements = [
      env.DB.prepare("UPDATE admin_applications SET status=?,admin_note=?,reviewed_by=?,reviewed_at=?,updated_at=? WHERE id=? AND status='pending'").bind(decision,note || null,admin.user.id,stamp,stamp,application.id)
    ];
    if (decision === "approved") statements.push(env.DB.prepare("UPDATE users SET role='admin',updated_at=? WHERE id=? AND disabled_at IS NULL").bind(stamp,application.user_id));
    await env.DB.batch(statements);
    await createNotification(env,application.user_id,"admin_application",decision === "approved" ? "Admin application approved" : "Admin application update",decision === "approved" ? "Your application was approved. Sign in with Gmail and open Admin Login to access the dashboard." : "Your application was not approved. Check the review note in your account.",{applicationId:application.id,status:decision});
    await audit(env,admin.user.id,"admin.application."+decision,"admin_application",application.id,{applicantId:application.user_id,note});
    return response(request,env,{ok:true,status:decision});
  }


  if (path === "/api/payout/banks" && request.method === "GET") {
    const auth = await requireUser(request, env); if (auth.error) return auth.error;
    if (!env.PAYSTACK_SECRET_KEY) return fail("Payout bank directory is not configured.", 503);
    const result = await fetch("https://api.paystack.co/bank?currency=NGN", { headers: { "Authorization": "Bearer " + env.PAYSTACK_SECRET_KEY } });
    const payload = await result.json().catch(() => ({}));
    if (!result.ok || payload.status !== true) return fail(payload.message || "Bank list is unavailable.", 502);
    return response(request, env, { banks: (payload.data || []).filter(bank => bank.active !== false).map(bank => ({ name: bank.name, code: String(bank.code), slug: bank.slug || "" })).sort((a,b) => a.name.localeCompare(b.name)) });
  }

  if (path === "/api/seller/payout-account" && request.method === "GET") {
    const auth = await requireUser(request, env); if (auth.error) return auth.error;
    const account = await env.DB.prepare("SELECT bank_code,bank_name,account_name,masked_account_number,currency,status,verified_at,updated_at FROM seller_payout_accounts WHERE seller_id=?").bind(auth.user.id).first();
    return response(request, env, { account: account || null });
  }

  if (path === "/api/seller/payout-account/resolve" && request.method === "POST") {
    const auth = await requireUser(request, env); if (auth.error) return auth.error;
    if (auth.user.role !== "seller" || auth.user.seller_verification_status !== "approved") return fail("Only approved sellers can add a payout account.", 403);
    if (!env.PAYSTACK_SECRET_KEY) return fail("Bank account verification is not configured.", 503);
    const body = await parseJson(request);
    const accountNumber = String(body.accountNumber || "").replace(/\s/g, "");
    const bankCode = String(body.bankCode || "").trim();
    if (!/^\d{10}$/.test(accountNumber) || !/^\d{2,6}$/.test(bankCode)) return fail("Enter a valid 10-digit Nigerian account number and select a bank.");
    const resolved = await fetch("https://api.paystack.co/bank/resolve?account_number=" + encodeURIComponent(accountNumber) + "&bank_code=" + encodeURIComponent(bankCode), { headers: { "Authorization": "Bearer " + env.PAYSTACK_SECRET_KEY } });
    const payload = await resolved.json().catch(() => ({}));
    if (!resolved.ok || payload.status !== true || !payload.data?.account_name) return fail(payload.message || "The account could not be verified. Check the account number and bank.", 422);
    return response(request, env, { verified: true, accountName: String(payload.data.account_name), accountNumber: String(payload.data.account_number || accountNumber), bankCode });
  }

  if (path === "/api/seller/payout-account" && request.method === "POST") {
    const auth = await requireUser(request, env); if (auth.error) return auth.error;
    if (auth.user.role !== "seller" || auth.user.seller_verification_status !== "approved") return fail("Only approved sellers can add a payout account.", 403);
    if (!env.PAYSTACK_SECRET_KEY) return fail("Payout account setup is not configured.", 503);
    const body = await parseJson(request);
    const activePayout = await env.DB.prepare("SELECT id FROM seller_payout_requests WHERE seller_id=? AND status IN ('pending','processing','otp')").bind(auth.user.id).first();
    if (activePayout) return fail("Your bank account cannot be changed while a payout is awaiting approval or processing.", 409);
    const accountNumber = String(body.accountNumber || "").replace(/\s/g, "");
    const bankCode = String(body.bankCode || "").trim();
    if (!/^\d{10}$/.test(accountNumber) || !/^\d{2,6}$/.test(bankCode)) return fail("Enter a valid Nigerian bank account.");
    const resolved = await fetch("https://api.paystack.co/bank/resolve?account_number=" + encodeURIComponent(accountNumber) + "&bank_code=" + encodeURIComponent(bankCode), { headers: { "Authorization": "Bearer " + env.PAYSTACK_SECRET_KEY } });
    const resolvedPayload = await resolved.json().catch(() => ({}));
    if (!resolved.ok || resolvedPayload.status !== true || !resolvedPayload.data?.account_name) return fail("The bank account could not be verified. Please resolve it again.", 422);
    const bankRows = await fetch("https://api.paystack.co/bank?currency=NGN", { headers: { "Authorization": "Bearer " + env.PAYSTACK_SECRET_KEY } }).then(r => r.json()).catch(() => ({}));
    const bank = (bankRows.data || []).find(item => String(item.code) === bankCode && item.active !== false);
    if (!bank) return fail("Choose an active bank from the supported bank list.");
    const recipientResponse = await fetch("https://api.paystack.co/transferrecipient", {
      method: "POST", headers: { "Authorization": "Bearer " + env.PAYSTACK_SECRET_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ type: "nuban", name: String(resolvedPayload.data.account_name), account_number: accountNumber, bank_code: bankCode, currency: "NGN", description: "Dias seller payout " + auth.user.id })
    });
    const recipientPayload = await recipientResponse.json().catch(() => ({}));
    if (!recipientResponse.ok || recipientPayload.status !== true || !recipientPayload.data?.recipient_code) return fail(recipientPayload.message || "Paystack could not register this payout beneficiary.", 502);
    const recipient = recipientPayload.data;
    const accountName = String(recipient.details?.account_name || resolvedPayload.data.account_name);
    const payoutStarted = await env.DB.prepare("SELECT id FROM seller_payout_requests WHERE seller_id=? AND status IN ('pending','processing','otp')").bind(auth.user.id).first();
    if (payoutStarted) return fail("A payout request was opened while the bank account was being verified. Refresh before changing the beneficiary.", 409);
    const stamp = nowIso();
    const masked = "••••••" + accountNumber.slice(-4);
    await env.DB.prepare(`
      INSERT INTO seller_payout_accounts (seller_id,recipient_code,bank_code,bank_name,account_name,masked_account_number,currency,status,verified_at,updated_at)
      VALUES (?,?,?,?,?,?,'NGN','active',?,?)
      ON CONFLICT(seller_id) DO UPDATE SET recipient_code=excluded.recipient_code,bank_code=excluded.bank_code,bank_name=excluded.bank_name,account_name=excluded.account_name,masked_account_number=excluded.masked_account_number,currency='NGN',status='active',verified_at=excluded.verified_at,updated_at=excluded.updated_at
    `).bind(auth.user.id, String(recipient.recipient_code), bankCode, String(bank.name), accountName, masked, stamp, stamp).run();
    await audit(env, auth.user.id, "seller.payout_account.saved", "seller_payout_account", auth.user.id, { bankCode, bankName: String(bank.name), maskedAccountNumber: masked });
    return response(request, env, { ok: true, account: { bankCode, bankName: String(bank.name), accountName, maskedAccountNumber: masked, currency: "NGN", status: "active", verifiedAt: stamp } }, 201);
  }

  if (path === "/api/seller/settlements" && request.method === "GET") {
    const auth = await requireUser(request, env); if (auth.error) return auth.error;
    if (auth.user.role !== "seller" || auth.user.seller_verification_status !== "approved") return fail("Seller approval is required to view settlements.", 403);
    await syncSellerSettlements(env, auth.user.id);
    const [account, settlements, requests, totals] = await Promise.all([
      env.DB.prepare("SELECT bank_code,bank_name,account_name,masked_account_number,currency,status,verified_at FROM seller_payout_accounts WHERE seller_id=?").bind(auth.user.id).first(),
      env.DB.prepare("SELECT st.*,o.created_at AS order_created_at FROM seller_settlements st JOIN orders o ON o.id=st.order_id WHERE st.seller_id=? ORDER BY st.available_at DESC LIMIT 200").bind(auth.user.id).all(),
      env.DB.prepare("SELECT id,amount_minor,currency,status,reference,admin_note,failure_message,requested_at,processed_at,updated_at FROM seller_payout_requests WHERE seller_id=? ORDER BY requested_at DESC LIMIT 50").bind(auth.user.id).all(),
      env.DB.prepare("SELECT COALESCE(SUM(CASE WHEN status='available' THEN net_amount_minor ELSE 0 END),0) AS available,COALESCE(SUM(CASE WHEN status='payout_pending' THEN net_amount_minor ELSE 0 END),0) AS pending,COALESCE(SUM(CASE WHEN status='paid' THEN net_amount_minor ELSE 0 END),0) AS paid FROM seller_settlements WHERE seller_id=?").bind(auth.user.id).first()
    ]);
    return response(request, env, {
      account: account ? { bankCode: account.bank_code, bankName: account.bank_name, accountName: account.account_name, maskedAccountNumber: account.masked_account_number, currency: account.currency, status: account.status, verifiedAt: account.verified_at } : null,
      settlements: settlements.results,
      payoutRequests: requests.results,
      totals: { availableMinor: Number(totals?.available || 0), pendingMinor: Number(totals?.pending || 0), paidMinor: Number(totals?.paid || 0) }
    });
  }

  if (path === "/api/seller/payout-requests" && request.method === "POST") {
    const auth = await requireUser(request, env); if (auth.error) return auth.error;
    if (auth.user.role !== "seller" || auth.user.seller_verification_status !== "approved") return fail("Only approved sellers can request payouts.", 403);
    const account = await env.DB.prepare("SELECT recipient_code FROM seller_payout_accounts WHERE seller_id=? AND status='active'").bind(auth.user.id).first();
    if (!account) return fail("Add and verify your bank payout account first.", 409);
    await syncSellerSettlements(env, auth.user.id);
    const total = await env.DB.prepare(`
      SELECT COALESCE(SUM(st.net_amount_minor),0) AS amount
      FROM seller_settlements st JOIN orders o ON o.id=st.order_id
      JOIN order_payments p ON p.reference=json_extract(o.delivery_details_json,'$.paymentReference') AND p.status='success'
      WHERE st.seller_id=? AND st.status='available'
        AND o.transaction_model='dias' AND o.status='completed'
        AND o.fulfillment_status IN ('delivered','collected')
        AND o.inspection_deadline IS NOT NULL AND o.inspection_deadline<=?
        AND NOT EXISTS (SELECT 1 FROM order_disputes d WHERE d.order_id=o.id AND d.status IN ('pending','reviewing','resolved_buyer'))
        AND NOT EXISTS (SELECT 1 FROM order_refunds r WHERE r.order_id=o.id AND r.status IN ('pending','processing','processed','needs-attention'))
    `).bind(auth.user.id, nowIso()).first();
    const amount = Number(total?.amount || 0);
    if (!Number.isSafeInteger(amount) || amount < 10000) return fail("Your available balance has not reached the minimum payout of ₦100.");
    const active = await env.DB.prepare("SELECT id FROM seller_payout_requests WHERE seller_id=? AND status IN ('pending','processing','otp')").bind(auth.user.id).first();
    if (active) return fail("You already have a payout request being processed.", 409);
    const id = uuid(), reference = "diaspayout-" + id.replace(/-/g, "");
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO seller_payout_requests (id,seller_id,amount_minor,currency,status,reference,recipient_code) VALUES (?,?,?,'NGN','pending',?,?)")
          .bind(id, auth.user.id, amount, reference, account.recipient_code),
        env.DB.prepare(`
          UPDATE seller_settlements SET status='payout_pending',payout_request_id=?
          WHERE seller_id=? AND status='available'
            AND EXISTS (
              SELECT 1 FROM orders o JOIN order_payments p
                ON p.reference=json_extract(o.delivery_details_json,'$.paymentReference') AND p.status='success'
              WHERE o.id=seller_settlements.order_id
                AND o.transaction_model='dias' AND o.status='completed'
                AND o.fulfillment_status IN ('delivered','collected')
                AND o.inspection_deadline IS NOT NULL AND o.inspection_deadline<=?
                AND NOT EXISTS (SELECT 1 FROM order_disputes d WHERE d.order_id=o.id AND d.status IN ('pending','reviewing','resolved_buyer'))
                AND NOT EXISTS (SELECT 1 FROM order_refunds r WHERE r.order_id=o.id AND r.status IN ('pending','processing','processed','needs-attention'))
            )
        `).bind(id, auth.user.id, nowIso())
      ]);
      const reserved = await env.DB.prepare("SELECT COALESCE(SUM(net_amount_minor),0) AS amount FROM seller_settlements WHERE payout_request_id=? AND status='payout_pending'").bind(id).first();
      if (Number(reserved?.amount || 0) !== amount) {
        await env.DB.batch([
          env.DB.prepare("UPDATE seller_settlements SET status='available',payout_request_id=NULL WHERE payout_request_id=? AND status='payout_pending'").bind(id),
          env.DB.prepare("DELETE FROM seller_payout_requests WHERE id=? AND status='pending'").bind(id)
        ]);
        return fail("Some orders became ineligible while the payout was being reserved. Refresh your balance and try again.", 409);
      }
    } catch (_) { return fail("A payout request is already open or the available balance changed. Refresh and try again.", 409); }
    await notifyAdmins(env, "seller_payout", "Seller payout awaiting approval", "A seller has requested a payout of ₦" + (amount / 100).toLocaleString("en-NG"), { payoutRequestId: id });
    await audit(env, auth.user.id, "seller.payout.requested", "seller_payout", id, { amountMinor: amount });
    return response(request, env, { ok: true, id, reference, amountMinor: amount, status: "pending" }, 201);
  }

  if (path === "/api/admin/seller-payouts" && request.method === "GET") {
    const admin = await requireAdmin(request, env); if (admin.error) return admin.error;
    const status = String(url.searchParams.get("status") || "all");
    const rows = await env.DB.prepare(`
      SELECT r.*,u.email AS seller_email,u.display_name AS seller_name,a.bank_name,a.account_name,a.masked_account_number
      FROM seller_payout_requests r JOIN users u ON u.id=r.seller_id
      LEFT JOIN seller_payout_accounts a ON a.seller_id=r.seller_id
      WHERE (?='all' OR r.status=?) ORDER BY r.requested_at DESC LIMIT 200
    `).bind(status, status).all();
    return response(request, env, { payouts: rows.results });
  }

  const adminPayout = path.match(/^\/api\/admin\/seller-payouts\/([a-f0-9-]+)\/(approve|reject|finalize|verify)$/i);
  if (adminPayout && request.method === "POST") {
    const admin = await requireAdmin(request, env); if (admin.error) return admin.error;
    const body = await parseJson(request);
    const payout = await env.DB.prepare("SELECT * FROM seller_payout_requests WHERE id=?").bind(adminPayout[1]).first();
    if (!payout) return fail("Payout request not found.", 404);
    const action = adminPayout[2].toLowerCase();
    if (action === "reject") {
      if (payout.status !== "pending") return fail("Only pending payout requests can be rejected.", 409);
      await env.DB.batch([
        env.DB.prepare("UPDATE seller_payout_requests SET status='rejected',admin_note=?,reviewed_by=?,reviewed_at=?,updated_at=? WHERE id=? AND status='pending'")
          .bind(String(body.note || "").slice(0,1000), admin.user.id, nowIso(), nowIso(), payout.id),
        env.DB.prepare("UPDATE seller_settlements SET status='available',payout_request_id=NULL WHERE payout_request_id=? AND status='payout_pending'").bind(payout.id)
      ]);
      await createNotification(env, payout.seller_id, "payment", "Payout request declined", String(body.note || "Your payout request was declined by Dias Support."), { payoutRequestId: payout.id });
      await audit(env, admin.user.id, "seller.payout.rejected", "seller_payout", payout.id);
      return response(request, env, { ok: true, status: "rejected" });
    }
    if (!env.PAYSTACK_SECRET_KEY) return fail("Paystack transfers are not configured.", 503);
    if (action === "approve" && env.PAYSTACK_TRANSFER_ENABLED !== "true") return fail("Paystack transfers are not enabled. Configure and test seller disbursements before approving payouts.", 503);
    if (action === "approve") {
      if (payout.status !== "pending") return fail("This payout request has already been reviewed.", 409);
      const claim = await env.DB.prepare("UPDATE seller_payout_requests SET status='processing',reviewed_by=?,reviewed_at=?,updated_at=? WHERE id=? AND status='pending'")
        .bind(admin.user.id, nowIso(), nowIso(), payout.id).run();
      if (Number(claim.meta?.changes || 0) !== 1) return fail("This payout request is already being processed.", 409);
      const transfer = await fetch("https://api.paystack.co/transfer", {
        method: "POST", headers: { "Authorization": "Bearer " + env.PAYSTACK_SECRET_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ source: "balance", amount: Number(payout.amount_minor), recipient: payout.recipient_code, reference: payout.reference, currency: "NGN", reason: "Dias seller settlement " + payout.id })
      });
      const payload = await transfer.json().catch(() => ({}));
      if (!transfer.ok || payload.status !== true || !payload.data) {
        const message = String(payload.message || "Paystack transfer could not be initiated.").slice(0,1000);
        await env.DB.batch([
          env.DB.prepare("UPDATE seller_payout_requests SET status='failed',failure_message=?,updated_at=? WHERE id=?")
            .bind(message, nowIso(), payout.id),
          env.DB.prepare("UPDATE seller_settlements SET status='available',payout_request_id=NULL WHERE payout_request_id=? AND status='payout_pending'").bind(payout.id)
        ]);
        return fail(message, 502);
      }
      const transferData = payload.data;
      const status = String(transferData.status || "pending").toLowerCase();
      // Keep the request non-final until settlePayoutStatus reconciles its ledger.
      const requestedStatus = status === "otp" ? "otp" : "processing";
      await env.DB.prepare("UPDATE seller_payout_requests SET status=CASE WHEN status IN ('success','failed','reversed') THEN status ELSE ? END,transfer_code=COALESCE(NULLIF(? ,''),transfer_code),paystack_transfer_id=COALESCE(NULLIF(? ,''),paystack_transfer_id),updated_at=? WHERE id=?")
        .bind(requestedStatus, String(transferData.transfer_code || ""), String(transferData.id || ""), nowIso(), payout.id).run();
      if (status === "success") await settlePayoutStatus(env, payout, "success", transferData);
      const latest = await env.DB.prepare("SELECT status FROM seller_payout_requests WHERE id=?").bind(payout.id).first();
      await audit(env, admin.user.id, "seller.payout.approved", "seller_payout", payout.id, { paystackStatus: status });
      if (latest?.status === "otp") await createNotification(env, payout.seller_id, "payment", "Payout awaiting Paystack OTP", "Dias initiated your payout; the Paystack account owner must complete the OTP approval.", { payoutRequestId: payout.id, reference: payout.reference });
      else if (latest?.status === "processing") await createNotification(env, payout.seller_id, "payment", "Payout initiated", "Dias approved your payout and Paystack is processing the transfer.", { payoutRequestId: payout.id, reference: payout.reference });
      return response(request, env, { ok: true, status: latest?.status || requestedStatus });
    }
    if (action === "verify") {
      if (!["processing","otp"].includes(payout.status)) return fail("Only an active Paystack transfer can be checked.", 409);
      const checked = await fetch("https://api.paystack.co/transfer/verify/" + encodeURIComponent(payout.reference), {
        headers: { "Authorization": "Bearer " + env.PAYSTACK_SECRET_KEY }
      });
      const checkedPayload = await checked.json().catch(() => ({}));
      if (!checked.ok || checkedPayload.status !== true || !checkedPayload.data) return fail(checkedPayload.message || "Paystack could not verify this transfer.", 502);
      const transferData = checkedPayload.data;
      const transferStatus = String(transferData.status || "").toLowerCase();
      if (["success","failed","reversed"].includes(transferStatus)) {
        await settlePayoutStatus(env, payout, transferStatus, transferData);
      } else if (transferStatus === "otp") {
        await env.DB.prepare("UPDATE seller_payout_requests SET status='otp',transfer_code=COALESCE(NULLIF(? ,''),transfer_code),updated_at=? WHERE id=?")
          .bind(String(transferData.transfer_code || ""), nowIso(), payout.id).run();
      }
      await audit(env, admin.user.id, "seller.payout.verified", "seller_payout", payout.id, { paystackStatus: transferStatus });
      return response(request, env, { ok: true, status: transferStatus || payout.status });
    }
    if (action === "finalize") {
      if (payout.status !== "otp" || !payout.transfer_code) return fail("This payout is not waiting for OTP approval.", 409);
      const otp = String(body.otp || "").trim();
      if (!/^\d{4,8}$/.test(otp)) return fail("Enter the Paystack transfer OTP.");
      const finalized = await fetch("https://api.paystack.co/transfer/finalize_transfer", {
        method: "POST", headers: { "Authorization": "Bearer " + env.PAYSTACK_SECRET_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ transfer_code: payout.transfer_code, otp })
      });
      const payload = await finalized.json().catch(() => ({}));
      if (!finalized.ok || payload.status !== true || !payload.data) return fail(payload.message || "Paystack could not finalize this transfer.", 502);
      const transferData = payload.data;
      const status = String(transferData.status || "pending").toLowerCase();
      await env.DB.prepare("UPDATE seller_payout_requests SET status=CASE WHEN status IN ('success','failed','reversed') THEN status ELSE ? END,paystack_transfer_id=COALESCE(NULLIF(? ,''),paystack_transfer_id),updated_at=? WHERE id=?")
        .bind("processing", String(transferData.id || ""), nowIso(), payout.id).run();
      if (status === "success") await settlePayoutStatus(env, payout, "success", transferData);
      await audit(env, admin.user.id, "seller.payout.otp_finalized", "seller_payout", payout.id);
      return response(request, env, { ok: true, status: status === "success" ? "success" : "processing" });
    }
    return fail("Unsupported payout action.");
  }

  if(path==="/api/marketplace/config" && request.method==="GET"){
    const rows=await env.DB.prepare("SELECT key,value_json FROM settings WHERE key IN ('seller_plans','promotion_packages','dias_deal_fees')").all();
    const saved=Object.fromEntries(rows.results.map(row=>[row.key,JSON.parse(row.value_json)]));
    const user=await currentUser(request,env);
    const campaigns=user?.role==="admin"
      ? await env.DB.prepare("SELECT * FROM ad_campaigns ORDER BY created_at DESC LIMIT 100").all()
      : await env.DB.prepare("SELECT * FROM ad_campaigns WHERE status='active' AND start_date<=? AND end_date>=? ORDER BY created_at DESC LIMIT 50").bind(new Date().toISOString().slice(0,10),new Date().toISOString().slice(0,10)).all();
    const diasDealRevenue=user?.role==="admin"
      ? await env.DB.prepare("SELECT COALESCE((SELECT SUM(service_fee_minor) FROM order_payments WHERE status='success'),0)-COALESCE((SELECT SUM(o.buyer_service_fee_minor) FROM order_refunds r JOIN orders o ON o.id=r.order_id WHERE r.status='processed'),0) AS service_fee_minor,(SELECT COUNT(*) FROM order_payments WHERE status='success') AS paid_checkouts").first()
      : null;
    return response(request,env,{
      sellerPlans:saved.seller_plans||null,
      promotionPackages:saved.promotion_packages||null,
      diasDealFees:saved.dias_deal_fees||{buyerFeePercent:0,buyerFeeFixedMinor:0},
      diasDealRevenue:diasDealRevenue?{serviceFeeMinor:Number(diasDealRevenue.service_fee_minor||0),paidCheckouts:Number(diasDealRevenue.paid_checkouts||0)}:null,
      adCampaigns:campaigns.results.map(row=>({
        id:row.id,title:row.title,advertiserName:row.advertiser_name,imageUrl:row.image_url,targetUrl:row.target_url,
        placement:row.placement,startDate:row.start_date,endDate:row.end_date,status:row.status,
        impressions:Number(row.impressions||0),clicks:Number(row.clicks||0)
      }))
    });
  }

  if(path==="/api/admin/marketplace/config" && request.method==="PUT"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const body=await parseJson(request), statements=[];
    if("sellerPlans" in body){
      if(!Array.isArray(body.sellerPlans)||body.sellerPlans.length>20)return fail("Invalid seller plan configuration.");
      for(const plan of body.sellerPlans){
        if(!plan.id||!plan.name||!Number.isFinite(Number(plan.priceMonthly))||Number(plan.priceMonthly)<0||!Number.isInteger(Number(plan.listingLimit))||Number(plan.listingLimit)<1||!Number.isInteger(Number(plan.monthlyBoosts))||Number(plan.monthlyBoosts)<0||!Array.isArray(plan.features))return fail("A seller plan contains invalid values.");
      }
      statements.push(env.DB.prepare("INSERT INTO settings (key,value_json,updated_by,updated_at) VALUES ('seller_plans',?,?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_by=excluded.updated_by,updated_at=excluded.updated_at")
        .bind(JSON.stringify(body.sellerPlans),admin.user.id,nowIso()));
    }
    if("promotionPackages" in body){
      if(!Array.isArray(body.promotionPackages)||body.promotionPackages.length>30)return fail("Invalid promotion package configuration.");
      for(const pkg of body.promotionPackages){
        if(!pkg.id||!pkg.title||!Number.isFinite(Number(pkg.price))||Number(pkg.price)<0||!Number.isInteger(Number(pkg.durationDays))||Number(pkg.durationDays)<1||!Array.isArray(pkg.features))return fail("A promotion package contains invalid values.");
      }
      statements.push(env.DB.prepare("INSERT INTO settings (key,value_json,updated_by,updated_at) VALUES ('promotion_packages',?,?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_by=excluded.updated_by,updated_at=excluded.updated_at")
        .bind(JSON.stringify(body.promotionPackages),admin.user.id,nowIso()));
    }
    if("diasDealFees" in body){
      const fees=body.diasDealFees||{};
      const buyerFeePercent=Number(fees.buyerFeePercent);
      const buyerFeeFixedMinor=Number(fees.buyerFeeFixedMinor);
      if(!Number.isFinite(buyerFeePercent)||buyerFeePercent<0||buyerFeePercent>20||
         !Number.isSafeInteger(buyerFeeFixedMinor)||buyerFeeFixedMinor<0||buyerFeeFixedMinor>1000000)
        return fail("Dias Deal fee settings are invalid. Percentage must be 0–20 and fixed fee cannot exceed ₦10,000.");
      statements.push(env.DB.prepare("INSERT INTO settings (key,value_json,updated_by,updated_at) VALUES ('dias_deal_fees',?,?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_by=excluded.updated_by,updated_at=excluded.updated_at")
        .bind(JSON.stringify({buyerFeePercent,buyerFeeFixedMinor}),admin.user.id,nowIso()));
    }
    if(!statements.length)return fail("No marketplace settings were provided.");
    await env.DB.batch(statements);
    await audit(env,admin.user.id,"marketplace.config.updated","settings","marketplace",{
      sellerPlans:"sellerPlans" in body,promotionPackages:"promotionPackages" in body
    });
    return response(request,env,{ok:true});
  }

  if(path==="/api/admin/ad-campaigns" && request.method==="PUT"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const body=await parseJson(request), campaigns=body.campaigns;
    if(!Array.isArray(campaigns)||campaigns.length>100)return fail("Provide up to 100 ad campaigns.");
    const allowedPlacements=["homepage_banner","category_banner","search_sponsor","detail_sponsor"];
    const allowedStatuses=["active","paused","scheduled","ended"];
    const statements=[];
    for(const campaign of campaigns){
      const id=String(campaign.id||"").slice(0,80),title=String(campaign.title||"").trim(),advertiser=String(campaign.advertiserName||"").trim();
      const imageUrl=String(campaign.imageUrl||""),targetUrl=String(campaign.targetUrl||"");
      const placement=String(campaign.placement||"homepage_banner"),status=String(campaign.status||"paused");
      const startDate=String(campaign.startDate||""),endDate=String(campaign.endDate||"");
      if(!id||!title||title.length>160||!advertiser||advertiser.length>160||!allowedPlacements.includes(placement)||!allowedStatuses.includes(status)||!/^\d{4}-\d{2}-\d{2}$/.test(startDate)||!/^\d{4}-\d{2}-\d{2}$/.test(endDate)||endDate<startDate)return fail("An ad campaign contains invalid details.");
      for(const candidate of [imageUrl,targetUrl])if(candidate){try{if(new URL(candidate).protocol!=="https:")return fail("Ad campaign links must use HTTPS.");}catch{return fail("Enter valid HTTPS links for ad campaign media and destination.");}}
      statements.push(env.DB.prepare("INSERT INTO ad_campaigns (id,title,advertiser_name,image_url,target_url,placement,start_date,end_date,status,created_by) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,advertiser_name=excluded.advertiser_name,image_url=excluded.image_url,target_url=excluded.target_url,placement=excluded.placement,start_date=excluded.start_date,end_date=excluded.end_date,status=excluded.status,updated_at=?")
        .bind(id,title,advertiser,imageUrl,targetUrl,placement,startDate,endDate,status,admin.user.id,nowIso()));
    }
    if(statements.length)await env.DB.batch(statements);
    await audit(env,admin.user.id,"ad_campaigns.saved","ad_campaigns","all",{count:campaigns.length});
    return response(request,env,{ok:true});
  }

  const adEvent=path.match(/^\/api\/ad-campaigns\/([A-Za-z0-9_-]+)\/(impression|click)$/);
  if(adEvent && request.method==="POST"){
    const column=adEvent[2]==="click"?"clicks":"impressions";
    const result=await env.DB.prepare(`UPDATE ad_campaigns SET ${column}=${column}+1,updated_at=? WHERE id=? AND status='active' AND start_date<=? AND end_date>=?`)
      .bind(nowIso(),adEvent[1],new Date().toISOString().slice(0,10),new Date().toISOString().slice(0,10)).run();
    if(!(result.meta?.changes>0))return fail("This campaign is not currently active.",404);
    return response(request,env,{ok:true});
  }

  // Persistent professional directory: public visitors see approved profiles only.
  if (path === "/api/professionals" && request.method === "GET") {
    const viewer = await currentUser(request, env);
    const rows = viewer?.role === "admin"
      ? await env.DB.prepare("SELECT p.*,u.photo_url AS account_photo,u.email FROM professional_profiles p JOIN users u ON u.id=p.user_id ORDER BY CASE p.status WHEN 'pending_review' THEN 0 WHEN 'rejected' THEN 1 ELSE 2 END,p.updated_at DESC LIMIT 300").all()
      : await env.DB.prepare("SELECT p.*,u.photo_url AS account_photo FROM professional_profiles p JOIN users u ON u.id=p.user_id WHERE p.status='approved' OR p.user_id=? ORDER BY p.updated_at DESC LIMIT 300").bind(viewer?.id || "").all();
    const ids = rows.results.map(row => row.id);
    const placeholders = ids.map(() => "?").join(",");
    const projects = ids.length
      ? await env.DB.prepare("SELECT * FROM professional_portfolio_projects WHERE profile_id IN (" + placeholders + ") ORDER BY sort_order,created_at").bind(...ids).all()
      : { results: [] };
    const grouped = new Map();
    for (const project of projects.results) {
      const list = grouped.get(project.profile_id) || [];
      let images = [];
      try { images = JSON.parse(project.image_urls_json || "[]"); } catch {}
      list.push({ id: project.id, title: project.title, description: project.description, images });
      grouped.set(project.profile_id, list);
    }
    return response(request, env, { profiles: rows.results.map(row => ({
      id: row.id, userId: row.user_id, name: row.display_name, profession: row.profession,
      categoryId: row.category_id, bio: row.bio, phone: row.contact_phone, whatsapp: row.whatsapp,
      linkedinUrl: row.linkedin_url, avatar: row.avatar_url || row.account_photo || "",
      countryCode: row.country_code, city: row.city, yearsExperience: row.years_experience,
      status: row.status, isVerified: row.status === "approved",
      adminNote: viewer?.role === "admin" || viewer?.id === row.user_id ? row.admin_note : null,
      rating: 0, completedJobs: 0, projects: grouped.get(row.id) || [],
      portfolioImages: (grouped.get(row.id) || []).flatMap(project => project.images),
      createdAt: row.created_at, updatedAt: row.updated_at
    })) });
  }

  if (path === "/api/professionals" && request.method === "POST") {
    const auth = await requireUser(request, env); if (auth.error) return auth.error;
    const body = await parseJson(request);
    const name = String(body.name || "").trim();
    const profession = String(body.profession || "").trim();
    const categoryId = String(body.categoryId || "").trim();
    const bio = String(body.bio || "").trim();
    const phone = String(body.phone || "").trim();
    const whatsapp = String(body.whatsapp || phone).replace(/[^0-9+]/g, "");
    const city = String(body.city || auth.user.city || "").trim();
    const countryCode = String(body.countryCode || auth.user.country_code || "NG").trim().toUpperCase();
    const linkedinUrl = String(body.linkedinUrl || "").trim();
    const avatarUrl = String(body.avatar || auth.user.photo_url || "").trim();
    const yearsExperience = String(body.yearsExperience || "").trim();
    if (!name || name.length > 120 || !profession || profession.length > 120 || !categoryId || categoryId.length > 80)
      return fail("Enter a valid professional name, profession and category.");
    if (bio.length > 3000 || phone.length > 40 || city.length > 100 || yearsExperience.length > 80)
      return fail("One or more professional profile fields are too long.");
    if (linkedinUrl) {
      try { const link = new URL(linkedinUrl); if (link.protocol !== "https:" || !/(^|\.)linkedin\.com$/i.test(link.hostname)) throw new Error(); }
      catch { return fail("Enter a valid HTTPS LinkedIn profile URL."); }
    }
    if (avatarUrl && !/^https:\/\//i.test(avatarUrl)) return fail("Profile image must use a secure HTTPS URL.");
    const projects = Array.isArray(body.projects) ? body.projects.slice(0, 12) : [];
    for (const project of projects) {
      if (!String(project.title || "").trim() || String(project.title).length > 120 || String(project.description || "").length > 1000)
        return fail("Each portfolio project needs a short title and a description under 1,000 characters.");
      const images = Array.isArray(project.images) ? project.images.slice(0, 6) : [];
      if (!images.length || images.some(value => typeof value !== "string" || !/^https:\/\//i.test(value)))
        return fail("Each portfolio project needs at least one secure HTTPS image.");
    }
    const existing = await env.DB.prepare("SELECT id FROM professional_profiles WHERE user_id=?").bind(auth.user.id).first();
    const id = existing?.id || uuid();
    const stamp = nowIso();
    await env.DB.prepare("INSERT INTO professional_profiles (id,user_id,display_name,profession,category_id,bio,contact_phone,whatsapp,linkedin_url,avatar_url,country_code,city,years_experience,status,admin_note,verified_at,verified_by,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'pending_review',NULL,NULL,NULL,?) ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,profession=excluded.profession,category_id=excluded.category_id,bio=excluded.bio,contact_phone=excluded.contact_phone,whatsapp=excluded.whatsapp,linkedin_url=excluded.linkedin_url,avatar_url=excluded.avatar_url,country_code=excluded.country_code,city=excluded.city,years_experience=excluded.years_experience,status='pending_review',admin_note=NULL,verified_at=NULL,verified_by=NULL,updated_at=excluded.updated_at")
      .bind(id,auth.user.id,name,profession,categoryId,bio,phone,whatsapp,linkedinUrl || null,avatarUrl,countryCode,city,yearsExperience,stamp).run();
    await env.DB.prepare("DELETE FROM professional_portfolio_projects WHERE profile_id=?").bind(id).run();
    if (projects.length) {
      await env.DB.batch(projects.map((project,index) => env.DB.prepare("INSERT INTO professional_portfolio_projects (id,profile_id,title,description,image_urls_json,sort_order) VALUES (?,?,?,?,?,?)")
        .bind(uuid(),id,String(project.title).trim(),String(project.description || "").trim(),JSON.stringify(project.images.slice(0,6)),index)));
    }
    await notifyAdmins(env,"professional","New professional profile submitted",name,{profileId:id,userId:auth.user.id});
    await audit(env,auth.user.id,existing ? "professional.profile.resubmitted" : "professional.profile.submitted","professional_profile",id);
    return response(request,env,{ok:true,id,status:"pending_review"},existing ? 200 : 201);
  }

  const professionalReview = path.match(/^\/api\/admin\/professionals\/([a-f0-9-]+)$/i);
  if (professionalReview && request.method === "PATCH") {
    const admin = await requireAdmin(request,env); if (admin.error) return admin.error;
    const body = await parseJson(request), status = String(body.status || "");
    if (!["approved","rejected"].includes(status)) return fail("Choose approved or rejected.");
    const profile = await env.DB.prepare("SELECT * FROM professional_profiles WHERE id=?").bind(professionalReview[1]).first();
    if (!profile) return fail("Professional profile not found.",404);
    const note = String(body.adminNote || "").trim().slice(0,1000);
    await env.DB.prepare("UPDATE professional_profiles SET status=?,admin_note=?,verified_at=?,verified_by=?,updated_at=? WHERE id=?")
      .bind(status,note || null,status === "approved" ? nowIso() : null,status === "approved" ? admin.user.id : null,nowIso(),profile.id).run();
    await createNotification(env,profile.user_id,"verification",status === "approved" ? "Professional profile approved" : "Professional profile needs changes",
      status === "approved" ? "Your professional profile is now visible in the Dias directory." : (note || "Please update your professional profile before resubmitting."),
      {profileId:profile.id,status});
    await audit(env,admin.user.id,"professional.profile."+status,"professional_profile",profile.id,{adminNote:note});
    return response(request,env,{ok:true,status});
  }

  const professionalDelete = path.match(/^\/api\/professionals\/([a-f0-9-]+)$/i);
  if (professionalDelete && request.method === "DELETE") {
    const auth = await requireUser(request,env); if (auth.error) return auth.error;
    const profile = await env.DB.prepare("SELECT id,user_id FROM professional_profiles WHERE id=?").bind(professionalDelete[1]).first();
    if (!profile) return fail("Professional profile not found.",404);
    if (profile.user_id !== auth.user.id && auth.user.role !== "admin") return fail("You can only remove your own professional profile.",403);
    await env.DB.prepare("DELETE FROM professional_profiles WHERE id=?").bind(profile.id).run();
    await audit(env,auth.user.id,"professional.profile.deleted","professional_profile",profile.id);
    return response(request,env,{ok:true});
  }

  if (path === "/api/profile" && request.method === "GET") {
    const auth = await requireUser(request,env); if(auth.error)return auth.error;
    return response(request,env,{user:{...publicUser(auth.user),address:auth.user.address}});
  }
  if (path === "/api/profile" && request.method === "PATCH") {
    const auth = await requireUser(request,env); if(auth.error)return auth.error;
    const body=await parseJson(request);
    if(body.photoURL){
      const mediaBase=String(env.PUBLIC_MEDIA_BASE_URL||"").replace(/\/$/,"");
      const photo=String(body.photoURL);
      if(!mediaBase || !photo.startsWith(mediaBase+"/"))return fail("Profile photos must be uploaded to Dias media storage.",403);
      const photoKey=decodeURIComponent(new URL(photo).pathname.replace(/^\//,""));
      if(!photoKey.startsWith(auth.user.id+"/profile/"))return fail("The profile photo does not belong to your account.",403);
      const object=await env.PUBLIC_MEDIA.head(photoKey);
      if(!object || object.customMetadata?.ownerId!==auth.user.id)return fail("The profile photo could not be verified.",403);
    }
    const allowed=["displayName","phone","photoURL","countryCode","city","address","bio","profession"];
    const columns={displayName:"display_name",phone:"phone",photoURL:"photo_url",countryCode:"country_code",city:"city",address:"address",bio:"bio",profession:"profession"};
    const fields=[],values=[];
    for(const key of allowed) if(key in body) {
      const value=String(body[key] ?? "").trim();
      if(value.length>500) return fail("One of the profile fields is too long.");
      fields.push(columns[key]+"=?"); values.push(value);
    }
    if(fields.length) {
      fields.push("updated_at=?"); values.push(nowIso(),auth.user.id);
      await env.DB.prepare(`UPDATE users SET ${fields.join(",")} WHERE id=?`).bind(...values).run();
    }
    const user=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(auth.user.id).first();
    return response(request,env,{user:{...publicUser(user),address:user.address}});
  }

  if (path === "/api/conversations" && request.method === "GET") {
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const rows=await env.DB.prepare(`SELECT c.*,l.title AS listing_title,l.price_minor,l.currency,l.id AS listing_id,
      (SELECT public_url FROM listing_images WHERE listing_id=l.id ORDER BY sort_order LIMIT 1) AS product_image,
      b.display_name AS buyer_name,b.photo_url AS buyer_photo,s.display_name AS seller_name,s.photo_url AS seller_photo
      FROM conversations c JOIN listings l ON l.id=c.listing_id JOIN users b ON b.id=c.buyer_id JOIN users s ON s.id=c.seller_id
      WHERE c.buyer_id=? OR c.seller_id=? ORDER BY c.updated_at DESC LIMIT 100`).bind(auth.user.id,auth.user.id).all();
    return response(request,env,{conversations:rows.results.map(c=>({
      id:c.id,participantUids:[c.buyer_id,c.seller_id],buyerUid:c.buyer_id,sellerUid:c.seller_id,
      productId:c.listing_id,productTitle:c.listing_title,productPrice:c.price_minor/100,
      productImage:c.product_image||"",buyerName:c.buyer_name,buyerPhoto:c.buyer_photo||"",sellerName:c.seller_name,sellerPhoto:c.seller_photo||"",
      lastMessage:c.last_message,updatedAt:c.updated_at,
      unreadCountByUid:{[c.buyer_id]:c.buyer_unread,[c.seller_id]:c.seller_unread}
    }))});
  }
  if (path === "/api/conversations" && request.method === "POST") {
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    if(!auth.user.profile_completed)return fail("Complete your Dias profile before messaging sellers.",403);
    const body=await parseJson(request), listingId=String(body.listingId||"");
    const listing=await env.DB.prepare("SELECT id,owner_id,status FROM listings WHERE id=?").bind(listingId).first();
    if(!listing||listing.status!=="approved")return fail("This listing is no longer available.",404);
    if(listing.owner_id===auth.user.id)return fail("You cannot message yourself about your own listing.");
    const id=uuid();
    await env.DB.prepare("INSERT OR IGNORE INTO conversations (id,listing_id,buyer_id,seller_id) VALUES (?,?,?,?)")
      .bind(id,listingId,auth.user.id,listing.owner_id).run();
    const saved=await env.DB.prepare("SELECT id FROM conversations WHERE listing_id=? AND buyer_id=?").bind(listingId,auth.user.id).first();
    return response(request,env,{id:saved.id},201);
  }
  const conversationMatch=path.match(/^\/api\/conversations\/([a-f0-9-]+)(?:\/(messages|read))?$/i);
  if(conversationMatch){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const conversationId=conversationMatch[1], action=conversationMatch[2]||"";
    const conversation=await env.DB.prepare("SELECT * FROM conversations WHERE id=? AND (buyer_id=? OR seller_id=?)")
      .bind(conversationId,auth.user.id,auth.user.id).first();
    if(!conversation)return fail("Conversation not found.",404);
    if(action==="messages" && request.method==="GET"){
      const rows=await env.DB.prepare("SELECT id,sender_id,body,read_at,created_at FROM messages WHERE conversation_id=? ORDER BY created_at ASC LIMIT 500").bind(conversationId).all();
      return response(request,env,{messages:rows.results.map(m=>({id:m.id,senderUid:m.sender_id,text:m.body,createdAt:m.created_at}))});
    }
    if(action==="messages" && request.method==="POST"){
      const body=await parseJson(request), text=String(body.text||"").trim();
      if(!text||text.length>4000)return fail("Messages must contain between 1 and 4,000 characters.");
      const recipient=conversation.buyer_id===auth.user.id?conversation.seller_id:conversation.buyer_id;
      const unreadColumn=conversation.buyer_id===auth.user.id?"seller_unread":"buyer_unread";
      const messageId=uuid(), notificationId=uuid(), stamp=nowIso();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO messages (id,conversation_id,sender_id,body) VALUES (?,?,?,?)").bind(messageId,conversationId,auth.user.id,text),
        env.DB.prepare(`UPDATE conversations SET last_message=?,last_message_at=?,updated_at=?,${unreadColumn}=${unreadColumn}+1 WHERE id=?`).bind(text,stamp,stamp,conversationId),
        env.DB.prepare("INSERT INTO notifications (id,user_id,type,title,body,data_json) VALUES (?,?,?,?,?,?)")
          .bind(notificationId,recipient,"message","New message",text.slice(0,180),JSON.stringify({conversationId}))
      ]);
      return response(request,env,{id:messageId,senderUid:auth.user.id,text,createdAt:stamp},201);
    }
    if(action==="read" && request.method==="POST"){
      const column=conversation.buyer_id===auth.user.id?"buyer_unread":"seller_unread";
      if(Number(conversation[column]||0)>0){
        await env.DB.batch([
          env.DB.prepare(`UPDATE conversations SET ${column}=0 WHERE id=?`).bind(conversationId),
          env.DB.prepare("UPDATE messages SET read_at=? WHERE conversation_id=? AND sender_id<>? AND read_at IS NULL").bind(nowIso(),conversationId,auth.user.id)
        ]);
      }
      return response(request,env,{ok:true});
    }
  }

  if(path==="/api/seller/verification" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const submission=await env.DB.prepare("SELECT id,status,legal_name,phone,country_code,address,city,region,postal_code,location_lat,location_lng,location_accuracy_m,location_captured_at,location_verification_status,profession,id_type,admin_note,created_at,reviewed_at FROM seller_verification_submissions WHERE user_id=? ORDER BY created_at DESC LIMIT 1")
      .bind(auth.user.id).first();
    return response(request,env,{status:auth.user.seller_verification_status||"not_submitted",submission:submission||null});
  }
  if(path==="/api/seller/verification" && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    if(["pending_review","approved"].includes(String(auth.user.seller_verification_status||"")))return fail("Your seller verification is already submitted. Check its status in your account.",409);
    const body=await parseJson(request);
    const fields=["legalName","phone","address","city","region","postalCode","profession","idType","idNumber","documentKey","locationCapturedAt"];
    const idNumberMatchStatus=String(body.idNumberMatchStatus||"");
    if(!["matched","manual_review"].includes(idNumberMatchStatus))return fail("Match your ID number to the uploaded document, or request manual review if the image cannot be read.");
    const latitude=Number(body.locationLatitude),longitude=Number(body.locationLongitude),accuracy=Number(body.locationAccuracyM);
    if(!Number.isFinite(latitude)||latitude < -90||latitude > 90||!Number.isFinite(longitude)||longitude < -180||longitude > 180)return fail("Capture a valid GPS location before submitting your verification.");
    if(!Number.isFinite(accuracy)||accuracy < 0||accuracy > 150)return fail("GPS accuracy is insufficient. Capture your location again in a clearer area.");
    const capturedAt=Date.parse(String(body.locationCapturedAt||""));
    if(!Number.isFinite(capturedAt)||Math.abs(Date.now()-capturedAt)>10*60*1000)return fail("Your GPS location capture has expired. Capture your current location again.");
    if(String(body.postalCode).trim().length>24)return fail("Enter a valid postal or ZIP code.");
    if(fields.some(k=>!String(body[k]||"").trim()))return fail("Complete all seller verification fields and upload your identity document.");
    const key=String(body.documentKey);
    if(!key.startsWith(auth.user.id+"/verification/"))return fail("The identity document does not belong to your account.",403);
    const file=await env.PRIVATE_FILES.head(key);
    if(!file||file.customMetadata?.ownerId!==auth.user.id)return fail("The uploaded identity document could not be verified.",404);
    const id=uuid();
    let photoUrl=null;
    if(body.profileImage){
      const mediaBase=String(env.PUBLIC_MEDIA_BASE_URL||"").replace(/\/$/,"");
      const photo=String(body.profileImage);
      if(!mediaBase || !photo.startsWith(mediaBase+"/"))return fail("The profile photo must be uploaded to Dias media storage.",403);
      const photoKey=decodeURIComponent(new URL(photo).pathname.replace(/^\//,""));
      if(!photoKey.startsWith(auth.user.id+"/profile/"))return fail("The profile photo does not belong to your account.",403);
      photoUrl=photo;
    }
    await env.DB.batch([
      env.DB.prepare("INSERT INTO seller_verification_submissions (id,user_id,legal_name,phone,country_code,address,city,region,postal_code,location_lat,location_lng,location_accuracy_m,location_captured_at,location_verification_status,profession,id_type,id_number,id_number_match_status,document_r2_key,document_url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'pending_review',?,?,?,?,?,?)")
        .bind(id,auth.user.id,String(body.legalName),String(body.phone),String(body.countryCode||"NG"),String(body.address),String(body.city),String(body.region),String(body.postalCode),latitude,longitude,accuracy,new Date(capturedAt).toISOString(),String(body.profession),String(body.idType),String(body.idNumber),idNumberMatchStatus,key,""),
      env.DB.prepare("UPDATE users SET display_name=?,phone=?,country_code=?,city=?,address=?,profession=?,bio=?,photo_url=COALESCE(?,photo_url),profile_completed=1,seller_verification_status='pending_review',updated_at=? WHERE id=?")
        .bind(String(body.legalName),String(body.phone),String(body.countryCode||"NG"),String(body.city),String(body.address),String(body.profession),String(body.bio||""),photoUrl,nowIso(),auth.user.id)
    ]);
    await audit(env,auth.user.id,"seller.verification.submitted","seller_verification",id);
    await notifyAdmins(env,"verification","Seller verification awaiting review",String(body.legalName),{submissionId:id});
    return response(request,env,{id,status:"pending_review"},201);
  }
  if(path==="/api/admin/seller-verifications" && request.method==="GET"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const status=url.searchParams.get("status")||"pending_review";
    const rows=await env.DB.prepare("SELECT v.*,u.email,u.photo_url FROM seller_verification_submissions v JOIN users u ON u.id=v.user_id WHERE v.status=? ORDER BY v.created_at ASC").bind(status,status).all();
    return response(request,env,{submissions:rows.results.map(({document_r2_key,...v})=>({...v,uid:v.user_id,fullName:v.legal_name,submittedAt:v.created_at,hasDocument:!!document_r2_key}))});
  }
  const verificationDocument=path.match(/^\/api\/admin\/seller-verifications\/([a-f0-9-]+)\/document$/i);
  if(verificationDocument && request.method==="GET"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    if(!env.PRIVATE_FILES)return fail("Private document storage is not configured.",503);
    const submission=await env.DB.prepare("SELECT document_r2_key,id_type,legal_name FROM seller_verification_submissions WHERE id=?")
      .bind(verificationDocument[1]).first();
    if(!submission || !submission.document_r2_key)return fail("Verification document not found.",404);
    const object=await env.PRIVATE_FILES.get(submission.document_r2_key);
    if(!object)return fail("Verification document is unavailable.",404);
    const headers=new Headers({
      "Content-Type":object.httpMetadata?.contentType || "application/octet-stream",
      "Content-Disposition":"inline; filename=\"verification-document\"",
      "Cache-Control":"private, no-store, max-age=0",
      "X-Content-Type-Options":"nosniff",
      "Content-Security-Policy":"default-src 'none'; sandbox"
    });
    return new Response(object.body,{status:200,headers});
  }
  const verificationReview=path.match(/^\/api\/admin\/seller-verifications\/([a-f0-9-]+)$/i);
  if(verificationReview && request.method==="PATCH"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const body=await parseJson(request), decision=String(body.status);
    if(!["approved","rejected"].includes(decision))return fail("Choose approved or rejected.");
    const submission=await env.DB.prepare("SELECT * FROM seller_verification_submissions WHERE id=? AND status='pending_review'").bind(verificationReview[1]).first();
    if(!submission)return fail("This verification has already been reviewed or does not exist.",404);
    await env.DB.batch([
      env.DB.prepare("UPDATE seller_verification_submissions SET status=?,admin_note=?,reviewed_by=?,reviewed_at=? WHERE id=?")
        .bind(decision,String(body.adminNote||""),admin.user.id,nowIso(),submission.id),
      env.DB.prepare("UPDATE users SET seller_verification_status=?,role=CASE WHEN ?='approved' THEN 'seller' ELSE role END,profile_completed=CASE WHEN ?='approved' THEN 1 ELSE profile_completed END,updated_at=? WHERE id=?")
        .bind(decision,decision,decision,nowIso(),submission.user_id)
    ]);
    await audit(env,admin.user.id,"seller.verification."+decision,"seller_verification",submission.id);
    await createNotification(env,submission.user_id,"verification",decision==="approved"?"Seller verification approved":"Seller verification update",decision==="approved"?"Your seller account is now approved.":"Your seller verification needs attention.",{submissionId:submission.id});
    return response(request,env,{ok:true});
  }

  if(path==="/api/payment-details" && request.method==="GET"){
    const row=await env.DB.prepare("SELECT value_json FROM settings WHERE key='public_payment_details'").first();
    return response(request,env,{details:row?JSON.parse(row.value_json):null});
  }
  if(path==="/api/payment-requests" && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const body=await parseJson(request);
    const purpose=String(body.purpose||"");
    if(!["seller_subscription","listing_promotion"].includes(purpose))return fail("Invalid payment purpose.");
    const amount=Number(body.amountMinor);
    if(!Number.isSafeInteger(amount)||amount<=0)return fail("Enter a valid payment amount.");
    if(!body.packageId||!body.packageName||!body.senderName||!body.transferDate||!body.bankReference)return fail("Complete the bank transfer details.");
    const receiptKey=body.receiptKey?String(body.receiptKey):null;
    if(receiptKey){
      if(!receiptKey.startsWith(auth.user.id+"/receipt/"))return fail("The receipt does not belong to your account.",403);
      const receipt=await env.PRIVATE_FILES.head(receiptKey);
      if(!receipt || receipt.customMetadata?.ownerId!==auth.user.id || receipt.customMetadata?.purpose!=="receipt")return fail("The uploaded payment receipt could not be verified.",403);
    }
    const id=uuid();
    await env.DB.prepare("INSERT INTO payment_requests (id,user_id,purpose,listing_id,amount_minor,currency,package_id,package_name,sender_name,transfer_date,bank_reference,receipt_r2_key,receipt_url) VALUES (?,?,?,?,?,'NGN',?,?,?,?,?,?,?)")
      .bind(id,auth.user.id,purpose,body.listingId||null,amount,String(body.packageId),String(body.packageName),String(body.senderName),String(body.transferDate),String(body.bankReference),receiptKey,null).run();
    await notifyAdmins(env,"payment","New bank transfer awaiting confirmation",String(body.packageName),{paymentRequestId:id});
    return response(request,env,{id,status:"pending"},201);
  }
  if(path==="/api/payment-requests" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const rows=auth.user.role==="admin" && url.searchParams.get("all")==="1"
      ? await env.DB.prepare("SELECT p.*,u.email FROM payment_requests p JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC LIMIT 200").all()
      : await env.DB.prepare("SELECT * FROM payment_requests WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(auth.user.id).all();
    return response(request,env,{requests:rows.results});
  }
  const paymentReview=path.match(/^\/api\/admin\/payment-requests\/([a-f0-9-]+)\/review$/i);
  if(paymentReview && request.method==="POST"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const body=await parseJson(request), status=String(body.status);
    if(!["approved","rejected"].includes(status))return fail("Choose approved or rejected.");
    const item=await env.DB.prepare("SELECT * FROM payment_requests WHERE id=? AND status='pending'").bind(paymentReview[1]).first();
    if(!item)return fail("This payment request has already been reviewed.",404);
    const statements=[
      env.DB.prepare("UPDATE payment_requests SET status=?,admin_note=?,reviewed_by=?,reviewed_at=? WHERE id=?")
        .bind(status,String(body.adminNote||""),admin.user.id,nowIso(),item.id)
    ];
    if(status==="approved"){
      if(item.purpose==="listing_promotion"){
        const listing=await env.DB.prepare("SELECT owner_id FROM listings WHERE id=?").bind(item.listing_id).first();
        if(!listing||listing.owner_id!==item.user_id)return fail("The listing owner could not be verified.",409);
        const days=Math.min(Math.max(Number(body.durationDays||7),1),90);
        const expires=new Date(Date.now()+days*86400000).toISOString();
        statements.push(env.DB.prepare("UPDATE listings SET is_promoted=1,promotion_type=?,promotion_expires_at=?,updated_at=? WHERE id=?")
          .bind(item.package_name,expires,nowIso(),item.listing_id));
      } else {
        const planId=String(body.planId||"");
        const planName=String(body.planName||item.package_name);
        const boosts=Math.max(0,Math.min(Number(body.boostsRemaining||0),100));
        const limit=Math.max(1,Math.min(Number(body.listingLimit||5),10000));
        const expires=new Date(Date.now()+(body.interval==="annual"?365:30)*86400000).toISOString();
        statements.push(env.DB.prepare("INSERT INTO seller_subscriptions (user_id,plan_id,plan_name,billing_interval,price_paid_minor,currency,listing_limit,status,starts_at,expires_at,boosts_remaining,updated_at) VALUES (?,?,?,?,?,'NGN',?,'active',?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET plan_id=excluded.plan_id,plan_name=excluded.plan_name,billing_interval=excluded.billing_interval,price_paid_minor=excluded.price_paid_minor,currency='NGN',listing_limit=excluded.listing_limit,status='active',starts_at=excluded.starts_at,expires_at=excluded.expires_at,boosts_remaining=excluded.boosts_remaining,updated_at=excluded.updated_at")
          .bind(item.user_id,planId||"seller-plan",planName,body.interval==="annual"?"annual":"monthly",item.amount_minor,limit,nowIso(),expires,boosts,nowIso()));
      }
      statements.push(env.DB.prepare("INSERT OR IGNORE INTO transactions (id,payment_request_id,user_id,amount_minor,currency,purpose,description,confirmed_by) VALUES (?,?,?,?,?,?,?,?)")
        .bind(uuid(),item.id,item.user_id,item.amount_minor,item.currency,item.purpose,item.package_name,admin.user.id));
    }
    await env.DB.batch(statements);
    await audit(env,admin.user.id,"payment."+status,"payment_request",item.id);
    await createNotification(env,item.user_id,"payment",status==="approved"?"Payment confirmed":"Payment request rejected",status==="approved"?"Your payment was confirmed and the service was activated.":"Your payment request was rejected. Check the admin note or contact support.",{paymentRequestId:item.id});
    return response(request,env,{ok:true,status});
  }

  const promoteCredit=path.match(/^\/api\/listings\/([a-f0-9-]+)\/promote-credit$/i);
  if(promoteCredit && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const body=await parseJson(request);
    const days=Math.min(Math.max(Number(body.durationDays||7),1),90);
    const expires=new Date(Date.now()+days*86400000).toISOString();
    const stamp=nowIso();
    const results=await env.DB.batch([
      env.DB.prepare("UPDATE seller_subscriptions SET boosts_remaining=boosts_remaining-1,updated_at=? WHERE user_id=? AND status='active' AND boosts_remaining>0 AND (expires_at IS NULL OR expires_at>?) AND EXISTS (SELECT 1 FROM listings WHERE id=? AND owner_id=? AND status='approved' AND is_promoted=0)")
        .bind(stamp,auth.user.id,stamp,promoteCredit[1],auth.user.id),
      env.DB.prepare("UPDATE listings SET is_promoted=1,promotion_type=?,promotion_expires_at=?,updated_at=? WHERE id=? AND owner_id=? AND status='approved' AND is_promoted=0 AND EXISTS (SELECT 1 FROM seller_subscriptions WHERE user_id=? AND updated_at=?)")
        .bind(String(body.packageName||"Seller boost"),expires,stamp,promoteCredit[1],auth.user.id,auth.user.id,stamp)
    ]);
    if(!(results[0]?.meta?.changes>0) || !(results[1]?.meta?.changes>0))return fail("No eligible boost credit is available, or this listing cannot be promoted.",409);
    await audit(env,auth.user.id,"listing.promoted_with_credit","listing",promoteCredit[1],{expiresAt:expires});
    await createNotification(env,auth.user.id,"listing","Listing promotion activated","Your seller boost credit has been applied to your listing.",{listingId:promoteCredit[1]});
    return response(request,env,{ok:true,expiresAt:expires});
  }

  if(path==="/api/private-files" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const key=url.searchParams.get("key")||"";
    if(!key || key.includes("..") || key.startsWith("/"))return fail("Invalid file key.");
    const object=await env.PRIVATE_FILES.get(key);
    if(!object)return fail("File not found.",404);
    if(object.customMetadata?.purpose==="verification" && auth.user.role!=="admin")return fail("Identity documents are restricted to authorised administrators.",403);
    if(object.customMetadata?.ownerId!==auth.user.id && auth.user.role!=="admin")return fail("You cannot access this file.",403);
    const headers=new Headers({"content-type":object.httpMetadata?.contentType||"application/octet-stream","cache-control":"private, no-store","x-content-type-options":"nosniff"});
    return new Response(object.body,{status:200,headers});
  }

  if(path==="/api/seller/subscription/free" && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const existing=await env.DB.prepare("SELECT status,expires_at FROM seller_subscriptions WHERE user_id=?").bind(auth.user.id).first();
    if(existing?.status==="active" && existing.expires_at && existing.expires_at>nowIso())return fail("Your paid seller plan is still active.",409);
    const stamp=nowIso();
    await env.DB.prepare("INSERT INTO seller_subscriptions (user_id,plan_id,plan_name,billing_interval,price_paid_minor,currency,listing_limit,status,starts_at,expires_at,boosts_remaining,updated_at) VALUES (?,'free','Free Basic Seller','monthly',0,'NGN',5,'active',?,NULL,0,?) ON CONFLICT(user_id) DO UPDATE SET plan_id='free',plan_name='Free Basic Seller',billing_interval='monthly',price_paid_minor=0,currency='NGN',listing_limit=5,status='active',starts_at=excluded.starts_at,expires_at=NULL,boosts_remaining=0,updated_at=excluded.updated_at")
      .bind(auth.user.id,stamp,stamp).run();
    await createNotification(env,auth.user.id,"subscription","Free seller plan selected","Your account is using the Free Basic Seller plan.",{planId:"free"});
    return response(request,env,{ok:true});
  }

  if(path==="/api/seller/subscription" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    let row=await env.DB.prepare("SELECT * FROM seller_subscriptions WHERE user_id=?").bind(auth.user.id).first();
    if(row?.expires_at && row.expires_at<=nowIso()){
      await env.DB.prepare("UPDATE seller_subscriptions SET plan_id='free',plan_name='Free Basic Seller',status='expired',listing_limit=5,boosts_remaining=0,updated_at=? WHERE user_id=?")
        .bind(nowIso(),auth.user.id).run();
      row=await env.DB.prepare("SELECT * FROM seller_subscriptions WHERE user_id=?").bind(auth.user.id).first();
    }
    return response(request,env,{subscription:row||{plan_id:"free",plan_name:"Free Basic Seller",listing_limit:5,status:"active",boosts_remaining:0}});
  }
  if(path==="/api/seller/transactions" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const rows=await env.DB.prepare("SELECT * FROM transactions WHERE user_id=? ORDER BY confirmed_at DESC LIMIT 200").bind(auth.user.id).all();
    return response(request,env,{transactions:rows.results});
  }
  if(path==="/api/admin/transactions" && request.method==="GET"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const rows=await env.DB.prepare("SELECT t.*,u.email FROM transactions t JOIN users u ON u.id=t.user_id ORDER BY t.confirmed_at DESC LIMIT 500").all();
    return response(request,env,{transactions:rows.results});
  }

  if(path==="/api/admin/listings" && request.method==="GET"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const status=url.searchParams.get("status")||"pending";
    const rows=status==="all"
      ? await env.DB.prepare("SELECT l.*,u.email,u.display_name,u.photo_url,u.seller_verification_status,u.phone FROM listings l JOIN users u ON u.id=l.owner_id WHERE l.status<>'deleted' ORDER BY l.created_at ASC LIMIT 500").all()
      : await env.DB.prepare("SELECT l.*,u.email,u.display_name FROM listings l JOIN users u ON u.id=l.owner_id WHERE l.status=? ORDER BY l.created_at ASC LIMIT 200").bind(status).all();
    const ids=rows.results.map(row=>row.id);
    let photos=[];
    if(ids.length){
      const marks=ids.map(()=>"?").join(",");
      photos=(await env.DB.prepare(`SELECT listing_id,public_url,sort_order FROM listing_images WHERE listing_id IN (${marks}) ORDER BY sort_order`).bind(...ids).all()).results;
    }
    const imageMap=new Map();
    for(const photo of photos) imageMap.set(photo.listing_id,[...(imageMap.get(photo.listing_id)||[]),photo.public_url]);
    return response(request,env,{listings:rows.results.map(row=>({...row,images:imageMap.get(row.id)||[]}))});
  }
  const listingReview=path.match(/^\/api\/admin\/listings\/([a-f0-9-]+)\/review$/i);
  if(listingReview && request.method==="POST"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const body=await parseJson(request), status=String(body.status);
    if(!["approved","rejected"].includes(status))return fail("Choose approved or rejected.");
    await env.DB.prepare("UPDATE listings SET status=?,rejection_reason=?,updated_at=? WHERE id=?")
      .bind(status,String(body.reason||""),nowIso(),listingReview[1]).run();
    await audit(env,admin.user.id,"listing."+status,"listing",listingReview[1]);
    const listingOwner=await env.DB.prepare("SELECT owner_id,title FROM listings WHERE id=?").bind(listingReview[1]).first();
    if(listingOwner) await createNotification(env,listingOwner.owner_id,"listing",status==="approved"?"Listing approved":"Listing not approved",status==="approved"?`Your listing "${listingOwner.title}" is now live.`:"Your listing needs changes before it can go live.",{listingId:listingReview[1]});
    return response(request,env,{ok:true});
  }

  if(path==="/api/cart" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const rows=await env.DB.prepare(`SELECT c.quantity,l.*,u.display_name AS seller_name,u.photo_url AS seller_photo,u.seller_verification_status,u.phone
      FROM cart_items c JOIN listings l ON l.id=c.listing_id JOIN users u ON u.id=l.owner_id
      WHERE c.user_id=? AND l.status='approved' ORDER BY c.created_at DESC`).bind(auth.user.id).all();
    const ids=rows.results.map(row=>row.id);
    let photos=[];
    if(ids.length){const marks=ids.map(()=>"?").join(",");photos=(await env.DB.prepare(`SELECT listing_id,public_url,sort_order FROM listing_images WHERE listing_id IN (${marks}) ORDER BY sort_order`).bind(...ids).all()).results;}
    const imageMap=new Map();
    for(const photo of photos)imageMap.set(photo.listing_id,[...(imageMap.get(photo.listing_id)||[]),photo.public_url]);
    return response(request,env,{items:rows.results.map(row=>({
      quantity:row.quantity,product:{...row,images:imageMap.get(row.id)||[],seller:{id:row.owner_id,storeName:row.seller_name,logo:row.seller_photo||""}}
    }))});
  }
  if(path==="/api/cart" && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;

    const body=await parseJson(request), listingId=String(body.listingId||"");
    const listing=await env.DB.prepare("SELECT id,owner_id,status FROM listings WHERE id=?").bind(listingId).first();
    if(!listing||listing.status!=="approved")return fail("This listing is no longer available.",404);
    if(listing.owner_id===auth.user.id)return fail("You cannot add your own listing to your cart.");
    await env.DB.prepare("INSERT INTO cart_items (user_id,listing_id,quantity) VALUES (?,?,1) ON CONFLICT(user_id,listing_id) DO NOTHING").bind(auth.user.id,listingId).run();
    return response(request,env,{ok:true});
  }
  if(path==="/api/cart" && request.method==="DELETE"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    await env.DB.prepare("DELETE FROM cart_items WHERE user_id=?").bind(auth.user.id).run();
    return response(request,env,{ok:true});
  }
  const cartItem=path.match(/^\/api\/cart\/([a-f0-9-]+)$/i);
  if(cartItem && request.method==="PATCH"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const body=await parseJson(request), quantity=Math.min(Math.max(Number(body.quantity||1),1),1);
    await env.DB.prepare("UPDATE cart_items SET quantity=?,updated_at=? WHERE user_id=? AND listing_id=?").bind(quantity,nowIso(),auth.user.id,cartItem[1]).run();
    return response(request,env,{ok:true});
  }
  if(cartItem && request.method==="DELETE"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    await env.DB.prepare("DELETE FROM cart_items WHERE user_id=? AND listing_id=?").bind(auth.user.id,cartItem[1]).run();
    return response(request,env,{ok:true});
  }
  if(path==="/api/checkout/paystack" && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;

    if(!auth.user.email_verified)return fail("Verify your email before checkout.",403);
    if(!env.PAYSTACK_SECRET_KEY)return fail("Secure card and bank checkout is being configured. Please try again later.",503);
    if(!env.APP_ORIGIN)return fail("The marketplace return URL is not configured.",503);
    const pendingPayment=await env.DB.prepare("SELECT reference,authorization_url,amount_minor,service_fee_minor,currency,created_at FROM order_payments WHERE buyer_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1").bind(auth.user.id).first();
    if(pendingPayment && pendingPayment.authorization_url && Date.now()-new Date(pendingPayment.created_at).getTime()<30*60*1000){
      return response(request,env,{ok:true,reference:pendingPayment.reference,authorizationUrl:pendingPayment.authorization_url,amountMinor:Number(pendingPayment.amount_minor),serviceFeeMinor:Number(pendingPayment.service_fee_minor||0),currency:pendingPayment.currency,reused:true});
    }
    if(pendingPayment){
      await env.DB.prepare("UPDATE order_payments SET status='failed',updated_at=? WHERE reference=? AND status='pending'")
        .bind(nowIso(),pendingPayment.reference).run();
    }
    const cart=await env.DB.prepare(`SELECT c.listing_id,c.quantity,l.owner_id,l.title,l.price_minor,l.currency,l.status
      FROM cart_items c JOIN listings l ON l.id=c.listing_id WHERE c.user_id=?`).bind(auth.user.id).all();
    if(!cart.results.length)return fail("Your cart is empty.");
    if(cart.results.some(item=>item.status!=="approved"||item.owner_id===auth.user.id))return fail("A cart item is no longer available.");
    if(cart.results.some(item=>String(item.currency||"NGN").toUpperCase()!=="NGN"))return fail("This checkout currently supports Nigerian naira listings only.");
    const subtotal=cart.results.reduce((sum,item)=>sum+Number(item.price_minor)*Number(item.quantity),0);
    if(!Number.isSafeInteger(subtotal)||subtotal<=0)return fail("The checkout subtotal is invalid.");
    const feeRow=await env.DB.prepare("SELECT value_json FROM settings WHERE key='dias_deal_fees'").first();
    let feeConfig={buyerFeePercent:0,buyerFeeFixedMinor:0};
    if(feeRow){try{const saved=JSON.parse(feeRow.value_json);feeConfig={buyerFeePercent:Number(saved.buyerFeePercent)||0,buyerFeeFixedMinor:Number(saved.buyerFeeFixedMinor)||0};}catch{}}
    const serviceFeeMinor=Math.round(subtotal*feeConfig.buyerFeePercent/100)+feeConfig.buyerFeeFixedMinor;
    const amount=subtotal+serviceFeeMinor;
    if(!Number.isSafeInteger(serviceFeeMinor)||serviceFeeMinor<0||!Number.isSafeInteger(amount)||amount<=0)return fail("The checkout total is invalid.");
    const paymentId=uuid(), reference="DIAS-"+paymentId.replace(/-/g,"").toUpperCase();
    const snapshot=cart.results.map(item=>({listing_id:item.listing_id,seller_id:item.owner_id,title:item.title,price_minor:Number(item.price_minor),quantity:Number(item.quantity)}));
    await env.DB.prepare("INSERT INTO order_payments (id,buyer_id,reference,amount_minor,service_fee_minor,currency,status,cart_snapshot_json) VALUES (?,?,?,?,?,'NGN','pending',?)")
      .bind(paymentId,auth.user.id,reference,amount,serviceFeeMinor,JSON.stringify(snapshot)).run();
    try {
      const initialized=await fetch("https://api.paystack.co/transaction/initialize",{
        method:"POST",
        headers:{"Authorization":"Bearer "+env.PAYSTACK_SECRET_KEY,"Content-Type":"application/json"},
        body:JSON.stringify({email:auth.user.email,amount,currency:"NGN",reference,callback_url:env.APP_ORIGIN.replace(/\/$/,"")+"/payment/callback",metadata:{payment_id:paymentId,platform:"Diaspora Mall"}})
      });
      const payload=await initialized.json().catch(()=>({}));
      if(!initialized.ok||payload.status!==true||!payload.data?.authorization_url)throw new Error(payload.message||"Paystack could not start checkout.");
      await env.DB.prepare("UPDATE order_payments SET authorization_url=?,updated_at=? WHERE id=?")
        .bind(payload.data.authorization_url,nowIso(),paymentId).run();
      return response(request,env,{ok:true,reference,authorizationUrl:payload.data.authorization_url,amountMinor:amount,serviceFeeMinor,currency:"NGN"});
    } catch(error) {
      await env.DB.prepare("UPDATE order_payments SET status='failed',updated_at=? WHERE id=?").bind(nowIso(),paymentId).run();
      return fail(error instanceof Error?error.message:"Secure checkout could not be started.",502);
    }
  }
  if(path==="/api/orders" && request.method==="POST"){
    return fail("Orders are created only after secure payment confirmation. Use checkout.",410);
  }
  if(path==="/api/payments/verify" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    if(!env.PAYSTACK_SECRET_KEY)return fail("Payment service is not configured.",503);
    const reference=String(url.searchParams.get("reference")||"");
    if(!reference)return fail("Payment reference is required.");
    const payment=await env.DB.prepare("SELECT * FROM order_payments WHERE reference=? AND buyer_id=?").bind(reference,auth.user.id).first();
    if(!payment)return fail("Payment reference was not found.",404);
    if(payment.status==="success")return response(request,env,{status:"success",orderIds:JSON.parse(payment.order_ids_json||"[]")});
    const verified=await fetch("https://api.paystack.co/transaction/verify/"+encodeURIComponent(reference),{headers:{"Authorization":"Bearer "+env.PAYSTACK_SECRET_KEY}});
    const payload=await verified.json().catch(()=>({}));
    if(!verified.ok||payload.status!==true)return fail(payload.message||"Paystack could not verify this payment.",502);
    const transaction=payload.data||{};
    if(transaction.status!=="success")return response(request,env,{status:transaction.status||"pending",orderIds:[]});
    const orderIds=await finalizePaystackPayment(env,payment,transaction);
    return response(request,env,{status:"success",orderIds});
  }
  if(path==="/api/orders" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const rows=await env.DB.prepare(`SELECT o.*,b.display_name AS buyer_name,s.display_name AS seller_name,
      p.status AS payment_status,p.reference AS payment_reference,r.status AS refund_status,r.refund_reference,
      d.status AS dispute_status,d.reason AS dispute_reason
      FROM orders o JOIN users b ON b.id=o.buyer_id JOIN users s ON s.id=o.seller_id
      LEFT JOIN order_payments p ON p.reference=json_extract(o.delivery_details_json,'$.paymentReference')
      LEFT JOIN order_refunds r ON r.order_id=o.id
      LEFT JOIN order_disputes d ON d.order_id=o.id
      WHERE o.buyer_id=? OR o.seller_id=? ORDER BY o.created_at DESC LIMIT 200`).bind(auth.user.id,auth.user.id).all();
    const ids=rows.results.map(row=>row.id);
    let items=[];
    if(ids.length){const marks=ids.map(()=>"?").join(",");items=(await env.DB.prepare(`SELECT * FROM order_items WHERE order_id IN (${marks})`).bind(...ids).all()).results;}
    const itemMap=new Map();
    for(const item of items)itemMap.set(item.order_id,[...(itemMap.get(item.order_id)||[]),item]);
    return response(request,env,{orders:rows.results.map(row=>({...row,items:itemMap.get(row.id)||[]}))});
  }
  const deliveryMatch=path.match(/^\/api\/orders\/([a-f0-9-]+)\/delivery$/i);
  if(deliveryMatch && request.method==="PATCH"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const order=await env.DB.prepare("SELECT * FROM orders WHERE id=?").bind(deliveryMatch[1]).first();
    if(!order)return fail("Order not found.",404);
    if(auth.user.id!==order.seller_id)return fail("Only the seller can update delivery progress.",403);
    if(order.status!=="accepted")return fail("The seller must accept this order before updating delivery.",409);
    const body=await parseJson(request), status=String(body.status||"");
    if(!["preparing","shipped","delivered","collected"].includes(status))return fail("Choose a valid delivery update.");
    if(["delivered","collected"].includes(status) && !["accepted","preparing","shipped"].includes(order.fulfillment_status))return fail("This order has already been marked as delivered.",409);
    if(!["delivered","collected"].includes(status) && ["delivered","collected"].includes(order.fulfillment_status))return fail("Delivery has already been confirmed; contact Dias support to correct it.",409);
    const delivered=["delivered","collected"].includes(status);
    const deadline=delivered?new Date(Date.now()+24*60*60*1000).toISOString():null;
    await env.DB.prepare("UPDATE orders SET fulfillment_status=?,delivery_reference=?,delivery_note=?,delivered_at=?,inspection_deadline=?,updated_at=? WHERE id=?")
      .bind(status,String(body.deliveryReference||"").slice(0,160),String(body.note||"").slice(0,1000),delivered?nowIso():null,deadline,nowIso(),order.id).run();
    await createNotification(env,order.buyer_id,"order",delivered?"Your item is marked delivered":"Delivery update",delivered?"Your 24-hour inspection window has started. Check the item and report a problem in your Orders page before the deadline.":("Seller updated your order: "+status+"."),{orderId:order.id});
    await audit(env,auth.user.id,"order.delivery."+status,"order",order.id);
    return response(request,env,{ok:true,fulfillmentStatus:status,inspectionDeadline:deadline});
  }

  const disputeMatch=path.match(/^\/api\/orders\/([a-f0-9-]+)\/disputes$/i);
  if(disputeMatch && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const order=await env.DB.prepare("SELECT * FROM orders WHERE id=?").bind(disputeMatch[1]).first();
    if(!order)return fail("Order not found.",404);
    if(auth.user.id!==order.buyer_id)return fail("Only the buyer can open this dispute.",403);
    if(order.status!=="accepted"||!["delivered","collected"].includes(order.fulfillment_status)||!order.inspection_deadline||Date.now()>new Date(order.inspection_deadline).getTime())return fail("A dispute can only be opened during the 24-hour inspection window after delivery.",409);
    const body=await parseJson(request), reason=String(body.reason||"").trim(), details=String(body.details||"").trim();
    if(!reason||reason.length>120||!details||details.length>3000)return fail("Choose a reason and describe the problem in 3,000 characters or fewer.");
    const id=uuid();
    try{
      await env.DB.prepare("INSERT INTO order_disputes (id,order_id,buyer_id,seller_id,reason,details,evidence_json) VALUES (?,?,?,?,?,?,?)")
        .bind(id,order.id,order.buyer_id,order.seller_id,reason,details,JSON.stringify(Array.isArray(body.evidence)?body.evidence.slice(0,5):[])).run();
    }catch(_){return fail("A dispute has already been opened for this order.",409);}
    await createNotification(env,order.seller_id,"order","Buyer opened an order dispute","The buyer reported a problem during the inspection window. Dias Support will review the case.",{orderId:order.id,disputeId:id});
    await notifyAdmins(env,"order_dispute","New Dias order dispute","Order "+order.id,{orderId:order.id,disputeId:id});
    await audit(env,auth.user.id,"order.dispute.open","order",order.id);
    return response(request,env,{ok:true,id,status:"pending"},201);
  }

  if(path==="/api/admin/order-disputes" && request.method==="GET"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const status=url.searchParams.get("status")||"pending";
    const rows=await env.DB.prepare("SELECT d.*,o.status AS order_status,o.subtotal_minor,o.currency,o.fulfillment_status,b.email AS buyer_email,s.email AS seller_email FROM order_disputes d JOIN orders o ON o.id=d.order_id JOIN users b ON b.id=d.buyer_id JOIN users s ON s.id=d.seller_id WHERE (?='all' OR d.status=?)").bind(status,status).all();
    return response(request,env,{disputes:rows.results});
  }
  const adminDispute=path.match(/^\/api\/admin\/order-disputes\/([a-f0-9-]+)$/i);
  if(adminDispute && request.method==="PATCH"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const body=await parseJson(request), status=String(body.status||""), resolution=String(body.resolutionNote||"").trim();
    if(!["reviewing","resolved_buyer","resolved_seller"].includes(status))return fail("Invalid dispute decision.");
    const dispute=await env.DB.prepare("SELECT * FROM order_disputes WHERE id=?").bind(adminDispute[1]).first();
    if(!dispute)return fail("Dispute not found.",404);
    const order=await env.DB.prepare("SELECT * FROM orders WHERE id=?").bind(dispute.order_id).first();
    if(status==="resolved_buyer"){
      try{await initiateOrderRefund(env,order,admin.user.id,"admin dispute resolution: "+resolution);}
      catch(error){return fail(error instanceof Error?error.message:"Refund could not be initiated.",502);}
      await env.DB.prepare("UPDATE orders SET status='cancelled',updated_at=? WHERE id=?").bind(nowIso(),order.id).run();
    }else if(status==="resolved_seller"){
      await env.DB.prepare("UPDATE orders SET status='completed',updated_at=? WHERE id=?").bind(nowIso(),order.id).run();
      await env.DB.prepare("UPDATE listings SET status='sold',updated_at=? WHERE id IN (SELECT listing_id FROM order_items WHERE order_id=?)").bind(nowIso(),order.id).run();
    }
    await env.DB.prepare("UPDATE order_disputes SET status=?,admin_note=?,resolution_note=?,resolved_by=?,resolved_at=?,updated_at=? WHERE id=?")
      .bind(status,String(body.adminNote||"").slice(0,2000),resolution,admin.user.id,status.startsWith("resolved_")?nowIso():null,nowIso(),dispute.id).run();
    await createNotification(env,dispute.buyer_id,"order","Dias dispute update",status==="reviewing"?"Dias Support is reviewing your dispute.":"Dias Support has completed its review: "+status.replace("resolved_","")+".",{orderId:order.id,disputeId:dispute.id});
    await createNotification(env,dispute.seller_id,"order","Dias dispute update","Dias Support updated the dispute for order "+order.id+".",{orderId:order.id,disputeId:dispute.id});
    await audit(env,admin.user.id,"order.dispute."+status,"order",order.id);
    return response(request,env,{ok:true,status});
  }

  const orderMatch=path.match(/^\/api\/orders\/([a-f0-9-]+)$/i);
  if(orderMatch && request.method==="PATCH"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const body=await parseJson(request), order=await env.DB.prepare("SELECT * FROM orders WHERE id=?").bind(orderMatch[1]).first();
    if(!order)return fail("Order not found.",404);
    const status=String(body.status||"");
    const sellerAction=auth.user.id===order.seller_id&&["accepted","rejected"].includes(status);
    const buyerAction=auth.user.id===order.buyer_id&&((status==="cancelled"&&order.status==="pending")||(status==="completed"&&order.status==="accepted"&&["delivered","collected"].includes(order.fulfillment_status)));
    if(auth.user.role!=="admin"&&!sellerAction&&!buyerAction)return fail("You cannot update this order.",403);
    if(!["accepted","rejected","cancelled","completed"].includes(status))return fail("Invalid order status.");
    if(["accepted","rejected"].includes(status) && order.status!=="pending")return fail("Only pending orders can be accepted or declined.",409);
    if(status==="cancelled" && order.status!=="pending")return fail("Only pending orders can be cancelled.",409);
    if(status==="completed"&&order.status!=="accepted")return fail("Only an accepted order can be completed.",409);
    if(status==="completed"&&auth.user.id===order.buyer_id&&(!["delivered","collected"].includes(order.fulfillment_status)||!order.inspection_deadline||Date.now()<new Date(order.inspection_deadline).getTime()))return fail("Please complete the full 24-hour inspection period after delivery before confirming this order.",409);
    if(status==="completed"&&await env.DB.prepare("SELECT id FROM order_disputes WHERE order_id=? AND status IN ('pending','reviewing')").bind(order.id).first())return fail("This order has an open dispute. Dias Support must resolve it before completion.",409);
    if(status==="rejected"||status==="cancelled"){
      try {
        await initiateOrderRefund(env,order,auth.user.id,status);
      } catch(error) {
        return fail(error instanceof Error?error.message:"Refund could not be initiated. The order status was not changed.",502);
      }
    }
    await env.DB.prepare("UPDATE orders SET status=?,updated_at=? WHERE id=?").bind(status,nowIso(),order.id).run();
    if(status==="completed"){
      await env.DB.prepare("UPDATE listings SET status='sold',updated_at=? WHERE id IN (SELECT listing_id FROM order_items WHERE order_id=?)").bind(nowIso(),order.id).run();
    }
    const recipient=auth.user.id===order.buyer_id?order.seller_id:order.buyer_id;
    await createNotification(env,recipient,"order","Order status updated",`Your order request is now ${status}.`,{orderId:order.id});
    await audit(env,auth.user.id,"order."+status,"order",order.id);
    return response(request,env,{ok:true,status});
  }

  const listingView=path.match(/^\/api\/listings\/([a-f0-9-]+)\/view$/i);
  if(listingView && request.method==="POST"){
    const auth=await requireUser(request,env);
    const visitor=auth.error?(request.headers.get("CF-Connecting-IP")||"anonymous"):auth.user.id;
    const day=new Date().toISOString().slice(0,10);
    const visitorKey=await sha256(`${visitor}:${day}`);
    const result=await env.DB.prepare("INSERT OR IGNORE INTO listing_views (id,listing_id,visitor_key) SELECT ?,id,? FROM listings WHERE id=? AND status='approved'")
      .bind(uuid(),visitorKey,listingView[1]).run();
    if(Number(result.meta?.changes||0)>0)await env.DB.prepare("UPDATE listings SET view_count=view_count+1 WHERE id=?").bind(listingView[1]).run();
    return response(request,env,{ok:true});
  }
  if(path==="/api/seller/analytics" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const listings=await env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) AS active, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending, SUM(CASE WHEN status='sold' THEN 1 ELSE 0 END) AS sold, COALESCE(SUM(view_count),0) AS views FROM listings WHERE owner_id=?").bind(auth.user.id).first();
    const orders=await env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END) AS completed FROM orders WHERE seller_id=?").bind(auth.user.id).first();
    const revenue=await env.DB.prepare("SELECT COALESCE(SUM(amount_minor),0) AS total FROM transactions WHERE user_id=?").bind(auth.user.id).first();
    const top=await env.DB.prepare("SELECT id,title,status,view_count,price_minor,currency FROM listings WHERE owner_id=? ORDER BY view_count DESC LIMIT 5").bind(auth.user.id).all();
    return response(request,env,{listings,orders,revenueMinor:Number(revenue?.total||0),topListings:top.results});
  }

  const listingDiscussion=path.match(/^\/api\/listings\/([a-f0-9-]+)\/discussion$/i);
  if(listingDiscussion && request.method==="GET"){
    const listing=await env.DB.prepare("SELECT id,owner_id,status FROM listings WHERE id=?").bind(listingDiscussion[1]).first();
    if(!listing || !["approved","sold"].includes(listing.status))return fail("This listing is not available for discussion.",404);
    const rows=await env.DB.prepare("SELECT d.id,d.parent_id,d.message,d.message_type,d.video_url,d.created_at,u.display_name AS author_name,u.role AS author_role FROM listing_discussion d JOIN users u ON u.id=d.author_id WHERE d.listing_id=? AND d.status='visible' ORDER BY d.created_at ASC LIMIT 300").bind(listing.id).all();
    const viewer=await currentUser(request,env);
    return response(request,env,{comments:rows.results,canReply:!!viewer && viewer.id===listing.owner_id});
  }
  if(listingDiscussion && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const body=await parseJson(request);
    const message=String(body.message||"").trim().slice(0,2000);
    const type=String(body.type||"comment");
    const videoUrl=String(body.videoUrl||"").trim();
    const parentId=String(body.parentId||"").trim();
    if(!message || !["comment","video_request","seller_reply"].includes(type))return fail("Write a message before posting.");
    if(type==="seller_reply" && !parentId)return fail("Choose the buyer comment you are replying to.");
    if(videoUrl){
      let parsed;try{parsed=new URL(videoUrl);}catch(_){return fail("Enter a valid video link.");}
      if(parsed.protocol!=="https:" || !parsed.hostname || videoUrl.length>1000)return fail("Video links must use HTTPS and be under 1,000 characters.");
    }
    const listing=await env.DB.prepare("SELECT id,owner_id,title,status FROM listings WHERE id=?").bind(listingDiscussion[1]).first();
    if(!listing || !["approved","sold"].includes(listing.status))return fail("This listing is not available for discussion.",404);
    if(listing.owner_id===auth.user.id && type!=="seller_reply")return fail("Sellers should reply to buyer questions rather than post buyer comments.",403);
    if(type==="seller_reply"){
      if(auth.user.id!==listing.owner_id)return fail("Only this listing's seller can reply here.",403);
      const parent=await env.DB.prepare("SELECT id,author_id FROM listing_discussion WHERE id=? AND listing_id=? AND parent_id IS NULL AND status='visible'").bind(parentId,listing.id).first();
      if(!parent || parent.author_id===listing.owner_id)return fail("The buyer question could not be found.",404);
    }else if(parentId)return fail("Only seller replies can be attached to a discussion.");
    const id=uuid(),stamp=nowIso();
    await env.DB.prepare("INSERT INTO listing_discussion (id,listing_id,author_id,parent_id,message,message_type,video_url,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)")
      .bind(id,listing.id,auth.user.id,parentId||null,message,type,videoUrl,stamp,stamp).run();
    if(auth.user.id===listing.owner_id){
      const parent=await env.DB.prepare("SELECT author_id FROM listing_discussion WHERE id=?").bind(parentId).first();
      if(parent)await createNotification(env,parent.author_id,"listing_discussion","Seller replied to your product question",String(listing.title),{listingId:listing.id,commentId:id});
    }else{
      await createNotification(env,listing.owner_id,"listing_discussion",type==="video_request"?"Buyer requested a product video":"New question about your listing",message.slice(0,160),{listingId:listing.id,commentId:id});
    }
    return response(request,env,{ok:true,id},201);
  }

  const listingReviews=path.match(/^\/api\/listings\/([a-f0-9-]+)\/reviews$/i);
  if(listingReviews && request.method==="GET"){
    const rows=await env.DB.prepare("SELECT r.id,r.rating,r.comment,r.created_at,u.display_name AS reviewer_name FROM reviews r JOIN users u ON u.id=r.reviewer_id WHERE r.listing_id=? ORDER BY r.created_at DESC LIMIT 100").bind(listingReviews[1]).all();
    return response(request,env,{reviews:rows.results});
  }
  if(listingReviews && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const body=await parseJson(request), rating=Number(body.rating), comment=String(body.comment||"").trim();
    if(!Number.isInteger(rating)||rating<1||rating>5||!comment||comment.length>2000)return fail("Enter a rating from 1 to 5 and a comment under 2,000 characters.");
    const listing=await env.DB.prepare("SELECT owner_id,title FROM listings WHERE id=? AND status IN ('approved','sold')").bind(listingReviews[1]).first();
    if(!listing||listing.owner_id===auth.user.id)return fail("This listing cannot be reviewed.",404);
    const completed=await env.DB.prepare("SELECT o.id FROM orders o JOIN order_items i ON i.order_id=o.id WHERE o.buyer_id=? AND o.seller_id=? AND i.listing_id=? AND o.status='completed' LIMIT 1")
      .bind(auth.user.id,listing.owner_id,listingReviews[1]).first();
    if(!completed)return fail("Only a buyer with a completed order can review this seller.",403);
    const reviewId=uuid();
    try{
      await env.DB.prepare("INSERT INTO reviews (id,order_id,listing_id,reviewer_id,seller_id,rating,comment) VALUES (?,?,?,?,?,?,?)")
        .bind(reviewId,completed.id,listingReviews[1],auth.user.id,listing.owner_id,rating,comment).run();
    }catch(_){return fail("You have already reviewed this completed purchase.",409);}
    await createNotification(env,listing.owner_id,"review","New verified review",`A buyer left a ${rating}-star review for "${listing.title}".`,{listingId:listingReviews[1],reviewId});
    return response(request,env,{ok:true,id:reviewId},201);
  }

  if(path==="/api/price-alerts" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const rows=await env.DB.prepare("SELECT listing_id FROM price_alerts WHERE user_id=?").bind(auth.user.id).all();
    return response(request,env,{listingIds:rows.results.map(row=>row.listing_id)});
  }
  if(path==="/api/price-alerts" && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const body=await parseJson(request), listingId=String(body.listingId||"");
    const listing=await env.DB.prepare("SELECT id,owner_id,price_minor,status FROM listings WHERE id=?").bind(listingId).first();
    if(!listing||listing.status!=="approved"||listing.owner_id===auth.user.id)return fail("This listing cannot have a price alert.",404);
    await env.DB.prepare("INSERT INTO price_alerts (user_id,listing_id,target_price_minor) VALUES (?,?,?) ON CONFLICT(user_id,listing_id) DO UPDATE SET target_price_minor=excluded.target_price_minor,created_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')")
      .bind(auth.user.id,listingId,Number(listing.price_minor)).run();
    return response(request,env,{ok:true});
  }
  const priceAlert=path.match(/^\/api\/price-alerts\/([a-f0-9-]+)$/i);
  if(priceAlert && request.method==="DELETE"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    await env.DB.prepare("DELETE FROM price_alerts WHERE user_id=? AND listing_id=?").bind(auth.user.id,priceAlert[1]).run();
    return response(request,env,{ok:true});
  }

  const listingReport=path.match(/^\/api\/listings\/([a-f0-9-]+)\/report$/i);
  if(listingReport && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const body=await parseJson(request), reason=String(body.reason||"").trim(), details=String(body.details||"").trim();
    if(!reason||reason.length>120||details.length>2000)return fail("Choose a report reason and keep details under 2,000 characters.");
    const listing=await env.DB.prepare("SELECT owner_id,title FROM listings WHERE id=? AND status='approved'").bind(listingReport[1]).first();
    if(!listing||listing.owner_id===auth.user.id)return fail("This listing cannot be reported.",404);
    const duplicate=await env.DB.prepare("SELECT id FROM listing_reports WHERE listing_id=? AND reporter_id=? AND status='pending'").bind(listingReport[1],auth.user.id).first();
    if(duplicate)return fail("You already have a pending report for this listing.",409);
    const reportId=uuid();
    await env.DB.prepare("INSERT INTO listing_reports (id,listing_id,reporter_id,reason,details) VALUES (?,?,?,?,?)").bind(reportId,listingReport[1],auth.user.id,reason,details).run();
    await notifyAdmins(env,"report","Listing reported by a user",String(listing.title),{reportId,listingId:listingReport[1]});
    return response(request,env,{ok:true,id:reportId},201);
  }
  if(path==="/api/admin/reports" && request.method==="GET"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const status=url.searchParams.get("status")||"pending";
    const rows=await env.DB.prepare("SELECT r.*,l.title AS listing_title,l.owner_id,u.email AS reporter_email FROM listing_reports r JOIN listings l ON l.id=r.listing_id JOIN users u ON u.id=r.reporter_id WHERE r.status=? ORDER BY r.created_at ASC LIMIT 200").bind(status).all();
    return response(request,env,{reports:rows.results});
  }
  const reportReview=path.match(/^\/api\/admin\/reports\/([a-f0-9-]+)$/i);
  if(reportReview && request.method==="PATCH"){
    const admin=await requireAdmin(request,env);if(admin.error)return admin.error;
    const body=await parseJson(request), status=String(body.status||"");
    if(!["reviewed","dismissed","actioned"].includes(status))return fail("Invalid report status.");
    const report=await env.DB.prepare("SELECT * FROM listing_reports WHERE id=?").bind(reportReview[1]).first();
    if(!report)return fail("Report not found.",404);
    await env.DB.prepare("UPDATE listing_reports SET status=?,admin_note=?,reviewed_by=?,reviewed_at=? WHERE id=?")
      .bind(status,String(body.adminNote||""),admin.user.id,nowIso(),report.id).run();
    await createNotification(env,report.reporter_id,"report","Your listing report was reviewed",`Your report has been marked ${status}.`,{reportId:report.id});
    await audit(env,admin.user.id,"report."+status,"listing_report",report.id);
    return response(request,env,{ok:true});
  }

  if(path==="/api/notifications" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const rows=await env.DB.prepare("SELECT id,type,title,body,data_json,read_at,created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(auth.user.id).all();
    return response(request,env,{notifications:rows.results.map(n=>({
      id:n.id,title:n.title,message:n.body,timestamp:n.created_at,read:!!n.read_at,
      type:n.type==="verification"?"verification":"order",
      actionUrl:null,data:JSON.parse(n.data_json||"{}")
    }))});
  }
  if(path==="/api/notifications/read-all" && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    await env.DB.prepare("UPDATE notifications SET read_at=? WHERE user_id=? AND read_at IS NULL").bind(nowIso(),auth.user.id).run();
    return response(request,env,{ok:true});
  }
  const notificationRead=path.match(/^\/api\/notifications\/([a-f0-9-]+)\/read$/i);
  if(notificationRead && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    await env.DB.prepare("UPDATE notifications SET read_at=? WHERE id=? AND user_id=?").bind(nowIso(),notificationRead[1],auth.user.id).run();
    return response(request,env,{ok:true});
  }

  if(path==="/api/favorites" && request.method==="GET"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const rows=await env.DB.prepare("SELECT listing_id FROM favorites WHERE user_id=? ORDER BY created_at DESC").bind(auth.user.id).all();
    return response(request,env,{listingIds:rows.results.map(row=>row.listing_id)});
  }
  if(path==="/api/favorites" && request.method==="POST"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    const body=await parseJson(request), listingId=String(body.listingId||"");
    const listing=await env.DB.prepare("SELECT id,status FROM listings WHERE id=?").bind(listingId).first();
    if(!listing||listing.status!=="approved")return fail("This listing is not available to save.",404);
    await env.DB.prepare("INSERT OR IGNORE INTO favorites (user_id,listing_id) VALUES (?,?)").bind(auth.user.id,listingId).run();
    return response(request,env,{ok:true});
  }
  const favoriteMatch=path.match(/^\/api\/favorites\/([a-f0-9-]+)$/i);
  if(favoriteMatch && request.method==="DELETE"){
    const auth=await requireUser(request,env);if(auth.error)return auth.error;
    await env.DB.prepare("DELETE FROM favorites WHERE user_id=? AND listing_id=?").bind(auth.user.id,favoriteMatch[1]).run();
    return response(request,env,{ok:true});
  }

  return null;
}

export default {
  async scheduled(_event, env, _ctx) {
    const stamp=nowIso();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE expires_at<=?").bind(stamp),
      env.DB.prepare("DELETE FROM auth_tokens WHERE expires_at<=? OR used_at IS NOT NULL").bind(stamp),
      env.DB.prepare("DELETE FROM auth_rate_limits WHERE window_started_at<? AND (blocked_until IS NULL OR blocked_until<?)")
        .bind(new Date(Date.now()-86400000).toISOString(),stamp),
      env.DB.prepare("DELETE FROM notifications WHERE created_at<? AND read_at IS NOT NULL")
        .bind(new Date(Date.now()-180*86400000).toISOString())
    ]);
    const sellers = await env.DB.prepare("SELECT id FROM users WHERE role='seller' AND seller_verification_status='approved' AND disabled_at IS NULL").all();
    for (const seller of sellers.results) {
      try { await syncSellerSettlements(env, seller.id); } catch (error) { console.error("Seller settlement sync failed", seller.id, error); }
    }
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    if (!isAllowedOrigin(request, env)) return fail("Origin not allowed.", 403);
    if (url.pathname === "/api/health") return response(request, env, { ok: true, service: "dias-marketplace-api", time: nowIso() });
    try {
      if (url.pathname === "/api/webhooks/paystack" && request.method === "POST") return await paystackWebhook(request, env);
      const authResponse = await authRoutes(request, env, url);
      if (authResponse) return attachCors(authResponse, request, env);
      if (url.pathname === "/api/uploads/images" && request.method === "POST") return attachCors(await uploadRoute(request,env,"public"), request, env);
      if (url.pathname === "/api/uploads/private" && request.method === "POST") return attachCors(await uploadRoute(request,env,"private"), request, env);
      const listingResponse = await listingsRoute(request,env,url);
      if (listingResponse) return attachCors(listingResponse, request, env);
      const marketplaceResponse = await marketplaceRoutes(request,env,url);
      if (marketplaceResponse) return attachCors(marketplaceResponse, request, env);
      return response(request,env,{error:"Not found."},404);
    } catch (error) {
      return response(request,env,{error:error instanceof Error ? error.message : "Unexpected server error."},500);
    }
  },
};

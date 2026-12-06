/**
 * chat-media-sim — guards chat images, chat stickers and web push.
 */
import fs from 'node:fs';
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log(`PASS  ${n}`); } else { fail++; console.log(`FAIL  ${n}`); } };
const read = (p) => fs.readFileSync(p, 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

console.log('\n=== 1. schema ===\n');
const sql = read('supabase/migrations/0009_chat_media_and_push.sql');
ok('image and sticker kinds allowed', /kind in \('text', 'nudge', 'image', 'sticker'\)/.test(sql));
ok('body constraint understands the new kinds', /kind in \('image', 'sticker'\)/.test(sql));
ok('caption column added', /add column if not exists caption/.test(sql));
ok('send_chat takes a caption', /p_caption text default null/.test(sql));
ok('chat bucket created', /insert into storage\.buckets[\s\S]{0,120}'chat'/.test(sql));
ok('chat bucket is private', /set public = false,[\s\S]{0,160}where id = 'chat'/.test(sql));
ok('chat bucket is image-only', /allowed_mime_types[\s\S]{0,80}where id = 'chat'/.test(sql));
ok('partner can read chat images', /"chat files read"[\s\S]{0,400}is_partner/.test(sql));
ok('only owner can write', /"chat files insert"[\s\S]{0,200}auth\.uid\(\)::text/.test(sql));
ok('chat images swept after 7 days', /bucket_id = 'chat' and created_at < now\(\) - interval '7 days'/.test(sql));
ok('cleanup_chat is finally called', /perform public\.cleanup_chat\(\)/.test(sql));
ok('push_subscriptions table exists', /create table if not exists public\.push_subscriptions/.test(sql));
ok('endpoint is unique (no duplicate notifications)', /endpoint\s+text not null unique/.test(sql));
ok('push rows are RLS-protected', /alter table public\.push_subscriptions enable row level security/.test(sql));
ok('save_push_subscription upserts', /on conflict \(endpoint\) do update/.test(sql));
ok('stale endpoints pruned', /last_seen < now\(\) - interval '90 days'/.test(sql));

console.log('\n=== 2. client chat ===\n');
const chat = read('src/services/chat.ts');
ok('ChatKind covers image and sticker', /'text' \| 'nudge' \| 'image' \| 'sticker'/.test(chat));
ok('sendSticker exists', /sendSticker\(stickerId/.test(chat));
ok('sendImage exists', /sendImage\(file/.test(chat));
ok('sticker send costs no upload', !/uploadImage[^\n]*sticker/.test(chat));
ok('image shown optimistically', /localUrl/.test(chat));
ok('caption is selected from the DB', /caption, read_at/.test(chat));
ok('partner is notified after send', /notifyForMessage/.test(chat));
ok('notification body omits message text',
   /sent you a message/.test(chat) && !/body: _body/.test(chat));

console.log('\n=== 3. chat UI ===\n');
const ui = read('src/screens/Chat.tsx');
ok('sticker picker is wired', /StickerPicker/.test(ui));
ok('file input accepts images', /accept="image\/\*"/.test(ui));
ok('file input resets so the same photo can resend', /e\.target\.value = ''/.test(ui));
ok('non-images are rejected', /startsWith\('image\/'\)/.test(ui));
ok('stickers render without a bubble', /stickerMsg/.test(ui));
ok('images render through ChatImage', /<ChatImage/.test(ui));
ok('the 7-day rule is stated to the user', /7 days|7 दिन/.test(ui));

const img = read('src/components/ChatImage.tsx');
ok('signed URLs are used (bucket is private)', /signedUrl\('chat'/.test(img));
ok('signed URLs are cached, so photos do not flicker', /urlCache/.test(img));
ok('save-to-device fetches a blob first', /URL\.createObjectURL\(blob\)/.test(img));
ok('expired photo explains itself', /expired|हट गई/.test(img));
ok('has a lightbox', /lightbox/.test(img));

console.log('\n=== 4. push ===\n');
const push = read('src/services/push.ts');
ok('detects iOS needing install', /ios-needs-install/.test(push));
ok('detects a missing VAPID key', /unconfigured/.test(push));
ok('userVisibleOnly is set (Chrome requires it)', /userVisibleOnly: true/.test(push));
ok('re-uses an existing subscription', /getSubscription\(\)/.test(push));
ok('subscription refreshed on launch', /refreshPushSubscription/.test(push));
ok('main.tsx calls the refresh', /refreshPushSubscription/.test(read('src/main.tsx')));

const sw = read('public/push-sw.js');
ok('service worker handles push', /addEventListener\('push'/.test(sw));
ok('always shows a notification', /showNotification/.test(sw));
ok('handles notification click', /notificationclick/.test(sw));
ok('focuses an existing window instead of duplicating', /matchAll/.test(sw));
ok('handles endpoint rotation', /pushsubscriptionchange/.test(sw));
ok('sw is imported into the generated worker',
   /importScripts: \['\/push-sw\.js'\]/.test(read('vite.config.ts')));

const fn = read('supabase/functions/notify-partner/index.ts');
ok('edge function forwards the caller JWT', /Authorization: authHeader/.test(fn));
ok('edge function prunes dead endpoints', /404 \|\| code === 410/.test(fn));
ok('VAPID private key never reaches the client',
   !/VAPID_PRIVATE/.test(strip(push)) && /VAPID_PRIVATE_KEY/.test(fn));

console.log('\n=== 5. send_chat has exactly one signature ===\n');
ok('0009 drops the old 2-arg version first',
   /drop function if exists public\.send_chat\(text, text\);/.test(sql));
ok('the drop comes BEFORE the create',
   sql.indexOf('drop function if exists public.send_chat(text, text)') <
   sql.indexOf('create or replace function public.send_chat'));
ok('client explains a PGRST203 ambiguity', /PGRST203/.test(chat));
ok('client explains a missing function', /PGRST202/.test(chat));
ok('client explains a check-constraint failure', /23514/.test(chat));

console.log('\n=== 6. Telegram sticker formats ===\n');
const plug2 = read('plugins/stickers-plugin.mjs');
ok('.webm accepted', /'\.webm'/.test(plug2));
ok('.tgs accepted', /'\.tgs'/.test(plug2));
ok('manifest records how to render each file', /render: renderKind\(ext\)/.test(plug2));

const stk = read('src/components/Sticker.tsx');
ok('webm rendered as <video>, not <img>', /<video/.test(stk));
ok('video is muted (autoplay is blocked otherwise)', /muted/.test(stk));
ok('video is playsInline (iOS would go fullscreen)', /playsInline/.test(stk));
ok('tgs is gunzipped with the native API', /DecompressionStream\('gzip'\)/.test(stk));
ok('tgs falls back to plain JSON', /TextDecoder\(\)\.decode/.test(stk));
ok('lottie-web is imported lazily', /await import\('lottie-web'\)/.test(stk));
ok('lottie animation is destroyed on unmount', /anim\.destroy\(\)/.test(stk));

const dom2 = read('src/domain/stickers.ts');
ok('domain exposes the render kind', /StickerRender/.test(dom2));
ok('sticker URLs are encoded per segment', /map\(encodeURIComponent\)/.test(dom2));

ok('picker uses the shared Sticker renderer', /<Sticker/.test(read('src/components/StickerPicker.tsx')));
ok('chat log uses it too', /<Sticker/.test(read('src/screens/Chat.tsx')));
ok('game reactions use it too', /<Sticker/.test(read('src/games/_shared/GameSocial.tsx')));

console.log('\n' + '='.repeat(60));
console.log(fail ? `${fail} FAILED, ${pass} passed` : `ALL ${pass} CHAT MEDIA + PUSH CHECKS PASS`);
console.log('='.repeat(60) + '\n');
process.exit(fail ? 1 : 0);

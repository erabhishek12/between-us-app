/**
 * memories-sim — guards cross-device memories and the constraint-name trap.
 */
import fs from 'node:fs';
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log(`PASS  ${n}`); } else { fail++; console.log(`FAIL  ${n}`); } };
const read = (p) => fs.readFileSync(p, 'utf8');

console.log('\n=== 1. constraint names are DISCOVERED, never guessed ===\n');
const sql = read('supabase/migrations/0009_chat_media_and_push.sql');
ok('body constraint found via pg_constraint',
   /pg_get_constraintdef\(oid\) ilike '%body%'/.test(sql));
ok('kind constraint found the same way',
   /pg_get_constraintdef\(oid\) ilike '%kind%'/.test(sql));
ok('no hardcoded drop of chat_messages_body_check',
   !/drop constraint if exists chat_messages_body_check/.test(sql));
ok('migration self-verifies that stickers insert',
   /0009 FAILED: chat_messages still rejects sticker rows/.test(sql));
ok('send_chat old signature is dropped first',
   /drop function if exists public\.send_chat\(text, text\);/.test(sql));

console.log('\n=== 2. delete for everyone ===\n');
ok('tombstone column added', /add column if not exists deleted_at/.test(sql));
ok('rpc exists', /function public\.delete_chat_message/.test(sql));
ok('only the sender may unsend', /you can only delete your own messages/.test(sql));
ok('unsent images are removed from storage',
   /delete from storage\.objects[\s\S]{0,140}bucket_id = 'chat'/.test(sql));
ok('constraint tolerates a tombstone', /deleted_at is not null\s*--/.test(sql) || /deleted_at is not null/.test(sql));

const chat = read('src/services/chat.ts');
ok('client has deleteForEveryone', /deleteForEveryone\(id\)/.test(chat));
ok('deletion is broadcast to the partner', /'chat-deleted'/.test(chat));
ok('incoming deletions are applied', /event: 'chat-deleted'/.test(chat));
const ui = read('src/screens/Chat.tsx');
ok('long-press opens the unsend sheet', /startPress/.test(ui));
ok('press timer is cleared on unmount', /useEffect\(\(\) => endPress, \[\]\)/.test(ui));
ok('tombstones render as text', /This message was deleted/.test(ui));

console.log('\n=== 3. memories sync both ways ===\n');
const mem = read('src/services/memories.ts');
ok('pull() exists', /async pull\(\)/.test(mem));
ok('pull reads the memories table', /from\('memories'\)[\s\S]{0,120}\.select\(/.test(mem));
ok('pull also fetches photos', /from\('memory_media'\)[\s\S]{0,80}\.select\(/.test(mem));
ok('screen pulls on open', /void pull\(\)/.test(read('src/screens/Memories.tsx')));
ok('server uuid is stored as remoteId', /remoteId/.test(mem));
ok('upsert only sends a real uuid', /if \(m\.remoteId\) row\['id'\] = m\.remoteId/.test(mem));
ok('delete targets the server uuid, not the local id',
   /\.delete\(\)\.eq\('id', remote\)/.test(mem));
ok('photos are written to memory_media', /from\('memory_media'\)\.insert/.test(mem));
ok('favourite change syncs too', /toggleFavourite[\s\S]{0,320}syncPending/.test(mem));
ok('update() exists', /async update\(id, patch\)/.test(mem));
ok('memory photos are compressed', /uploadImage\('memories'/.test(mem));

console.log('\n=== 4. memories UI ===\n');
const mui = read('src/screens/Memories.tsx');
ok('edit sheet present', /Edit memory/.test(mui));
ok('delete asks first', /Delete this memory\?/.test(mui));
ok('delete warns it affects both', /disappears for both of you/.test(mui));
const mcss = read('src/screens/Memories.module.css');
for (const c of ['sheet', 'sheetCard', 'sheetActions', 'field', 'muted']) {
  ok(`css defines .${c}`, new RegExp(`\\.${c}\\b`).test(mcss));
}

console.log('\n=== 5. storage deletes go through the Storage API ===\n');
const sql10 = read('supabase/migrations/0010_storage_api_deletes.sql');
ok('storage_gc queue table exists', /create table if not exists public\.storage_gc/.test(sql10));
ok('delete_chat_message no longer deletes files',
   !/delete from storage\.objects/.test(
     sql10.slice(sql10.indexOf('function public.delete_chat_message'),
                 sql10.indexOf('grant execute on function public.delete_chat_message'))));
ok('it queues the path instead', /insert into public\.storage_gc \(bucket, path\)\s*\n\s*values \('chat'/.test(sql10));
ok('rpc takes text, not uuid (optimistic tmp- ids)',
   /delete_chat_message\(p_id text\)/.test(sql10));
ok('an unparseable id returns quietly', /invalid_text_representation then\s*\n\s*return;/.test(sql10));
// Scope to the FUNCTION BODY. The verification block at the end of the
// migration quotes this very phrase in an error message, which produced a
// false failure — the same trap as the vite.config comment earlier.
const ceBody = sql10.slice(
  sql10.indexOf('function public.cleanup_ephemeral'),
  sql10.indexOf('-- 4. Verification'),
);
ok('cleanup_ephemeral queues instead of deleting',
   !/delete from storage\.objects/.test(ceBody));
ok('0004 24h puzzle rule preserved', /interval '24 hours'/.test(sql10) && /puzzle/.test(sql10));
ok('migration asserts no function writes to storage',
   /still delete from storage\.objects/.test(sql10));

const chat10 = read('src/services/chat.ts');
ok('client drains the queue', /export async function drainStorageGc/.test(chat10));
ok('drain uses the Storage API', /sb\.storage\.from\(bucket\)\.remove/.test(chat10));
ok('drain marks rows done even on error', /deleted_at: new Date\(\)\.toISOString\(\)/.test(chat10));
ok('drain runs after an unsend', /void drainStorageGc\(\)/.test(chat10));
ok('drain runs at startup', /drainStorageGc/.test(read('src/main.tsx')));
ok('pending messages cannot be unsent', /m\.pending\) return;/.test(read('src/screens/Chat.tsx')));
ok('storage error is explained', /Run migration 0010/.test(chat10));
ok('uuid syntax error is explained', /still sending/.test(chat10));

console.log('\n=== 6. migration self-checks are correct ===\n');
ok('uses to_regprocedure, not identity_arguments string matching',
   /to_regprocedure\('public\.delete_chat_message\(text\)'\)/.test(sql10));
ok('no fragile identity-arguments comparison remains',
   !/pg_get_function_identity_arguments\(p\.oid\) = /.test(sql10));
ok('asserts the old uuid overload is gone',
   /to_regprocedure\('public\.delete_chat_message\(uuid\)'\) is not null/.test(sql10));

console.log('\n' + '='.repeat(60));
console.log(fail ? `${fail} FAILED, ${pass} passed` : `ALL ${pass} MEMORY + DELETE CHECKS PASS`);
console.log('='.repeat(60) + '\n');
process.exit(fail ? 1 : 0);

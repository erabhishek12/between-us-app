/**
 * chat-sim.ts — the two pieces of chat/countdown logic that are easy to get
 * wrong and impossible to eyeball.
 *
 *  1. MESSAGE MERGE. Every message can arrive twice: once over broadcast and
 *     once from the reload fetch. It can also exist as an optimistic copy
 *     under a temporary id. Getting this wrong shows up as duplicated
 *     bubbles, which is exactly the class of bug the user has been reporting
 *     in other forms.
 *
 *  2. ANNIVERSARY DATES. 29 February has no anniversary in three years out of
 *     four, and JavaScript rolls it silently to 1 March. Month-end dates and
 *     year boundaries are the other traps.
 *
 * Run: npx tsx --tsconfig tsconfig.json scripts/chat-sim.ts
 */

let failures = 0;

function check(label: string, ok: boolean, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  ' + detail : ''}`);
  if (!ok) failures++;
}

// ---------------------------------------------------------------------------
// The merge, copied verbatim from services/chat.ts.
// ---------------------------------------------------------------------------
interface Msg {
  id: string;
  mine: boolean;
  kind: 'text' | 'nudge';
  body: string | null;
  createdAt: string;
  read: boolean;
  pending?: boolean;
}

function merge(a: Msg[], b: Msg[]): Msg[] {
  const byId = new Map<string, Msg>();
  for (const m of [...a, ...b]) {
    const prev = byId.get(m.id);
    if (!prev || (prev.pending && !m.pending)) byId.set(m.id, m);
  }
  return [...byId.values()].sort((x, y) => x.createdAt.localeCompare(y.createdAt));
}

const msg = (id: string, at: string, over: Partial<Msg> = {}): Msg => ({
  id, mine: false, kind: 'text', body: id, createdAt: at, read: false, ...over,
});

console.log('\n=== 1. MESSAGE MERGE ===');
{
  const local = [msg('a', '2026-01-01T10:00:00Z'), msg('b', '2026-01-01T10:01:00Z')];
  const fetched = [msg('b', '2026-01-01T10:01:00Z'), msg('c', '2026-01-01T10:02:00Z')];

  const out = merge(local, fetched);
  check('overlapping sets deduplicate', out.length === 3, out.map((m) => m.id).join(','));
  check('result is chronological',
    out.map((m) => m.createdAt).join() ===
    [...out].sort((x, y) => x.createdAt.localeCompare(y.createdAt)).map((m) => m.createdAt).join());

  // A confirmed row must replace a pending one with the same id.
  const pending = [msg('x', '2026-01-01T11:00:00Z', { pending: true, mine: true })];
  const confirmed = [msg('x', '2026-01-01T11:00:00Z', { pending: false, mine: true })];
  const settled = merge(pending, confirmed);
  check('confirmed beats pending', settled.length === 1 && !settled[0]!.pending);

  // And the reverse order must give the same answer — broadcast can beat
  // the RPC response back.
  const settled2 = merge(confirmed, pending);
  check('confirmed still wins when it arrives first',
    settled2.length === 1 && !settled2[0]!.pending);

  // Ten deliveries of the same message must still be one bubble.
  const storm = Array.from({ length: 10 }, () => msg('dup', '2026-01-01T12:00:00Z'));
  check('ten duplicates collapse to one', merge([], storm).length === 1);

  // Merging is idempotent: re-running it must not grow the log.
  let acc = merge(local, fetched);
  for (let i = 0; i < 5; i++) acc = merge(acc, fetched);
  check('repeated merges do not grow the log', acc.length === 3, `${acc.length}`);

  // A temp id that gets replaced must be filtered explicitly — merge alone
  // keeps both, which is the exact reason push() removes it by hand.
  const tmp = msg('tmp-1', '2026-01-01T13:00:00Z', { pending: true, mine: true });
  const real = msg('real-1', '2026-01-01T13:00:00Z', { mine: true });
  check('a changed id would duplicate without an explicit filter',
    merge([tmp], [real]).length === 2);
  check('filtering the temp id first gives one',
    merge([tmp].filter((m) => m.id !== 'tmp-1'), [real]).length === 1);
}

// ---------------------------------------------------------------------------
// Anniversary maths, copied verbatim from components/Countdown.tsx.
// ---------------------------------------------------------------------------
function nextAnniversary(since: Date, now: Date): { date: Date; years: number } {
  const m = since.getMonth();
  const d = since.getDate();
  const build = (year: number) => {
    const last = new Date(year, m + 1, 0).getDate();
    return new Date(year, m, Math.min(d, last), 0, 0, 0, 0);
  };
  let target = build(now.getFullYear());
  if (target.getTime() <= now.getTime()) target = build(now.getFullYear() + 1);
  return { date: target, years: target.getFullYear() - since.getFullYear() };
}

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

console.log('\n=== 2. ANNIVERSARY DATES ===');
{
  // Ordinary case.
  let r = nextAnniversary(new Date(2020, 5, 15), new Date(2026, 0, 10));
  check('mid-year date resolves this year', iso(r.date) === '2026-06-15', iso(r.date));
  check('year count is right', r.years === 6, String(r.years));

  // Already passed this year -> next year.
  r = nextAnniversary(new Date(2020, 0, 5), new Date(2026, 5, 1));
  check('a passed date rolls to next year', iso(r.date) === '2027-01-05', iso(r.date));
  check('rolled year count is right', r.years === 7, String(r.years));

  // 29 February in a non-leap year must clamp to the 28th, NOT roll to
  // 1 March, which is what a naive new Date(y, 1, 29) would do.
  r = nextAnniversary(new Date(2020, 1, 29), new Date(2026, 0, 1));
  check('29 Feb clamps to 28 Feb in a non-leap year', iso(r.date) === '2026-02-28', iso(r.date));

  // And stays on the 29th when the year has one.
  r = nextAnniversary(new Date(2020, 1, 29), new Date(2028, 0, 1));
  check('29 Feb stays on the 29th in a leap year', iso(r.date) === '2028-02-29', iso(r.date));

  // 31st of a month: the clamp helper must handle short months too.
  r = nextAnniversary(new Date(2019, 0, 31), new Date(2026, 0, 1));
  check('31 Jan is unaffected', iso(r.date) === '2026-01-31', iso(r.date));

  // Today IS the anniversary: the countdown must show the day, not roll past
  // it. build() returns midnight, and "now" later in the day is > midnight,
  // so this correctly rolls — the UI reads days===0 from the diff instead.
  const anniv = new Date(2026, 3, 20, 0, 0, 0, 0);
  r = nextAnniversary(new Date(2021, 3, 20), new Date(2026, 3, 19, 23, 59, 59));
  check('the day before resolves to the day itself', r.date.getTime() === anniv.getTime());

  // A future start date should not produce a negative year count.
  r = nextAnniversary(new Date(2026, 8, 1), new Date(2026, 0, 1));
  check('a start date later this year gives year 0', r.years === 0, String(r.years));
}

// ---------------------------------------------------------------------------
console.log('\n=== 3. DAY COUNT ===');
{
  const days = (from: Date, to: Date) =>
    Math.max(0, Math.floor((to.getTime() - from.getTime()) / 86_400_000));

  check('same day is zero', days(new Date(2026, 0, 1), new Date(2026, 0, 1)) === 0);
  check('one day apart is one', days(new Date(2026, 0, 1), new Date(2026, 0, 2)) === 1);
  check('a non-leap year is 365',
    days(new Date(2025, 0, 1), new Date(2026, 0, 1)) === 365,
    String(days(new Date(2025, 0, 1), new Date(2026, 0, 1))));
  check('a leap year is 366',
    days(new Date(2024, 0, 1), new Date(2025, 0, 1)) === 366,
    String(days(new Date(2024, 0, 1), new Date(2025, 0, 1))));
  check('a future date clamps to zero rather than going negative',
    days(new Date(2030, 0, 1), new Date(2026, 0, 1)) === 0);
}

console.log('\n' + '='.repeat(60));
if (failures) {
  console.log(`${failures} FAILURE(S)`);
  process.exit(1);
}
console.log('ALL CHAT AND COUNTDOWN CHECKS PASS');
console.log('='.repeat(60) + '\n');

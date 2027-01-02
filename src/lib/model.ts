// The position order is part of the v1 share and history format.
export const spreads = {
  one: { label: 'One card', title: 'One-Card', slots: ['One card'], url: '/' },
  daily: { label: 'Daily Tarot', title: 'Daily', slots: ['Daily Tarot'], url: '/daily-tarot' },
  three: { label: 'Three Cards', title: 'Three-Card', slots: ['Past', 'Present', 'Future'], url: '/three-card-tarot' },
  six: { label: 'Six Cards', title: 'Six-Card', slots: ['Self', 'Want', 'Fear', 'Support', 'Obstacle', 'Direction'], url: '/six-card-tarot' },
  yes: { label: 'Yes or No Tarot', title: 'Yes or No', slots: ['Yes or No'], url: '/yes-or-no-tarot' },
  love3: { label: 'Love Tarot', title: 'Love', slots: ['What You Need', 'The Pattern', 'Your Next Step'], url: '/love-tarot', readings: '/love-readings.json' },
  career3: { label: 'Career Tarot', title: 'Career', slots: ['Strength to Use', 'What Gets in the Way', 'A Small Experiment'], url: '/career-tarot', readings: '/career-readings.json' },
  next3: { label: 'Next Step Tarot', title: 'Next Step', slots: ['Situation', 'Action', 'Possible Outcome'], url: '/next-step-tarot', readings: '/next-readings.json' },
  money3: { label: 'Money Tarot', title: 'Money', slots: ['Your Current Habit', 'The Trade-off', 'One Small Change'], url: '/money-tarot', readings: '/money-readings.json' },
} as const;
export const decisionLabels = ['Your Situation','What You Want','What You Fear','Your Support','Your Challenge','Possible Outcome'] as const;
export const careerLabels = ['Your Strength', 'The Challenge', 'What to Try'] as const;
export const moneyLabels = ['Your Habit', 'The Trade-off', 'One Small Step'] as const;
export function pickLabels(kind: Spread) {
  if (kind === 'money3') return moneyLabels;
  return kind === 'career3' ? careerLabels : spreads[kind].slots;
}
export type Spread = keyof typeof spreads;
export const sizes = Object.fromEntries(Object.entries(spreads).map(([key, value]) => [key, value.slots.length])) as Record<Spread, number>;

export function themeFor(tool?: string) {
  if (tool === 'next') return 'next3';
  if (tool === 'money') return 'money3';
  return tool === 'career' ? 'career3' : tool === 'love' ? 'love3' : undefined;
}
export type ThemeReadings = Record<string, [string, string, string]>;
export function validateTheme(input: unknown, ids: Set<string>): ThemeReadings {
  const values = input as ThemeReadings;
  if (!values || Object.keys(values).length !== ids.size * 2) throw Error('Incomplete spread');
  for (const id of ids) for (const face of ['upright', 'reversed']) {
    const row = values?.[id + ':' + face];
    if (!Array.isArray(row) || row.length !== 3 ||
        row.some(text => typeof text !== 'string' || !text.trim() || /[<>]/.test(text))) {
      throw Error('Incomplete spread reading');
    }
  }
  return values;
}
export type Picked = { id: string; reversed: boolean };
export type Reading = { spread: Spread; cards: Picked[] };
export type Entry = { key: string; time: number; ref: string; drawDate?: string };
// Draw days are local calendar labels. Never put them into share codes or parse as UTC.
export function parseDrawDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(value)) return;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return localDate(date) === value ? date : undefined;
}
export const historyKey = 'random-tarot:history:v1';
export const dailyKey = 'random-tarot:daily:v1';

export function uniform(bound: number, sample = () => crypto.getRandomValues(new Uint32Array(1))[0]) {
  const range = 0x100000000;
  if (!Number.isInteger(bound) || bound < 1 || bound > range) throw RangeError('invalid bound');
  const ceiling = range - (range % bound);
  let value: number;
  do {
    value = sample();
  } while (value >= ceiling);
  return value % bound;
}

export function shuffle(
  ids: string[],
  reversals: boolean,
  random: (bound: number) => number = uniform,
): Picked[] {
  const deck = ids.map((id) => ({ id, reversed: reversals && random(2) === 1 }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [deck[j], deck[i]] = [deck[i], deck[j]];
  }
  return deck;
}

// Positions follow the versioned spread order. Free text never enters this model.
export function encode({ spread, cards }: Reading) {
  return ['v1', spread, ...cards.map((c) => c.id + (c.reversed ? '~r' : '~u'))].join('.');
}
export function decode(value: string, ids: Set<string>): Reading | null {
  if (typeof value !== 'string' || value.length > 240) return null;
  const [version, kind, ...tokens] = value.split('.');
  if (version !== 'v1' || !Object.hasOwn(sizes, kind)) return null;
  const spread = kind as Spread;
  if (tokens.length !== sizes[spread]) return null;
  const used = new Set<string>();
  const cards: Picked[] = [];
  for (const token of tokens) {
    const [id, face, ...other] = token.split('~');
    if (other.length || !ids.has(id) || used.has(id) || (face !== 'r' && face !== 'u')) return null;
    used.add(id);
    cards.push({ id, reversed: face === 'r' });
  }
  return { spread, cards };
}
export function entries(storage: Storage, ids: Set<string>): Entry[] {
  const raw = JSON.parse(storage.getItem(historyKey) ?? '[]');
  if (!Array.isArray(raw)) throw Error('Unreadable history');
  return (
    raw
      .filter(
        (v) => v && Number.isSafeInteger(v.time) && v.time > 0 && v.time < 8.64e15 && decode(v.key, ids),
      )
      // Pre-release records did not have a reference. Keep them readable without
      // copying a card list into the browser's address bar or writing on page load.
      .map(({ key, time, ref, drawDate }) => ({
        key,
        time,
        ...(key.startsWith('v1.daily.') && parseDrawDate(drawDate) ? { drawDate } : {}),
        ref: typeof ref === 'string' && /^[0-9a-f]{32}$/.test(ref) ? ref : 'old-' + time,
      }))
  );
}
export function save(storage: Storage, ids: Set<string>, reading: Reading, localDay?: string) {
  const key = encode(reading);
  if (!decode(key, ids)) throw Error('Invalid reading');
  const drawDate = reading.spread === 'daily' && parseDrawDate(localDay) ? localDay : undefined;
  const list = entries(storage, ids);
  if (list.some((x) => x.key === key && x.drawDate === drawDate)) return false;
  const ref = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
  storage.setItem(historyKey, JSON.stringify([{ key, time: Date.now(), ref, drawDate }, ...list]));
  return true;
}
export function forget(storage: Storage, ids: Set<string>, ref: string) {
  const list = entries(storage, ids);
  // Older callers may still supply a unique share key. Never remove a group.
  const target = list.find(x => x.ref === ref) ?? list.find(x => x.key === ref);
  if (!target) return;
  list.splice(list.indexOf(target), 1);
  if (list.length) storage.setItem(historyKey, JSON.stringify(list));
  else storage.removeItem(historyKey);
}
export function localDate(now = new Date()) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
}
export function todaysCard(storage: Storage, ids: Set<string>, date = localDate(), slot = dailyKey) {
  const value = JSON.parse(storage.getItem(slot) ?? 'null');
  const reading = value?.date === date ? decode(value.key, ids) : null;
  return reading?.spread === 'one' ? { ...reading, spread: 'daily' as const } : reading?.spread === 'daily' ? reading : null;
}

// Store the first successful draw for the device's current calendar date.
export function dailyDraw(storage: Storage, ids: Set<string>, card: Picked, date = localDate(), slot = dailyKey) {
  let previous;
  try {
    previous = JSON.parse(storage.getItem(slot) ?? 'null');
  } catch {
    previous = null;
  }
  const old = decode(previous?.key, ids);
  const valid = old?.spread === 'daily' || old?.spread === 'one';
  if (valid && previous.date === date) return { reading: { ...old, spread: 'daily' as const }, kind: 'restore' } as const;
  const reading: Reading = { spread: 'daily', cards: [card] };
  const key = encode(reading);
  if (!decode(key, ids)) throw Error('Invalid daily card');
  storage.setItem(slot, JSON.stringify({ key, date }));
  return {
    reading,
    kind:
      valid && typeof previous.date === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(previous.date)
        ? 'return'
        : 'first',
  } as const;
}

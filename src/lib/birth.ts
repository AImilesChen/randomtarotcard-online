export type BirthInput = { month: string; day: string; year: string };
type InvalidDate = { field: keyof BirthInput; message: string };
type BirthResult = { number: number; sum: number; digits: string };

// The printed numbers are part of the method. The order of the card library is not.
export const majorIds = [
  'the-fool', 'the-magician', 'the-high-priestess', 'the-empress', 'the-emperor',
  'the-hierophant', 'the-lovers', 'the-chariot', 'strength', 'the-hermit',
  'wheel-of-fortune', 'justice', 'the-hanged-man', 'death', 'temperance',
  'the-devil', 'the-tower', 'the-star', 'the-moon', 'the-sun', 'judgement', 'the-world',
] as const;

export function checkBirthCards(
  rows: {number: number; id: string; themes: string; meaning: string; example: string; question: string; action: string; guide: string}[],
  cards: {id: string; suit: string}[],
) {
  const majors = new Set(cards.filter(c => c.suit === 'Major Arcana').map(c => c.id));
  if (rows.length !== 22 || majors.size !== 22 || new Set(rows.map(r => r.number)).size !== 22 ||
      new Set(rows.map(r => r.id)).size !== 22 ||
      rows.some(r => majorIds[r.number] !== r.id || !majors.has(r.id) ||
        [r.themes, r.meaning, r.example, r.question, r.action, r.guide].some(text => !text?.trim()))) {
    throw Error('Invalid birth card content or mapping');
  }
}

const digitSum = (value: string) => [...value].reduce((total, digit) => total + Number(digit), 0);

export function calculateBirthCard(input: BirthInput, today = new Date()): InvalidDate | BirthResult {
  const {month, day, year} = input;
  const m = Number(month), d = Number(day), y = Number(year);
  if (!/^\d{1,2}$/.test(month) || m < 1 || m > 12)
    return { field: 'month', message: 'Choose a month.' };
  if (!/^\d{1,2}$/.test(day) || d < 1 || d > 31)
    return { field: 'day', message: 'Enter a day from 1 to 31.' };
  if (!/^\d{4}$/.test(year) || y === 0)
    return { field: 'year', message: 'Enter a four-digit year, such as 1988.' };

  const leap = y % 400 === 0 || (y % 4 === 0 && y % 100 !== 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (d > days[m - 1]) return { field: 'day', message: m === 2
    ? 'February has ' + days[1] + ' days that year. Check the day or year.'
    : 'That month has 30 days. Check the day or month.' };
  const digits = year + month.padStart(2, '0') + day.padStart(2, '0');
  if (Number(digits) > today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate())
    return { field: y > today.getFullYear() ? 'year' : m > today.getMonth() + 1 ? 'month' : 'day',
      message: 'Choose today or an earlier date.' };

  const sum = digitSum(digits);
  let value = sum;
  while (value > 22) value = digitSum(String(value));
  return { number: value === 22 ? 0 : value, sum, digits };
}

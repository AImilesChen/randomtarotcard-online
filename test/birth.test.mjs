import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculateBirthCard, checkBirthCards, majorIds } from '../src/lib/birth.ts';

const cards = JSON.parse(readFileSync('content/cards.json'));
const rows = JSON.parse(readFileSync('content/birth-cards.json'));
const calculate = date => {
  const [year,month,day] = date.split('-');
  return calculateBirthCard({year, month, day}, new Date(2026, 11, 27, 0, 1));
};

test('Birth cards keep the first total at or below 22 and map printed numbers explicitly', () => {
  for (const [date, sum, number, id] of [
    ['1990-01-01',21,21,'the-world'],['1990-01-02',22,0,'the-fool'],
    ['1990-01-03',23,5,'the-hierophant'],['1988-12-31',33,6,'the-lovers'],
    ['2000-02-29',15,15,'the-devil'],['1900-09-29',30,3,'the-empress'],
    ['2000-01-05',8,8,'strength'], ['2000-01-08',11,11,'justice'],
  ]) {
    const result = calculate(date);
    assert.deepEqual(result, {sum, number, digits:date.replaceAll('-','')});
    assert.equal(majorIds[number],id);
  }
  assert.deepEqual(calculate('1990-1-2'), calculate('1990-01-02'));
});

test('Gregorian dates and local day boundaries reject impossible or future input', () => {
  for (const date of ['0000-01-01','199-01-12','1900-02-29','2023-04-31','2026-12-28',
    '2027-01-01','1988-13-10','2000-00-03','2001-10-0','2001-09-31','2000-02-30',
    '2001-01-1e1','2026--','2026-01-','1999-10-011','12345-02-01']) {
    assert.ok(calculate(date).field, date);
  }
  for (const date of ['0001-01-01','0096-02-29','2000-02-29','2024-02-29','2026-12-26','2026-12-27']) {
    assert.ok(calculate(date).digits, date);
  }
  const date = {month:'1', day:'1', year:'2026'};
  assert.ok(calculateBirthCard(date,new Date(2025,11,31,23,59)).field);
  assert.ok(calculateBirthCard(date,new Date(2026,0,1,0,0)).digits);
});

test('All 39,446 valid dates from 1900 through 2007 reach exactly 20 outcomes', () => {
  const outcomes = new Set();
  let count = 0;
  for(let time=Date.UTC(1900,0,1); time<Date.UTC(2008,0,1); time+=86400000) {
    const date = new Date(time).toISOString().slice(0,10);
    const result = calculate(date);
    const sum = date.replaceAll('-','').split('').reduce((n,d)=>n+Number(d),0);
    const reduced = sum > 22 ? Math.floor(sum / 10) + sum % 10 : sum;
    assert.equal(result.number, reduced === 22 ? 0 : reduced, date);
    outcomes.add(result.number);
    count++;
  }
  assert.equal(count,39446);
  assert.deepEqual(outcomes,new Set(majorIds.map((_,i)=>i).filter(i=>i!==1 && i!==2)));
});

test('All 22 readings have distinct themes, text, questions and actions independent of library order', () => {
  checkBirthCards([...rows].reverse(),[...cards].reverse());
  for(const field of ['themes','meaning','example','question','action','guide']) assert.equal(new Set(rows.map(row=>row[field])).size,22);
  assert.throws(()=>checkBirthCards(rows.slice(1),cards));
  for(const invalid of [{number:1},{id:'strength'},{meaning:''},{action:' '},{guide:''},{example:' '}]) {
    assert.throws(()=>checkBirthCards([{...rows[0],...invalid},...rows.slice(1)],cards));
  }
});

test('Birth guide entries and full readings are distinct and complete for all 22 cards', () => {
  const words = s => s.match(/[a-z]+(?:['’\-][a-z]+)*/gi)?.length || 0;
  for (const row of rows) {
    const n = words([row.meaning,row.example,row.question,row.action].join(' '));
    assert.ok(n >= 110 && n <= 150, row.id + ' reading ' + n);
    assert.ok(words(row.guide) >= 55 && words(row.guide) <= 65, row.id + ' guide ' + words(row.guide));
    assert.ok(row.guide.endsWith('?') && !row.guide.includes(row.meaning),row.id);
  }
});

test('Invalid dates identify the field and explain the correction', () => {
  for (const [date,field,reason] of [
    ['1900-02-29','day',/28 days/], ['2000-02-30','day',/29 days/],
    ['2000-04-31','day',/30 days/], ['9999-03-01','year',/earlier/],
    ['2026-12-28','day',/earlier/], ['88-01-01','year',/four-digit/],
  ]) {
    const result = calculate(date);
    assert.equal(result.field,field);
    assert.match(result.message,reason);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sampleCards, chapters } from '../src/lib/reports.ts';
import samples from '../content/reports/samples.json' with { type: 'json' };
import cards from '../content/cards.json' with { type: 'json' };

const ids = new Set(cards.map((c) => c.id));
test('English report samples include a complete decision, spread, messages and week', () => {
  assert.deepEqual(
    samples.map((s) => s.id),
    ['love', 'career', 'personal'],
  );
  assert.equal(chapters.length, 8);
  for (const s of samples) {
    assert.equal(sampleCards(s, ids).length, 6);
    assert.ok(s.question.length > 0 && s.question.length <= 180);
    assert.ok(s.context.length > 0 && s.context.length <= 300);
    const words = (s.insight + ' ' + s.ask).trim().split(/\s+/).length;
    assert.ok(words >= 80 && words <= 130);
    assert.equal(new Set(s.week).size, 7);
    assert.notEqual(s.scripts[0][1], s.scripts[1][1]);
    assert.equal(
      readFileSync('public/report-samples/' + s.id + '-decision-report.pdf')
        .subarray(0, 5)
        .toString(),
      '%PDF-',
    );
  }
  assert.ok(sampleCards(samples[1], ids)[2].reversed);
});
test('Invalid or incomplete reports fail the build', () => {
  const s = samples[0];
  for (const patch of [
    { cards: Array(6).fill(s.cards[0]) },
    { cards: [...s.cards.slice(1), 'bad-id'] },
    { week: s.week.slice(1) },
    { art: [1, 2, 6] },
    { paths: [s.paths[0], ['']] },
  ]) {
    assert.throws(() => sampleCards({ ...s, ...patch }, ids));
  }
});

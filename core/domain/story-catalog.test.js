import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortStories,
  getStoryDateRange,
  normalizeStorySearch,
  visibleStoryPage
} from './story-catalog.js';

const NOW = new Date('2026-08-23T12:00:00-07:00');
const stories = [
  { id: 'today', title: 'Today', category: 'features', publishedAt: '2026-08-23T09:00:00-07:00' },
  { id: 'this-week', title: 'This week', category: 'fixes', publishedAt: '2026-08-18T09:00:00-07:00' },
  { id: 'last-week', title: 'Last week', category: 'features', publishedAt: '2026-08-12T09:00:00-07:00' },
  { id: 'last-month', title: 'Last month', category: 'ideas', publishedAt: '2026-07-10T09:00:00-07:00' },
  { id: 'last-year', title: 'Last year', category: 'tooling', publishedAt: '2025-03-01T09:00:00-08:00' }
];

test('normalizes unknown route search values', () => {
  assert.deepEqual(normalizeStorySearch({ category: 'nope', sort: 'sideways', range: 'forever' }), {
    category: 'all',
    sort: 'newest',
    range: 'all'
  });
});

test('uses Monday as the start of a story week', () => {
  const [start, end] = getStoryDateRange('this-week', NOW);
  assert.equal(new Date(start).getDay(), 1);
  assert.equal(end - start, 7 * 24 * 60 * 60 * 1000);
});

test('filters by category and date range before sorting', () => {
  assert.deepEqual(
    filterAndSortStories(stories, { category: 'features', range: 'this-week', sort: 'newest' }, NOW).map(story => story.id),
    ['today']
  );
  assert.deepEqual(
    filterAndSortStories(stories, { range: 'last-week', sort: 'oldest' }, NOW).map(story => story.id),
    ['last-week']
  );
});

test('sorts oldest first and exposes page-sized slices', () => {
  const sorted = filterAndSortStories(stories, { sort: 'oldest' }, NOW);
  assert.equal(sorted[0].id, 'last-year');
  assert.deepEqual(visibleStoryPage(sorted, 2, 2).map(story => story.id), ['last-year', 'last-month', 'last-week', 'this-week']);
});

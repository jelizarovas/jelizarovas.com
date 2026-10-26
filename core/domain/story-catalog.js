export const STORY_CATEGORIES = Object.freeze([
  { id: 'features', label: 'Features', description: 'Deep dives into systems and capabilities I built.' },
  { id: 'ideas', label: 'Ideas', description: 'Concepts, RFCs, and architecture experiments.' },
  { id: 'solutions', label: 'Solutions', description: 'Case studies with a problem, a decision, and a result.' },
  { id: 'fixes', label: 'Fixes', description: 'Hard bugs, root-cause investigations, and outage repairs.' },
  { id: 'tooling', label: 'Tooling', description: 'Scripts, extensions, CLIs, and internal automation.' },
  { id: 'insights', label: 'Insights', description: 'Engineering judgment, domain modeling, and lessons from the work.' }
]);

export const STORY_SORTS = Object.freeze([
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' }
]);

export const STORY_DATE_RANGES = Object.freeze([
  { id: 'all', label: 'Any time' },
  { id: 'today', label: 'Today' },
  { id: 'this-week', label: 'This week' },
  { id: 'last-week', label: 'Last week' },
  { id: 'this-month', label: 'This month' },
  { id: 'last-month', label: 'Last month' },
  { id: 'this-year', label: 'This year' },
  { id: 'last-year', label: 'Last year' }
]);

const sortIds = new Set(STORY_SORTS.map(sort => sort.id));
const rangeIds = new Set(STORY_DATE_RANGES.map(range => range.id));

export function normalizeStorySearch(search = {}, categories = STORY_CATEGORIES) {
  const categoryIds = new Set(categories.map(category => category.id));
  return {
    category: categoryIds.has(search.category) ? search.category : 'all',
    sort: sortIds.has(search.sort) ? search.sort : 'newest',
    range: rangeIds.has(search.range) ? search.range : 'all'
  };
}

export function getStoryTimestamp(story) {
  const value = story.publishedAt || story.updatedAt || story.createdAt || '';
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function startOfDay(value) {
  const result = new Date(value);
  result.setHours(0, 0, 0, 0);
  return result;
}

function startOfWeek(value) {
  const result = startOfDay(value);
  const mondayOffset = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - mondayOffset);
  return result;
}

function startOfMonth(value) {
  return new Date(value.getFullYear(), value.getMonth(), 1);
}

function startOfYear(value) {
  return new Date(value.getFullYear(), 0, 1);
}

export function getStoryDateRange(range, now = new Date()) {
  const normalized = rangeIds.has(range) ? range : 'all';
  if (normalized === 'all') return null;

  const today = startOfDay(now);
  if (normalized === 'today') {
    const end = new Date(today);
    end.setDate(end.getDate() + 1);
    return [today.getTime(), end.getTime()];
  }

  if (normalized === 'this-week' || normalized === 'last-week') {
    const start = startOfWeek(today);
    if (normalized === 'last-week') start.setDate(start.getDate() - 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return [start.getTime(), end.getTime()];
  }

  if (normalized === 'this-month' || normalized === 'last-month') {
    const start = startOfMonth(today);
    if (normalized === 'last-month') start.setMonth(start.getMonth() - 1);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    return [start.getTime(), end.getTime()];
  }

  const start = startOfYear(today);
  if (normalized === 'last-year') start.setFullYear(start.getFullYear() - 1);
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + 1);
  return [start.getTime(), end.getTime()];
}

export function filterAndSortStories(stories, search = {}, now = new Date(), categories = STORY_CATEGORIES) {
  const normalized = normalizeStorySearch(search, categories);
  const bounds = getStoryDateRange(normalized.range, now);
  return stories
    .filter(story => normalized.category === 'all' || story.category === normalized.category)
    .filter(story => {
      if (!bounds) return true;
      const timestamp = getStoryTimestamp(story);
      return timestamp >= bounds[0] && timestamp < bounds[1];
    })
    .sort((left, right) => {
      const difference = getStoryTimestamp(right) - getStoryTimestamp(left);
      if (difference !== 0) return normalized.sort === 'oldest' ? -difference : difference;
      return String(left.title || '').localeCompare(String(right.title || ''));
    });
}

export function visibleStoryPage(stories, page, pageSize = 8) {
  const safePage = Math.max(1, Math.trunc(Number(page) || 1));
  const safePageSize = Math.max(1, Math.trunc(Number(pageSize) || 8));
  return stories.slice(0, safePage * safePageSize);
}


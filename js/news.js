const COUNT = 3;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-12-29" → "Tuesday, 29 December 2026", or null if it isn't a real date. */
export function formatDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  // UTC throughout, or readers west of Greenwich would see the day before.
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${WEEKDAYS[date.getUTCDay()]}, ${day} ${MONTHS[month - 1]} ${year}`;
}

function isWebAddress(value) {
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const isText = (value) => typeof value === 'string' && value.trim() !== '';

/**
 * Checks an edition before it goes on the page. Returns null unless it has a real
 * date and three usable stories, so a bad file never replaces a good list.
 */
export function readEdition(data) {
  const date = formatDate(data?.date);
  if (!date || !Array.isArray(data.stories)) return null;
  const stories = data.stories
    .filter((story) => isText(story?.title) && isText(story?.source) && isWebAddress(story?.url))
    .slice(0, COUNT);
  return stories.length === COUNT ? { iso: data.date, date, stories } : null;
}

/** Replaces the stories written into the page with the edition at `url`. */
export async function showNews({ url, date, list }) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const edition = readEdition(await response.json());
  if (!edition) throw new Error(`${url} is not a complete edition`);

  date.dateTime = edition.iso;
  date.textContent = edition.date;
  list.replaceChildren(...edition.stories.map(storyItem));
}

// The stories come from other people's sites, so they go in as text, never as HTML.
function storyItem({ title, source, url }) {
  const link = document.createElement('a');
  link.href = url;
  for (const [className, text] of [['news-title', title], ['news-source', source]]) {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    link.append(span);
  }
  const item = document.createElement('li');
  item.append(link);
  return item;
}

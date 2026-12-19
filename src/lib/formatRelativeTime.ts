const relativeNarrow = new Intl.RelativeTimeFormat('en', {
  numeric: 'auto',
  style: 'narrow',
});

const relativeDay = new Intl.RelativeTimeFormat('en', {
  numeric: 'auto',
  style: 'long',
});

const sameYearDate = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
});

const otherYearDate = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const fullTimestamp = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const msPerDay = 86_400_000;

function toDate(value: Date | string | number): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date;
}

function getCalendarDayDiff(date: Date, now: Date): number {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((startOfToday.getTime() - startOfDate.getTime()) / msPerDay);
}

export function formatRelativeTime(value: Date | string | number, now: Date = new Date()): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }

  const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffSeconds < 45) {
    return 'just now';
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return relativeNarrow.format(-Math.max(1, diffMinutes), 'minute');
  }

  const dayDiff = getCalendarDayDiff(date, now);
  if (dayDiff === 0) {
    const diffHours = Math.floor(diffMinutes / 60);
    return relativeNarrow.format(-Math.max(1, diffHours), 'hour');
  }

  if (dayDiff === 1) {
    const label = relativeDay.format(-1, 'day');
    return `${label.slice(0, 1).toUpperCase()}${label.slice(1)}`;
  }

  if (date.getFullYear() === now.getFullYear()) {
    return sameYearDate.format(date);
  }

  return otherYearDate.format(date);
}

export function formatFullTimestamp(value: Date | string | number): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return fullTimestamp.format(date);
}

export function toIsoTimestamp(value: Date | string | number): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return date.toISOString();
}

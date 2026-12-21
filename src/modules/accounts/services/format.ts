import dayjs from 'dayjs';

/** "2026-11" or "2026-11-05" -> "Nov 2026". */
export const monthLabel = (m: string): string => dayjs(`${m.slice(0, 7)}-01`).format('MMM YYYY');

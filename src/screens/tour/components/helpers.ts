import { Form, HotelRoomConfig } from './types';

export const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const fmtDate = (d: Date) =>
  `${d.getDate()} ${MONTHS[d.getMonth()]}, ${d.getFullYear()}`;

export const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export const norm = (s: string) => (s ? s.trim().toLowerCase() : '');

export const clamp = (n: number, min: number, max: number) =>
  Math.min(Math.max(n, min), max);

export const formatAmount = (val: number | string | null | undefined): string => {
  if (val == null || val === '') return '0';
  let str = String(val).trim();
  str = str.replace(/[₹\s,]/g, '');
  const num = parseFloat(str);
  if (isNaN(num)) return String(val).trim();

  const isNegative = str.startsWith('-');
  const cleanStr = isNegative ? str.slice(1) : str;

  if (cleanStr.includes('.')) {
    const parts = cleanStr.split('.');
    const intPart = parseInt(parts[0], 10) || 0;
    const decPart = parts[1];
    return `${isNegative ? '-' : ''}${intPart.toLocaleString('en-IN')}.${decPart}`;
  }

  return `${isNegative ? '-' : ''}${Math.abs(num).toLocaleString('en-IN')}`;
};

/** Indian digit grouping, e.g. 156255 → ₹1,56,255. Shows ₹0 if null, undefined or <= 0 */
export const inr = (n: number | null | undefined) => {
  if (n == null || isNaN(Number(n)) || Number(n) <= 0) return '₹0';
  const s = String(Math.round(Number(n)));
  if (s.length <= 3) return `₹${s}`;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `₹${rest},${last3}`;
};

export const fallbackImg = (_seed?: string) => '';

export const TODAY = startOfDay(new Date());

export const DEFAULT_DATE = (() => {
  const d = new Date(2026, 9, 28);
  return d.getTime() >= TODAY.getTime() ? d : TODAY;
})();

export const DEFAULT_HOTEL_ROOM: HotelRoomConfig = {
  adults: 2,
  children: 0,
  infants: 0,
  pets: 0,
  childAge: null,
};

export const makeDefaultForm = (tab: string = 'package'): Form => ({
  destination: '',
  from: '',
  to: '',
  checkIn: DEFAULT_DATE,
  checkOut: DEFAULT_DATE,
  date: DEFAULT_DATE,
  guests: tab === 'activity' ? 1 : 2,
  rooms: 1,
  travellers: 1,
  cabin: 'Economy',
  hotelRooms: [{ ...DEFAULT_HOTEL_ROOM }],
});

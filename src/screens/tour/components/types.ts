export type TabKey =
  | 'package'
  | 'hotels'
  | 'homestays'
  | 'cars'
  | 'buses'
  | 'activity'
  | 'trains'
  | 'flight';

export type IconLib = 'mci' | 'ion' | 'feather';
export type SortKey = 'recommended' | 'low' | 'high';
export type StepperKey = 'guests' | 'rooms' | 'travellers';

export interface TabDef {
  key: TabKey;
  label: string;
  lib: IconLib;
  icon: string;
  comingSoon?: boolean;
}

export interface Listing {
  id: string;
  tab: TabKey;
  image: string;
  imageLabel?: string;
  chip: string;
  title: string;
  route?: [string, string];
  meta?: string;
  detail?: string;
  price?: number;
  searchText: string;
  raw?: any;
}

export interface HotelRoomConfig {
  adults: number;
  children: number;
  infants: number;
  pets: number;
  childAge?: number | null;
}

export interface Form {
  destination: string;
  from: string;
  to: string;
  checkIn: Date;
  checkOut: Date;
  date: Date;
  guests: number;
  rooms: number;
  travellers: number;
  cabin: string;
  hotelRooms?: HotelRoomConfig[];
}

export interface Filters {
  sort: SortKey;
  favOnly: boolean;
}

export { TABS } from './TabBar';

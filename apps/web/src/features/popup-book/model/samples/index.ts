import type { PopupBookLocale, PopupBookSpec } from '../types';
import { FOREST_BOOK } from './forest';
import { HAOHAO_BOOK } from './haohao';
import { OCEAN_BOOK } from './ocean';
import { SPACE_BOOK } from './space';
import {
  UNILUMIN_CHRISTMAS_BOOK_EN,
  UNILUMIN_CHRISTMAS_BOOK_ZH,
} from './uniluminChristmas';
import { WESTLAKE_BOOK } from './westlake';

export interface SampleBookEntry {
  id: string;
  title: string;
  subtitle: string;
  titleEn?: string;
  subtitleEn?: string;
  badge?: string;
  coverUrl: string;
  spec: PopupBookSpec;
  specEn?: PopupBookSpec;
}

export const SAMPLE_BOOKS: SampleBookEntry[] = [
  {
    id: 'unilumin-christmas',
    title: UNILUMIN_CHRISTMAS_BOOK_ZH.title,
    subtitle: UNILUMIN_CHRISTMAS_BOOK_ZH.subtitle ?? '',
    titleEn: UNILUMIN_CHRISTMAS_BOOK_EN.title,
    subtitleEn: UNILUMIN_CHRISTMAS_BOOK_EN.subtitle ?? '',
    badge: '中英双语',
    coverUrl: '/popup-book/samples/unilumin-christmas/cover.webp',
    spec: UNILUMIN_CHRISTMAS_BOOK_ZH,
    specEn: UNILUMIN_CHRISTMAS_BOOK_EN,
  },
  {
    id: 'haohao',
    title: HAOHAO_BOOK.title,
    subtitle: HAOHAO_BOOK.subtitle ?? '',
    coverUrl: '/popup-book/samples/haohao/cover.webp',
    spec: HAOHAO_BOOK,
  },
  {
    id: 'ocean',
    title: OCEAN_BOOK.title,
    subtitle: OCEAN_BOOK.subtitle ?? '',
    coverUrl: '/popup-book/samples/ocean/cover.webp',
    spec: OCEAN_BOOK,
  },
  {
    id: 'forest',
    title: FOREST_BOOK.title,
    subtitle: FOREST_BOOK.subtitle ?? '',
    coverUrl: '/popup-book/samples/forest/cover.webp',
    spec: FOREST_BOOK,
  },
  {
    id: 'space',
    title: SPACE_BOOK.title,
    subtitle: SPACE_BOOK.subtitle ?? '',
    coverUrl: '/popup-book/samples/space/cover.webp',
    spec: SPACE_BOOK,
  },
  {
    id: 'westlake',
    title: WESTLAKE_BOOK.title,
    subtitle: WESTLAKE_BOOK.subtitle ?? '',
    coverUrl: '/popup-book/samples/westlake/cover.webp',
    spec: WESTLAKE_BOOK,
  },
];

export const DEFAULT_SAMPLE_ID = 'unilumin-christmas';

export function getSampleBookById(sampleId?: string): SampleBookEntry {
  return SAMPLE_BOOKS.find((entry) => entry.id === sampleId) ?? SAMPLE_BOOKS[0];
}

export function getSampleBookSpec(entry: SampleBookEntry, locale: PopupBookLocale): PopupBookSpec {
  return locale === 'en' && entry.specEn ? entry.specEn : entry.spec;
}

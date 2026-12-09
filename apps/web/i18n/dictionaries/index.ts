import type { Locale } from '../config';
import { type Dictionary, en } from './en';
import { ka } from './ka';

export type { Dictionary };

const DICTIONARIES: Record<Locale, Dictionary> = { en, ka };

export const getDictionary = (locale: Locale): Dictionary => DICTIONARIES[locale];

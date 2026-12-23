import type { Alarm, ScanTarget } from '../types';
import { isPrinted } from './printed';

export const alarmsUsing = ({ id }: Pick<ScanTarget, 'id'>, alarms: Alarm[]) =>
  alarms.filter(({ challenges }) => challenges.some(({ targetIds }) => targetIds.includes(id)));

/** "Work, Gym and Nap" */
export const joinNames = (names: string[]) =>
  names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

export function kindOf({ type, value }: ScanTarget): string {
  if (type === 'nfc') return 'NFC tag';
  if (type === 'barcode') return 'Its own barcode';
  return isPrinted(value) ? 'Code you printed' : 'Its own code';
}

/** "Code you printed, used by Work and Gym" */
export function describeCode(code: ScanTarget, alarms: Alarm[]): string {
  const users = alarmsUsing(code, alarms).map(({ label }) => label);
  return kindOf(code) + (users.length > 0 ? `, used by ${joinNames(users)}` : '');
}

import { nameOf, type Alarm, type ScanTarget } from '../types';
import { joinNames } from '../utils/text';
import { isPrinted } from './printed';

export const alarmsUsing = ({ id }: Pick<ScanTarget, 'id'>, alarms: Alarm[]) =>
  alarms.filter(({ challenges }) => challenges.some(({ targetIds }) => targetIds.includes(id)));

/** The names of the alarms that use a code */
export const usersOf = (code: Pick<ScanTarget, 'id'>, alarms: Alarm[]) =>
  alarmsUsing(code, alarms).map(nameOf);

export function kindOf({ type, value }: ScanTarget): string {
  if (type === 'nfc') return 'NFC tag';
  if (type === 'barcode') return 'Its own barcode';
  return isPrinted(value) ? 'Code you printed' : 'Its own code';
}

/** "Code you printed, used by Work and Gym" */
export function describeCode(code: ScanTarget, alarms: Alarm[]): string {
  const users = usersOf(code, alarms);
  return kindOf(code) + (users.length > 0 ? `, used by ${joinNames(users)}` : '');
}

import { SettingRow } from '../SettingRow';
import { PopupMenu, type MenuOption } from './PopupMenu';

export type SelectProps = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: MenuOption[];
};

/** A row that opens the system's menu to choose one of a few values. */
export function Select({ label, value, onValueChange, options }: SelectProps) {
  const valueLabel = options.find((option) => option.value === value)?.label ?? value;

  return (
    <PopupMenu
      label={label}
      value={valueLabel}
      sections={[{ options, selected: value }]}
      onSelect={onValueChange}
    >
      <SettingRow label={label} value={valueLabel} opens="menu" />
    </PopupMenu>
  );
}

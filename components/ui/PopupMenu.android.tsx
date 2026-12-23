import { MenuView } from '@expo/ui/community/menu';
import { useState } from 'react';
import { View } from 'react-native';

import type { PopupMenuProps } from './PopupMenu';

export function PopupMenu({ label, value, sections, onSelect, children, style }: PopupMenuProps) {
  // The menu shrinks to its content, so tell the content how wide it can be
  const [width, setWidth] = useState<number>();

  return (
    <View style={style} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <MenuView
        actions={sections.map((section, index) => ({
          id: `section${index}`,
          title: section.title ?? '',
          displayInline: true,
          subactions: section.options.map((option) => ({
            id: option.value,
            title: option.label,
            state: option.value === section.selected ? 'on' : 'off',
          })),
        }))}
        onPressAction={({ nativeEvent }) => onSelect(nativeEvent.event)}
      >
        <View
          style={{ width }}
          accessible
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityValue={{ text: value }}
        >
          {children}
        </View>
      </MenuView>
    </View>
  );
}

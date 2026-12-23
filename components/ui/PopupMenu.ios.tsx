import { Host, Menu, RNHostView, Section, Toggle } from '@expo/ui/swift-ui';
import { accessibilityLabel, accessibilityValue } from '@expo/ui/swift-ui/modifiers';

import type { PopupMenuProps } from './PopupMenu';

/** The same as MenuView from @expo/ui, which VoiceOver cannot read the name of. */
export function PopupMenu({ label, value, sections, onSelect, children, style }: PopupMenuProps) {
  return (
    <Host style={style} ignoreSafeArea="all">
      <Menu
        label={
          <RNHostView matchContents boundedByHost>
            <>{children}</>
          </RNHostView>
        }
        modifiers={[accessibilityLabel(label), accessibilityValue(value)]}
      >
        {sections.map((section, index) => (
          <Section key={index} title={section.title}>
            {section.options.map((option) => (
              <Toggle
                key={option.value}
                label={option.label}
                isOn={option.value === section.selected}
                onIsOnChange={() => onSelect(option.value)}
              />
            ))}
          </Section>
        ))}
      </Menu>
    </Host>
  );
}

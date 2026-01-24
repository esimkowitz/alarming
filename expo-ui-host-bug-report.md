# [expo-ui] Host component with matchContents causes content misalignment on initial render

## Summary

When using `@expo/ui/swift-ui` components wrapped in a `Host` with `matchContents`, the SwiftUI content is offset (up and to the left) on initial render. The content only snaps to the correct position after user interaction (e.g., tapping the component).

## Environment

- `@expo/ui`: 0.2.0-beta.9
- `expo`: ~54.0.0
- `react-native`: 0.81.4
- iOS version: 18.x (tested on simulator)
- Xcode: 16.x

## Minimal Reproducible Example

```tsx
import { Host, Picker } from '@expo/ui/swift-ui';
import { StyleSheet, Text, View } from 'react-native';

export function Select({ value, options, onValueChange }) {
  const optionLabels = options.map((o) => o.label);
  const selectedIndex = options.findIndex((o) => o.value === value);

  return (
    <View style={styles.row}>
      <Text style={styles.label}>Select an option</Text>
      <Host matchContents>
        <Picker
          options={optionLabels}
          selectedIndex={selectedIndex >= 0 ? selectedIndex : null}
          onOptionSelected={(e) => onValueChange(options[e.nativeEvent.index].value)}
          variant="menu"
        />
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
  },
  label: {
    fontSize: 17,
  },
});
```

## Expected Behavior

The Picker should render correctly aligned within the row from the initial render.

## Actual Behavior

On initial render, the Picker content appears offset up and to the left of its expected position. After interacting with the component (tapping it), the content jumps to the correct position.

## Attempted Workarounds (all failed)

1. **Fixed dimensions on Host**: Setting explicit `width` and `height` on the Host style
2. **Partial matchContents**: Using `matchContents={{ horizontal: true, vertical: false }}`
3. **useViewportSizeMeasurement**: Using this prop instead of matchContents
4. **Wrapper View**: Wrapping Host in a View with alignment styles
5. **Delayed rendering**: Using `requestAnimationFrame` to delay Host mount
6. **Different components**: Using `ContextMenu` with `Button` trigger instead of `Picker` - same issue occurs

## Additional Context

This issue affects any SwiftUI component wrapped in Host with matchContents, not just Picker. The same behavior was observed with ContextMenu.

The issue appears to be related to how Host measures and positions its SwiftUI content on the initial layout pass.

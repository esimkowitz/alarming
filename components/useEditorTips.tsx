import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  type LayoutChangeEvent,
  type LayoutRectangle,
  Platform,
  type ScrollView,
  type Text,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { sideSaveButton } from '@/constants/Layout';
import {
  type Box,
  nextTip,
  placeSaveTip,
  placeTip,
  scrollFor,
  type Tip,
  type TipPlace,
  TIPS,
} from '@/lib/onboarding/tips';
import { useSettingsStore } from '@/lib/stores/settings';
import { EditorTip } from './EditorTip';
import { usePageLayout } from './usePageLayout';

/** The two halves of the editor, and the parts in them */
type Part = 'when' | 'how' | Exclude<Tip, 'save'>;

const HALVES = { time: 'when', days: 'when', stop: 'when', volume: 'how' } as const;
const MARGIN = 16;
/** How long after a tip is drawn VoiceOver is sent to it, in milliseconds */
const FOCUS_DELAY = 500;

/**
 * The tips for a first alarm, one at a time over the editor. They move nothing, and go once they are
 * finished, skipped or saved past.
 */
export function useEditorTips(isNewAlarm: boolean, canSnooze: boolean) {
  const { insets, window, isWide, width, paddingTop } = usePageLayout();
  const isMotionReduced = useReducedMotion();
  const [tip, setTip] = useState<Tip | null>(() =>
    isNewAlarm && !useSettingsStore.getState().settings.hasSeenTips ? TIPS[0] : null
  );
  const [layouts, setLayouts] = useState<Partial<Record<Part, LayoutRectangle>>>({});
  /** Of the tip drawn last, as another one has another height */
  const [drawn, setDrawn] = useState<{ tip: Tip; height: number } | null>(null);

  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolled = useRef(0);
  const title = useRef<ComponentRef<typeof Text>>(null);

  const finish = () => {
    if (!tip) return;
    setTip(null);
    useSettingsStore.getState().updateSettings({ hasSeenTips: true });
  };

  const height = drawn?.tip === tip ? drawn?.height : undefined;
  const view = { top: paddingTop, bottom: window.height - insets.bottom - MARGIN };

  let part: Box | null = null;
  let place: TipPlace | null = null;
  if (tip === 'save') {
    place = placeSaveTip(height ?? 0, {
      width: window.width - insets.right,
      top: paddingTop,
      buttonAt: Platform.OS === 'ios' && insets.right > 0 ? sideSaveButton(isWide) : undefined,
    });
  } else if (tip) {
    const half = layouts[HALVES[tip]];
    const inHalf = layouts[tip];
    if (half && inHalf) {
      part = { ...inHalf, x: half.x + inHalf.x, y: half.y + inHalf.y };
      place = placeTip(tip, part, height ?? 0, { width, isWide, ...view });
    }
  }

  // Again when something above it changes its height, such as a challenge that was added
  const isReady = place !== null && height !== undefined;
  const top = part && place ? Math.min(part.y, place.top) : 0;
  const bottom = part && place ? Math.max(part.y + part.height, place.top + (height ?? 0)) : 0;
  useEffect(() => {
    if (!tip || !isReady) return;
    // The button to save is always on the screen
    if (tip === 'save') return;
    const y = scrollFor({ top, bottom }, { top: view.top, bottom: view.bottom }, scrolled.current);
    if (y !== scrolled.current) scrollView.current?.scrollTo({ y, animated: !isMotionReduced });
  }, [tip, isReady, top, bottom, view.top, view.bottom, isMotionReduced]);

  useEffect(() => {
    if (!isReady) return;
    // VoiceOver ignores this while the tip is only just drawn, or the page still opens
    const timer = setTimeout(() => {
      if (title.current) AccessibilityInfo.sendAccessibilityEvent(title.current, 'focus');
    }, FOCUS_DELAY);
    return () => clearTimeout(timer);
  }, [tip, isReady]);

  let drawing: ReactNode = null;
  if (tip && place) {
    drawing = (
      <EditorTip
        key={tip}
        tip={tip}
        canSnooze={canSnooze}
        place={place}
        titleRef={title}
        onLayout={({ nativeEvent }) => setDrawn({ tip, height: nativeEvent.layout.height })}
        isHidden={!isReady}
        onNext={() => {
          const next = nextTip(tip);
          if (next) setTip(next);
          else finish();
        }}
        onSkip={finish}
      />
    );
  }

  return {
    finish,
    /** For the `onLayout` of a part. A half is measured on the page, and the others in their half. */
    measure:
      (name: Part) =>
      ({ nativeEvent }: LayoutChangeEvent) => {
        const { layout } = nativeEvent;
        setLayouts((current) => ({ ...current, [name]: layout }));
      },
    scrollProps: {
      ref: scrollView,
      onScroll: ({ nativeEvent }: { nativeEvent: { contentOffset: { y: number } } }) => {
        scrolled.current = nativeEvent.contentOffset.y;
      },
      scrollEventThrottle: 16,
    },
    /** So that the page scrolls to the end of a tip */
    pageHeight: part && isReady ? bottom + MARGIN + insets.bottom : undefined,
    /** Scrolls with the page */
    onPage: tip === 'save' ? null : drawing,
    /** Stays at the button to save, which is in a bar */
    overPage: tip === 'save' ? drawing : null,
  };
}

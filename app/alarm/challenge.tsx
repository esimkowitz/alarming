import { useLocalSearchParams, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BigButton } from '@/components/BigButton';
import { ChallengeIcon } from '@/components/ChallengeIcon';
import { CHALLENGE_KINDS } from '@/components/challenges';
import { Select } from '@/components/ui';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowSideStatus, belowTopEdge } from '@/constants/Layout';
import { PLACES, putChallenge, removeChallenge } from '@/lib/challenges/choose';
import { CHALLENGE_INFO } from '@/lib/challenges/info';
import { useChallengeChoiceStore } from '@/lib/stores/challengeChoice';
import type { Challenge, ChallengeLevel, ChallengeType } from '@/lib/types';

const LEVELS: { level: ChallengeLevel; label: string }[] = [
  { level: 'easy', label: 'Easy' },
  { level: 'medium', label: 'Medium' },
  { level: 'hard', label: 'Hard' },
];

/** Everything about one challenge of an alarm. Leaving it always leads back to the alarm. */
export default function ChallengeSettingsScreen() {
  const router = useRouter();
  const { type, from } = useLocalSearchParams<{ type: ChallengeType; from?: 'list' }>();
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const window = useWindowDimensions();
  const { name, description, levels } = CHALLENGE_INFO[type];

  const { choice, choose } = useChallengeChoiceStore();
  const chosen = choice?.challenges ?? [];
  const found = chosen.findIndex((challenge) => challenge.type === type);
  // Not again after adding it, or the buttons would change while the screen closes
  const [isNew] = useState(found < 0);
  const [challenge, setChallenge] = useState<Challenge>(
    () => chosen[found] ?? { type, level: 'easy', targetIds: [] }
  );
  const [place, setPlace] = useState(found < 0 ? chosen.length : found);
  const others = removeChallenge(chosen, type).length;

  const change = (changed: Challenge, to: number) => {
    setChallenge(changed);
    setPlace(to);
    // One that the alarm has already changes at once, like the sound
    if (!isNew) choose({ challenges: putChallenge(chosen, changed, to) });
  };
  const leave = () => (from === 'list' ? router.dismiss(2) : router.back());

  // Side by side in a window that is wider than it is tall, like an open iPhone Duo
  const isWide = window.width > window.height;
  const width = (window.width - insets.right) / (isWide ? 2 : 1);
  const paddingTop =
    Platform.OS === 'ios' ? (insets.right > 0 ? belowTopEdge(insets.top) : headerHeight) : 0;
  // The chosen level runs under the side column of an iPhone Duo, but not under its status icons
  const rowsTop = insets.right > 0 ? belowSideStatus(isWide) : paddingTop;
  const paddingBottom = insets.bottom + 12;
  const tile = colors.challenges[type];

  const heading = (
    <View style={[styles.heading, { width }]}>
      <View style={[styles.icon, { backgroundColor: tile.background }]}>
        <ChallengeIcon type={type} size={40} color={tile.text} />
      </View>
      <View style={styles.fill}>
        <Text
          accessibilityRole="header"
          style={[styles.name, { color: colors.text }]}
          maxFontSizeMultiplier={1.3}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {name}
        </Text>
        <Text style={[styles.description, { color: colors.text }]}>{description}</Text>
      </View>
    </View>
  );

  const settings = (
    <>
      {levels &&
        LEVELS.map(({ level, label }) => (
          <LevelRow
            key={level}
            label={label}
            example={levels[level]}
            isChosen={challenge.level === level}
            chosenColors={tile}
            rightInset={insets.right}
            onPress={() => change({ ...challenge, level }, place)}
          />
        ))}
      <View style={[styles.rows, { paddingRight: insets.right + 24 }]}>
        {others > 0 && (
          <Select
            label="When you do it"
            value={String(place)}
            onValueChange={(value) => change(challenge, Number(value))}
            options={PLACES.slice(0, others + 1).map((label, index) => ({
              label,
              value: String(index),
            }))}
          />
        )}
        {!isNew && (
          <Pressable
            style={({ pressed }) => [
              styles.remove,
              { borderTopColor: colors.separator },
              pressed && styles.pressed,
            ]}
            onPress={() => {
              choose({ challenges: removeChallenge(chosen, type) });
              leave();
            }}
            accessibilityRole="button"
          >
            <Text style={[styles.strong, { color: colors.destructive }]}>Remove from alarm</Text>
          </Pressable>
        )}
      </View>
    </>
  );

  const actions = (
    <View style={styles.actions}>
      {CHALLENGE_KINDS[type].isBuilt && (
        <Pressable
          style={({ pressed }) => [
            styles.try,
            { borderColor: colors.text },
            pressed && styles.pressed,
          ]}
          onPress={() =>
            router.push({
              pathname: '/alarm/try',
              params: { challenge: JSON.stringify(challenge) },
            })
          }
          accessibilityRole="button"
        >
          <Text style={[styles.strong, { color: colors.text }]} maxFontSizeMultiplier={1.6}>
            Try it
          </Text>
        </Pressable>
      )}
      <BigButton
        title={isNew ? 'Add to alarm' : 'Done'}
        onPress={() => {
          if (isNew) choose({ challenges: putChallenge(chosen, challenge, place) });
          leave();
        }}
      />
    </View>
  );

  if (isWide) {
    return (
      <View style={[styles.wide, { backgroundColor: colors.background }]}>
        <View style={{ width, paddingTop, paddingBottom }}>
          {heading}
          <View style={styles.fill} />
          {actions}
        </View>
        <ScrollView
          contentContainerStyle={{ paddingTop: rowsTop, paddingBottom }}
          contentInsetAdjustmentBehavior="never"
        >
          {settings}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingTop }} contentInsetAdjustmentBehavior="never">
        <View style={{ minHeight: rowsTop - paddingTop }}>{heading}</View>
        {settings}
      </ScrollView>
      <View style={{ width, paddingBottom }}>{actions}</View>
    </View>
  );
}

interface LevelRowProps {
  label: string;
  example: string;
  isChosen: boolean;
  chosenColors: { background: string; text: string };
  /** Its color runs to the edge of the screen, and its words do not */
  rightInset: number;
  onPress: () => void;
}

function LevelRow({ label, example, isChosen, chosenColors, rightInset, onPress }: LevelRowProps) {
  const colors = Colors[useColorScheme()];
  const text = isChosen ? chosenColors.text : colors.text;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.level,
        { paddingRight: rightInset + 24 },
        isChosen && { backgroundColor: chosenColors.background },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: isChosen }}
      accessibilityLabel={`${label}, ${example}`}
    >
      <Text style={[isChosen ? styles.strong : styles.plain, { color: text }]}>{label}</Text>
      <Text style={[styles.example, { color: text }]} numberOfLines={1} adjustsFontSizeToFit>
        {example}
      </Text>
      {/* Always as wide, so that choosing one moves nothing */}
      <Svg width={20} height={20} viewBox="0 0 20 20">
        {isChosen && (
          <Path
            d="M3 11l5 5L17 5"
            fill="none"
            stroke={text}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  wide: {
    flex: 1,
    flexDirection: 'row',
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 24,
  },
  icon: {
    width: 76,
    height: 76,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    ...displayText(44),
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
  level: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingLeft: 24,
    paddingVertical: 8,
  },
  plain: {
    fontFamily: Fonts.regular,
    fontSize: 19,
  },
  strong: {
    fontFamily: Fonts.bold,
    fontSize: 19,
  },
  example: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 17,
    textAlign: 'right',
  },
  rows: {
    marginTop: 16,
    paddingLeft: 24,
  },
  remove: {
    minHeight: 50,
    justifyContent: 'center',
    borderTopWidth: 2,
  },
  pressed: {
    opacity: 0.6,
  },
  actions: {
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  try: {
    minHeight: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BigButton } from '@/components/BigButton';
import { ChallengeIcon } from '@/components/ChallengeIcon';
import { DeleteRow } from '@/components/DeleteRow';
import { OutlineButton } from '@/components/OutlineButton';
import { SettingRow } from '@/components/SettingRow';
import { Select } from '@/components/ui';
import { useAddTag } from '@/components/useAddTag';
import { useColorScheme } from '@/components/useColorScheme';
import { usePageLayout } from '@/components/usePageLayout';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { PAGE_MARGIN, belowSideStatus } from '@/constants/Layout';
import { PLACES, putChallenge, removeChallenge } from '@/lib/challenges/choose';
import { CHALLENGE_INFO } from '@/lib/challenges/info';
import { codesFor, lacksCode, withCode } from '@/lib/challenges/scan';
import { MAX_SENTENCE } from '@/lib/challenges/typing';
import { kindOf } from '@/lib/codes/describe';
import { canReadTags } from '@/lib/codes/readTag';
import { useTargetsStore } from '@/lib/stores';
import { useChallengeChoiceStore } from '@/lib/stores/challengeChoice';
import { useNewCodeStore } from '@/lib/stores/newCode';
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
  const { insets, isWide, width, paddingTop } = usePageLayout();
  const { name, description, levels } = CHALLENGE_INFO[type];

  const { choice, choose } = useChallengeChoiceStore();
  const chosen = choice?.challenges ?? [];
  const found = chosen.findIndex((challenge) => challenge.type === type);
  // Not again after adding it, or the buttons would change while the screen closes
  const [isNew] = useState(found < 0);
  const allCodes = useTargetsStore((state) => state.targets);
  const [challenge, setChallenge] = useState<Challenge>(() =>
    withCode(chosen[found] ?? { type, level: 'easy', targetIds: [] }, allCodes)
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

  // Chosen even while nothing is written yet, when a built-in sentence still stands in
  const isOwn = challenge.text !== undefined;

  const codes = codesFor(type, allCodes);
  const needsCode = lacksCode(challenge, allCodes);
  const isTag = type === 'nfc';
  // Such as an iPad with the alarms of an iPhone
  const canAdd = !isTag || canReadTags;
  const addTag = useAddTag();
  const isAddingCode = useRef(false);
  const addCode = () => {
    isAddingCode.current = true;
    useNewCodeStore.setState({ addedId: null });
    if (isTag) void addTag();
    else router.push({ pathname: '/code/new', params: { purpose: 'scan' } });
  };
  // Coming back with a new code, which is the one that was wanted. One added in Settings is not.
  useFocusEffect(
    useCallback(() => {
      if (!isAddingCode.current) return;
      isAddingCode.current = false;
      const { addedId } = useNewCodeStore.getState();
      if (!addedId) return;
      setChallenge((current) => ({ ...current, targetIds: [addedId] }));
      if (isNew) return;
      const saved = useChallengeChoiceStore.getState().choice?.challenges ?? [];
      choose({
        challenges: saved.map((each) =>
          each.type === type ? { ...each, targetIds: [addedId] } : each
        ),
      });
    }, [type, isNew, choose])
  );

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
          <ChoiceRow
            key={level}
            label={label}
            example={levels[level]}
            isChosen={!isOwn && challenge.level === level}
            chosenColors={tile}
            rightInset={insets.right}
            onPress={() => change({ ...challenge, level, text: undefined }, place)}
          />
        ))}
      {type === 'typing' && (
        <>
          <ChoiceRow
            label="Your own"
            example=""
            isChosen={isOwn}
            chosenColors={tile}
            rightInset={insets.right}
            onPress={() => {
              if (!isOwn) change({ ...challenge, text: '' }, place);
            }}
          />
          {/* Comes and goes with the choice above, so only what is below it moves */}
          {isOwn && (
            <View style={[styles.own, { marginRight: insets.right + PAGE_MARGIN }]}>
              <TextInput
                style={[styles.sentence, { color: colors.text, borderColor: colors.unfilled }]}
                value={challenge.text}
                onChangeText={(text) => change({ ...challenge, text }, place)}
                placeholder="Your sentence"
                placeholderTextColor={colors.secondaryText}
                maxLength={MAX_SENTENCE}
                multiline
                submitBehavior="blurAndSubmit"
                returnKeyType="done"
                accessibilityLabel="Your sentence"
              />
              <Text style={[styles.description, { color: colors.text }]}>
                Capitals and punctuation count.
              </Text>
            </View>
          )}
        </>
      )}
      {codes.map((code) => (
        <ChoiceRow
          key={code.id}
          label={code.name}
          example={kindOf(code)}
          isChosen={challenge.targetIds.includes(code.id)}
          chosenColors={tile}
          rightInset={insets.right}
          onPress={() => change({ ...challenge, targetIds: [code.id] }, place)}
        />
      ))}
      {needsCode && (
        <Text
          style={[
            styles.needsCode,
            { color: colors.text, marginRight: insets.right + PAGE_MARGIN },
          ]}
        >
          {!isTag
            ? 'You need a code first. Use one that’s already on something at home, or print your own.'
            : canAdd
              ? 'You need a tag first. Stick it somewhere you have to stand up to reach, then add it.'
              : 'This device can’t read tags. Remove this challenge to save the alarm.'}
        </Text>
      )}
      <View style={[styles.rows, { paddingRight: insets.right + PAGE_MARGIN }]}>
        {codes.length > 0 && canAdd && (
          <SettingRow
            label={isTag ? 'Use a new tag' : 'Use a new code'}
            opens="screen"
            onPress={addCode}
          />
        )}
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
          <DeleteRow
            title="Remove from alarm"
            onPress={() => {
              choose({ challenges: removeChallenge(chosen, type) });
              leave();
            }}
          />
        )}
      </View>
    </>
  );

  const actions = (
    <View style={styles.actions}>
      {!needsCode && (
        <OutlineButton
          title="Try it"
          onPress={() =>
            router.push({
              pathname: '/alarm/try',
              params: { challenge: JSON.stringify(challenge) },
            })
          }
        />
      )}
      {needsCode ? (
        canAdd && <BigButton title={isTag ? 'Add a tag' : 'Add a code'} onPress={addCode} />
      ) : (
        <BigButton
          title={isNew ? 'Add to alarm' : 'Done'}
          onPress={() => {
            choose({ challenges: putChallenge(chosen, challenge, place) });
            leave();
          }}
        />
      )}
    </View>
  );

  if (isWide) {
    return (
      <View style={[styles.wide, { backgroundColor: colors.background }]}>
        <View style={{ width, paddingTop }}>{heading}</View>
        <View style={{ flex: 1, paddingBottom }}>
          <ScrollView
            contentContainerStyle={{ paddingTop: rowsTop }}
            contentInsetAdjustmentBehavior="never"
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
          >
            {settings}
          </ScrollView>
          <View style={{ paddingRight: insets.right }}>{actions}</View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={{ paddingTop }}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ minHeight: rowsTop - paddingTop }}>{heading}</View>
        {settings}
      </ScrollView>
      <View style={{ width, paddingBottom }}>{actions}</View>
    </View>
  );
}

interface ChoiceRowProps {
  label: string;
  example: string;
  isChosen: boolean;
  chosenColors: { background: string; text: string };
  /** Its color runs to the edge of the screen, and its words do not */
  rightInset: number;
  onPress: () => void;
}

/** A level or a code */
function ChoiceRow({
  label,
  example,
  isChosen,
  chosenColors,
  rightInset,
  onPress,
}: ChoiceRowProps) {
  const colors = Colors[useColorScheme()];
  const text = isChosen ? chosenColors.text : colors.text;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.level,
        { paddingRight: rightInset + PAGE_MARGIN },
        isChosen && { backgroundColor: chosenColors.background },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: isChosen }}
      accessibilityLabel={`${label}, ${example}`}
    >
      <Text
        style={[styles.label, isChosen ? styles.strong : styles.plain, { color: text }]}
        numberOfLines={1}
      >
        {label}
      </Text>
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
    paddingHorizontal: PAGE_MARGIN,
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
    paddingLeft: PAGE_MARGIN,
    paddingVertical: 8,
  },
  label: {
    flexShrink: 1,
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
  own: {
    marginLeft: PAGE_MARGIN,
    marginTop: 12,
    gap: 8,
  },
  sentence: {
    fontFamily: Fonts.regular,
    fontSize: 19,
    minHeight: 84,
    borderWidth: 2,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  needsCode: {
    fontFamily: Fonts.regular,
    fontSize: 19,
    marginLeft: PAGE_MARGIN,
  },
  rows: {
    marginTop: 16,
    paddingLeft: PAGE_MARGIN,
  },
  pressed: {
    opacity: 0.6,
  },
  actions: {
    gap: 12,
    paddingHorizontal: PAGE_MARGIN,
    paddingTop: 12,
  },
});

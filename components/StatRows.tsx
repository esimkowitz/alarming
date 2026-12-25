import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import Colors, { bandFor } from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { CHALLENGE_INFO } from '@/lib/challenges/info';
import { describeAlarm, describeChallenge } from '@/lib/mornings/describe';
import {
  WEEKDAYS,
  type AlarmStats,
  type ChallengeStats,
  type Comparisons,
  type Overall,
} from '@/lib/mornings/details';
import type { DateKey } from '@/lib/mornings/stats';
import type { Alarm } from '@/lib/types';
import { count, describeDuration, formatTime } from '@/lib/utils/time';
import { ChallengeIcon } from './ChallengeIcon';
import { SettingRow } from './SettingRow';
import { useColorScheme } from './useColorScheme';

const MARK = 40;

export function AlarmStatRows({ stats }: { stats: AlarmStats<Alarm>[] }) {
  const { bands } = Colors[useColorScheme()];
  if (stats.length === 0) return null;

  return (
    <Section title="Your alarms" values="Time to get up">
      {stats.map(({ alarm, getUp, ...rest }) => {
        const { hour, minute, id, label } = alarm;
        const { background, text } = bands[bandFor(hour, minute)];
        return (
          <StatRow
            key={id}
            color={background}
            mark={
              <Svg
                width={MARK}
                height={MARK}
                viewBox="-20 -20 40 40"
                fill="none"
                stroke={text}
                strokeWidth={2.6}
                strokeLinecap="round"
              >
                <Circle r={12} />
                <Path d="M0 0V-4.5" transform={`rotate(${hour * 30 + minute / 2})`} />
                <Path d="M0 0V-7.5" transform={`rotate(${minute * 6})`} />
              </Svg>
            }
            title={`${label}, ${formatTime(hour, minute)}`}
            value={getUp}
            spokenValue="to get up"
            text={describeAlarm(rest)}
          />
        );
      })}
    </Section>
  );
}

export function ChallengeStatRows({ stats }: { stats: ChallengeStats[] }) {
  const { challenges } = Colors[useColorScheme()];
  if (stats.length === 0) return null;

  return (
    <Section title="Your challenges" values="Time to solve">
      {stats.map((challenge) => {
        const { type, level, time, codeIsOftenMissing } = challenge;
        const { background, text } = challenges[type];
        return (
          <StatRow
            key={`${type}-${level}`}
            color={background}
            mark={<ChallengeIcon type={type} size={24} color={text} />}
            title={[CHALLENGE_INFO[type].name, level].filter(Boolean).join(', ')}
            value={time}
            spokenValue="to solve"
            text={describeChallenge(challenge)}
            advice={
              codeIsOftenMissing
                ? type === 'nfc'
                  ? 'The tag is often missing. Replace it or move it.'
                  : 'The code is often missing. Print it again or move it.'
                : undefined
            }
          />
        );
      })}
    </Section>
  );
}

function describeDay(day: DateKey): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(year !== new Date().getFullYear() && { year: 'numeric' }),
  });
}

interface OverallRowsProps {
  overall: Overall;
  weekdays: Comparisons['weekdays'];
}

export function OverallRows({ overall, weekdays }: OverallRowsProps) {
  const { snoozing, fastest, longestWithoutSnooze } = overall;
  const facts = [
    fastest && [
      'Fastest morning',
      `${describeDuration(fastest.time)}, ${describeDay(fastest.day)}`,
    ],
    weekdays && ['Best weekday', WEEKDAYS[weekdays.fastest.value]],
    weekdays && ['Slowest weekday', WEEKDAYS[weekdays.slowest.value]],
    ['Spent snoozing', snoozing > 0 ? describeDuration(snoozing) : 'No time at all'],
    longestWithoutSnooze > 0 && [
      'Longest run without a snooze',
      count(longestWithoutSnooze, 'morning'),
    ],
  ].filter((fact) => !!fact);

  return (
    <Section title="All mornings">
      {facts.map(([label, value]) => (
        <Fact key={label} label={label} value={value} />
      ))}
    </Section>
  );
}

export function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${label}, ${value}`}>
      <SettingRow label={label} value={value} />
    </View>
  );
}

interface SectionProps {
  title: string;
  /** What the numbers on the right are */
  values?: string;
  children: ReactNode;
}

export function Section({ title, values, children }: SectionProps) {
  const colors = Colors[useColorScheme()];
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Text
          accessibilityRole="header"
          style={[styles.sectionTitle, { color: colors.text }]}
          maxFontSizeMultiplier={1.4}
        >
          {title}
        </Text>
        {/* Each row says it for VoiceOver */}
        {values && (
          <Text accessible={false} style={[styles.values, { color: colors.text }]}>
            {values}
          </Text>
        )}
      </View>
      {children}
    </View>
  );
}

interface StatRowProps {
  /** Decoration, on a circle of this color */
  mark: ReactNode;
  color: string;
  title: string;
  /** In milliseconds */
  value: number | null;
  /** Follows the value for VoiceOver */
  spokenValue: string;
  text: string;
  advice?: string;
}

function StatRow({ mark, color, title, value, spokenValue, text, advice }: StatRowProps) {
  const colors = Colors[useColorScheme()];
  const time = value === null ? '–' : describeDuration(value);
  const spokenTitle = value === null ? title : `${title}, ${time} ${spokenValue}`;

  return (
    <View
      style={[styles.row, { borderTopColor: colors.separator }]}
      accessible
      accessibilityLabel={[`${spokenTitle}.`, text, advice].filter(Boolean).join(' ')}
    >
      <View style={[styles.mark, { backgroundColor: color }]}>{mark}</View>
      <View style={styles.words}>
        <View style={styles.titleLine}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.value, { color: colors.text }]}>{time}</Text>
        </View>
        <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
        {advice && <Text style={[styles.advice, { color: colors.tint }]}>{advice}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 32,
  },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    ...displayText(26),
  },
  values: {
    fontFamily: Fonts.regular,
    fontSize: 15,
  },
  row: {
    flexDirection: 'row',
    gap: 14,
    borderTopWidth: 2,
    paddingVertical: 12,
  },
  mark: {
    width: MARK,
    height: MARK,
    borderRadius: MARK / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: {
    flex: 1,
    gap: 2,
  },
  titleLine: {
    flexDirection: 'row',
    // With large text, the value moves below a title that leaves it no room
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 16,
  },
  title: {
    flexShrink: 1,
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  value: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    lineHeight: 23,
  },
  advice: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 23,
  },
});

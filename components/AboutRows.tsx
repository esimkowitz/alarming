import * as Application from 'expo-application';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Linking } from 'react-native';

import { Links } from '@/constants/Links';
import { SettingRow } from './SettingRow';

const VERSION = `${Application.nativeApplicationVersion} (${Application.nativeBuildVersion})`;

export function AboutRows() {
  const router = useRouter();

  return (
    <>
      <SettingRow
        label="Show the welcome again"
        opens="screen"
        onPress={() => router.push('/welcome')}
      />
      <LinkRow label="Help and contact" url={Links.support} />
      <LinkRow label="Privacy" url={Links.privacy} />
      <LinkRow label="Terms" url={Links.terms} />
      <LinkRow label="Read the source code" url={Links.source} />
      <SettingRow
        label="Licenses"
        opens="screen"
        onPress={() => router.push('/settings/licenses')}
      />
      <VersionRow />
    </>
  );
}

interface LinkRowProps {
  label: string;
  url: string;
}

export function LinkRow({ label, url }: LinkRowProps) {
  return (
    <SettingRow
      label={label}
      opens="website"
      onPress={() => void Linking.openURL(url).catch(console.error)}
    />
  );
}

/** Copies the version, to paste into a message to us. */
function VersionRow() {
  const [copies, setCopies] = useState(0);

  useEffect(() => {
    if (copies === 0) return;
    const timer = setTimeout(() => setCopies(0), 2000);
    return () => clearTimeout(timer);
  }, [copies]);

  const copy = async () => {
    await Clipboard.setStringAsync(VERSION);
    setCopies((count) => count + 1);
    AccessibilityInfo.announceForAccessibility('Copied');
  };

  return (
    <SettingRow
      label="Version"
      value={copies > 0 ? 'Copied' : VERSION}
      hint="Copies it"
      onPress={() => void copy().catch(console.error)}
    />
  );
}

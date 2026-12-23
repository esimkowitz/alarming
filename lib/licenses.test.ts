import { paragraphs } from './licenses';

const LONG = 'Permission is hereby granted, free of charge, to any person obtaining';

test('joins lines that were only broken to fit 80 columns', () => {
  expect(paragraphs(`MIT License\n\n${LONG}\n   a copy of this software`)).toEqual([
    'MIT License',
    `${LONG} a copy of this software`,
  ]);
});

test('keeps short lines, lists and copyright lines apart', () => {
  expect(paragraphs('Apache License\n  Version 2.0')).toEqual(['Apache License\nVersion 2.0']);
  for (const next of ['* Redistributions', '2. Grant', '(b) You must', 'Copyright 2020 Ann']) {
    expect(paragraphs(`${LONG}\n  ${next}`)).toEqual([`${LONG}\n${next}`]);
  }
});

test('keeps every word', () => {
  const words = (text: string) => text.split(/\s+/).filter(Boolean);
  const text = `One\n\n\n  two ${LONG}\nthree\n - four\n`;
  expect(words(paragraphs(text).join(' '))).toEqual(words(text));
});

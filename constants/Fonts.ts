import { Platform } from 'react-native';

/** Bundled in app.json. The names are the fonts' own, so they match on both platforms. */
export const Fonts = {
  /** Times, headlines and the main button */
  display: 'BagelFatOne-Regular',
  regular: 'AtkinsonHyperlegibleNext-Regular',
  semibold: 'AtkinsonHyperlegibleNext-SemiBold',
  bold: 'AtkinsonHyperlegibleNext-Bold',
};

/**
 * Text in the display font. Its letters have long tails, and Android cuts off
 * whatever leaves the line, so lines have to be taller there.
 */
export const displayText = (fontSize: number) => ({
  fontFamily: Fonts.display,
  fontSize,
  lineHeight: Math.round(fontSize * (Platform.OS === 'android' ? 1.36 : 1.18)),
});

/** The size of most text in the app */
export const bodyText = { fontFamily: Fonts.regular, fontSize: 17 };
export const boldText = { fontFamily: Fonts.bold, fontSize: 17 };

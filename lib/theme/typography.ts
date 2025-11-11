export const fonts = {
  heading: 'OldStandardTT_700Bold',
  body: 'Manrope_400Regular',
  bodyStrong: 'Manrope_600SemiBold',
  script: 'Pacifico_400Regular',
} as const;

export const type = {
  holeTitle: {
    fontFamily: fonts.heading,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: 0.5,
  },
  playerName: {
    fontFamily: fonts.bodyStrong,
    fontSize: 22,
    lineHeight: 26,
  },
  strokesLabel: {
    fontFamily: fonts.bodyStrong,
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: 0.15,
  },
  uiLabel: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 20,
  },
  small: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 18,
  },
  scriptEmphasis: {
    fontFamily: fonts.script,
    fontSize: 22,
    lineHeight: 26,
  },
} as const;

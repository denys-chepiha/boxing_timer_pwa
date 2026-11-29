export type ThemeColors = {
  background: string;
  backgroundElevated: string;
  card: string;
  cardStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  border: string;
  borderStrong: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  surface: string;
  surfaceStrong: string;
  surfaceMuted: string;
  input: string;
  overlay: string;
  shadow: string;
};

export type AppTheme = {
  isDark: boolean;
  colors: ThemeColors;
};

export const lightTheme: AppTheme = {
  isDark: false,
  colors: {
    background: '#F5F4EF',
    backgroundElevated: '#ECEBE5',
    card: '#FDFCF8',
    cardStrong: '#F1F0EA',
    text: '#171714',
    textMuted: '#55554D',
    textSubtle: '#62625A',
    primary: '#B93817',
    primarySoft: '#FFE2D6',
    primaryText: '#FFFFFF',
    border: '#D6D5CD',
    borderStrong: '#ADAEA2',
    danger: '#AB2E27',
    dangerSoft: '#FBE4DF',
    success: '#206444',
    successSoft: '#E1EDE1',
    warning: '#865508',
    warningSoft: '#FFF0BD',
    surface: '#F1F0EA',
    surfaceStrong: '#E7E6DF',
    surfaceMuted: '#D8D7CF',
    input: '#FDFCF8',
    overlay: 'rgba(18,18,15,.62)',
    shadow: '0 14px 40px rgba(20,20,16,.14)',
  },
};

export const darkTheme: AppTheme = {
  isDark: true,
  colors: {
    background: '#181916',
    backgroundElevated: '#20211D',
    card: '#252621',
    cardStrong: '#2D2E29',
    text: '#F5F4ED',
    textMuted: '#C1C1B7',
    textSubtle: '#ADAEA2',
    primary: '#FF805E',
    primarySoft: '#4A2B20',
    primaryText: '#191613',
    border: '#42433A',
    borderStrong: '#626356',
    danger: '#FF8C7A',
    dangerSoft: '#472720',
    success: '#86D2A4',
    successSoft: '#263B2B',
    warning: '#F4C14E',
    warningSoft: '#463B21',
    surface: '#2B2C26',
    surfaceStrong: '#373830',
    surfaceMuted: '#44453C',
    input: '#20211C',
    overlay: 'rgba(7,7,6,.78)',
    shadow: '0 18px 44px rgba(0,0,0,.25)',
  },
};

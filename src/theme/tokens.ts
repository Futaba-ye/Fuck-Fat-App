export type ThemeName = 'pink' | 'yellow' | 'green';

export interface ThemeColors {
  paper: string;
  paperLine: string;
  card: string;
  cardAlt: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  accentWarm: string;
  ink: string;
  inkSub: string;
  inkMuted: string;
  deficit: string;
  deficitSoft: string;
  deficitBar: string;
  surplus: string;
  surplusSoft: string;
  infoSoft: string;
  border: string;
  divider: string;
  shadow: string;
  white: string;
  danger: string;
}

export const themes: Record<ThemeName, ThemeColors> = {
  pink: {
    paper: '#FFEDF1',
    paperLine: '#F5D5DF',
    card: '#FFFBFD',
    cardAlt: '#FFF4F7',
    accent: '#FF96AC',
    accentStrong: '#F06A8E',
    accentSoft: '#FFE2EC',
    accentWarm: '#FFE8DF',
    ink: '#2E161C',
    inkSub: '#7B5E66',
    inkMuted: '#B2979F',
    deficit: '#2E7D4F',
    deficitSoft: '#E3F6EA',
    deficitBar: '#86D4A7',
    surplus: '#E2554A',
    surplusSoft: '#FDE7E5',
    infoSoft: '#EAF3FC',
    border: '#2E161C',
    divider: '#E8CBD4',
    shadow: '#2E161C',
    white: '#FFFFFF',
    danger: '#E2554A',
  },
  yellow: {
    paper: '#FDF7E2',
    paperLine: '#EFE6C8',
    card: '#FFFBEF',
    cardAlt: '#FAF2D7',
    accent: '#FFD83B',
    accentStrong: '#F0B90B',
    accentSoft: '#FFF0B3',
    accentWarm: '#FDE9C8',
    ink: '#2B2620',
    inkSub: '#7A705F',
    inkMuted: '#B3A896',
    deficit: '#2E7D4F',
    deficitSoft: '#E3F6EA',
    deficitBar: '#86D4A7',
    surplus: '#E2554A',
    surplusSoft: '#FDE7E5',
    infoSoft: '#EAF3FC',
    border: '#2B2620',
    divider: '#E5DAC0',
    shadow: '#2B2620',
    white: '#FFFFFF',
    danger: '#E2554A',
  },
  green: {
    paper: '#EDF7EA',
    paperLine: '#D6EBD0',
    card: '#F7FCF5',
    cardAlt: '#E5F5E1',
    accent: '#5FD35F',
    accentStrong: '#3EB849',
    accentSoft: '#D3F3D3',
    accentWarm: '#E6F4D7',
    ink: '#1F3322',
    inkSub: '#5F7563',
    inkMuted: '#99B09D',
    deficit: '#2E7D4F',
    deficitSoft: '#DCF4E3',
    deficitBar: '#62C887',
    surplus: '#E2554A',
    surplusSoft: '#FDE7E5',
    infoSoft: '#EAF3FC',
    border: '#1F3322',
    divider: '#C9E1C4',
    shadow: '#1F3322',
    white: '#FFFFFF',
    danger: '#E2554A',
  },
};

export const fontFamilies = {
  comic: 'ZCOOLKuaiLe_400Regular',
  number: 'Baloo2_800ExtraBold',
  numberBold: 'Baloo2_700Bold',
} as const;

export const fontSizes = {
  tag: 11,
  caption: 12,
  sub: 13,
  dish: 15,
  kcal: 18,
  section: 17,
  title: 24,
  hero: 42,
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  pill: 999,
} as const;

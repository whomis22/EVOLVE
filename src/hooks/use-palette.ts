import { paletteFor, type Palette } from '@/constants/theme';
import { useStore } from '@/store/store';

/** Colours for the signed-in account: pink for women's accounts, blue for men's. */
export function usePalette(): Palette {
  const { state } = useStore();
  return paletteFor(state.profile.theme);
}

import { create } from 'zustand';

/**
 * The Lahore area the visitor is browsing. Shared so picking an area in the hero search bar also
 * re-targets the homepage's featured spot (and vice versa). '' means all areas.
 */
interface DiscoveryAreaState {
  area: string;
  setArea: (area: string) => void;
}

export const useDiscoveryArea = create<DiscoveryAreaState>((set) => ({
  area: '',
  setArea: (area) => set({ area: area === 'all' ? '' : area }),
}));

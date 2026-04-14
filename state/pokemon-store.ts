import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { fetchPokemonDetail, fetchPokemonList, fetchPokemonTypes } from '@/services/api/pokemon-api';
import type { PokemonDetail, PokemonListItem, PokemonSpecialFilter, PokemonType } from '@/types/pokemon';

const PAGE_SIZE = 24;

type FetchMode = 'replace' | 'append';

interface PokemonState {
  items: PokemonListItem[];
  total: number;
  nextOffset: number | null;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  query: string;
  selectedTypes: PokemonType[];
  specialFilter: PokemonSpecialFilter;
  availableTypes: PokemonType[];
  detailCache: Record<number, PokemonDetail>;
  favorites: Record<number, true>;
  hydrated: boolean;
  setHydrated: () => void;
  setQuery: (query: string) => void;
  setSpecialFilter: (value: PokemonSpecialFilter) => void;
  toggleType: (type: PokemonType) => void;
  clearFilters: () => void;
  toggleFavorite: (id: number) => void;
  loadTypes: () => Promise<void>;
  loadPokemon: (mode?: FetchMode) => Promise<void>;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
  getPokemonDetail: (id: number) => Promise<PokemonDetail>;
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong while fetching pokemon.';
}

export const usePokemonStore = create<PokemonState>()(
  persist(
    (set, get) => ({
      items: [],
      total: 0,
      nextOffset: 0,
      loading: false,
      loadingMore: false,
      error: null,
      query: '',
      selectedTypes: [],
      specialFilter: 'all',
      availableTypes: [],
      detailCache: {},
      favorites: {},
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),
      setQuery: (query) => set({ query }),
      setSpecialFilter: (value) => set({ specialFilter: value }),
      toggleType: (type) => {
        const selected = get().selectedTypes;
        const next = selected.includes(type)
          ? selected.filter((current) => current !== type)
          : [...selected, type];
        set({ selectedTypes: next });
      },
      clearFilters: () => set({ query: '', selectedTypes: [], specialFilter: 'all' }),
      toggleFavorite: (id) => {
        const favorites = { ...get().favorites };
        if (favorites[id]) {
          delete favorites[id];
        } else {
          favorites[id] = true;
        }
        set({ favorites });
      },
      loadTypes: async () => {
        if (get().availableTypes.length > 0) {
          return;
        }
        try {
          const availableTypes = await fetchPokemonTypes();
          set({ availableTypes });
        } catch {
          set({ availableTypes: [] });
        }
      },
      loadPokemon: async (mode = 'replace') => {
        const state = get();
        const offset = mode === 'append' ? state.nextOffset ?? 0 : 0;

        if (mode === 'append' && (state.nextOffset === null || state.loadingMore)) {
          return;
        }

        set(
          mode === 'append'
            ? { loadingMore: true, error: null }
            : { loading: true, error: null, nextOffset: 0 }
        );

        try {
          const response = await fetchPokemonList({
            limit: PAGE_SIZE,
            offset,
            search: state.query.trim() || undefined,
            types: state.selectedTypes.length > 0 ? state.selectedTypes : undefined,
            specialFilter: state.specialFilter,
          });

          set((current) => ({
            items: mode === 'append' ? [...current.items, ...response.data] : response.data,
            total: response.total,
            nextOffset: response.nextOffset,
            loading: false,
            loadingMore: false,
            error: null,
          }));
        } catch (error) {
          set({
            loading: false,
            loadingMore: false,
            error: toErrorMessage(error),
          });
        }
      },
      refresh: async () => {
        await get().loadPokemon('replace');
      },
      loadMore: async () => {
        await get().loadPokemon('append');
      },
      getPokemonDetail: async (id) => {
        const cached = get().detailCache[id];
        if (cached) {
          return cached;
        }

        const detail = await fetchPokemonDetail(id);
        set((state) => ({
          detailCache: {
            ...state.detailCache,
            [id]: detail,
          },
        }));
        return detail;
      },
    }),
    {
      name: 'pokedex-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        favorites: state.favorites,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    }
  )
);

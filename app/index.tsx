import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { FilterPanel } from '@/components/pokemon/filter-panel';
import { PokemonCard } from '@/components/pokemon/pokemon-card';
import { SearchInput } from '@/components/pokemon/search-input';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { usePokemonStore } from '@/state/pokemon-store';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PokemonHomeScreen() {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState('');
  const logoRotate = useRef(new Animated.Value(0)).current;

  const items = usePokemonStore((state) => state.items);
  const total = usePokemonStore((state) => state.total);
  const error = usePokemonStore((state) => state.error);
  const loading = usePokemonStore((state) => state.loading);
  const loadingMore = usePokemonStore((state) => state.loadingMore);
  const query = usePokemonStore((state) => state.query);
  const selectedTypes = usePokemonStore((state) => state.selectedTypes);
  const specialFilter = usePokemonStore((state) => state.specialFilter);
  const favorites = usePokemonStore((state) => state.favorites);
  const availableTypes = usePokemonStore((state) => state.availableTypes);
  const nextOffset = usePokemonStore((state) => state.nextOffset);
  const setQuery = usePokemonStore((state) => state.setQuery);
  const setSpecialFilter = usePokemonStore((state) => state.setSpecialFilter);
  const toggleFavorite = usePokemonStore((state) => state.toggleFavorite);
  const loadPokemon = usePokemonStore((state) => state.loadPokemon);
  const loadMore = usePokemonStore((state) => state.loadMore);
  const loadTypes = usePokemonStore((state) => state.loadTypes);
  const toggleType = usePokemonStore((state) => state.toggleType);
  const clearFilters = usePokemonStore((state) => state.clearFilters);

  const debouncedSearch = useDebouncedValue(searchInput, 350);

  useEffect(() => {
    loadTypes();
  }, [loadTypes]);

  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  useEffect(() => {
    setQuery(debouncedSearch);
  }, [debouncedSearch, setQuery]);

  useEffect(() => {
    loadPokemon('replace');
  }, [loadPokemon, query, selectedTypes, specialFilter]);

  useEffect(() => {
    const sequence = Animated.sequence([
      Animated.timing(logoRotate, {
        toValue: 0.1,
        duration: 200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(logoRotate, {
        toValue: -0.1,
        duration: 200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(logoRotate, {
        toValue: 0.06,
        duration: 160,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(logoRotate, {
        toValue: 0,
        duration: 180,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.delay(1000),
    ]);

    const loop = Animated.loop(sequence);
    loop.start();

    return () => {
      loop.stop();
    };
  }, [logoRotate]);

  const logoRotationStyle = {
    transform: [
      {
        rotate: logoRotate.interpolate({
          inputRange: [-1, 1],
          outputRange: ['-20deg', '20deg'],
        }),
      },
    ],
  };

  const titleText = useMemo(() => {
    if (selectedTypes.length === 0 && !query) {
      return `${total || 0} registered creatures`;
    }
    return `${items.length} matches`; 
  }, [items.length, query, selectedTypes.length, total]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <View style={styles.headerRow}>
          <View style={styles.brandRow}>
            <Animated.View style={[styles.pokeball, logoRotationStyle]}>
              <View style={styles.pokeballTop} />
              <View style={styles.pokeballBottom} />
              <View style={styles.pokeballStripe} />
              <View style={styles.pokeballCoreOuter}>
                <View style={styles.pokeballCoreInner} />
              </View>
            </Animated.View>
            <View>
              <Text style={styles.heading}>Pokedex</Text>
              <Text style={styles.subheading}>{titleText}</Text>
            </View>
          </View>
          <View style={styles.actions}>
            <Pressable style={styles.iconButton} onPress={() => router.push('/filters')}>
              <Ionicons name="options-outline" size={20} color="#F8FAFC" />
            </Pressable>
            <Pressable style={styles.iconButton} onPress={() => router.push('/favorites')}>
              <Ionicons name="heart" size={20} color="#F43F5E" />
            </Pressable>
          </View>
        </View>

        <SearchInput value={searchInput} onChangeText={setSearchInput} />
        <FilterPanel
          selectedTypes={selectedTypes}
          availableTypes={availableTypes}
          specialFilter={specialFilter}
          onToggleType={toggleType}
          onChangeSpecialFilter={setSpecialFilter}
        />

        <Pressable style={styles.clearButton} onPress={clearFilters}>
          <Text style={styles.clearButtonText}>Clear Search & Filters</Text>
        </Pressable>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#38BDF8" />
          </View>
        ) : error ? (
          <View style={styles.centerBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={() => loadPokemon('replace')}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={items}
            numColumns={2}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            columnWrapperStyle={styles.gridRow}
            renderItem={({ item }) => (
              <View style={styles.gridItem}>
                <PokemonCard
                  item={item}
                  favorite={Boolean(favorites[item.id])}
                  onPress={() =>
                    router.push({
                      pathname: '/pokemon/[id]',
                      params: { id: String(item.id) },
                    })
                  }
                  onToggleFavorite={() => toggleFavorite(item.id)}
                />
              </View>
            )}
            ListFooterComponent={
              <View style={styles.footerWrap}>
                {loadingMore ? <ActivityIndicator size="small" color="#22D3EE" /> : null}
                {nextOffset !== null && !loadingMore ? (
                  <Pressable style={styles.loadMoreButton} onPress={() => loadMore()}>
                    <Text style={styles.loadMoreButtonText}>Load More</Text>
                  </Pressable>
                ) : null}
              </View>
            }
            ListEmptyComponent={<Text style={styles.emptyText}>No pokemon matched your filters.</Text>}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#020617',
  },
  page: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pokeball: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#0B1220',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pokeballTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
    backgroundColor: '#EF4444',
  },
  pokeballBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
    backgroundColor: '#FFFFFF',
  },
  pokeballStripe: {
    position: 'absolute',
    top: '46%',
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#0B1220',
  },
  pokeballCoreOuter: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#0B1220',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  pokeballCoreInner: {
    width: 5,
    height: 5,
    borderRadius: 999,
    backgroundColor: '#CBD5E1',
  },
  heading: {
    color: '#F8FAFC',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  subheading: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  clearButton: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  clearButtonText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    paddingTop: 6,
    paddingBottom: 50,
  },
  gridRow: {
    gap: 10,
  },
  gridItem: {
    flex: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    gap: 14,
  },
  errorText: {
    color: '#FCA5A5',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
  },
  retryButton: {
    borderRadius: 12,
    backgroundColor: '#1D4ED8',
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  retryButtonText: {
    color: '#E0E7FF',
    fontWeight: '700',
  },
  footerWrap: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  loadMoreButton: {
    borderRadius: 999,
    backgroundColor: '#EF4444',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  loadMoreButtonText: {
    color: '#FEE2E2',
    fontWeight: '800',
  },
  emptyText: {
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
    fontWeight: '600',
  },
});

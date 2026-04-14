import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PokemonCard } from '@/components/pokemon/pokemon-card';
import { usePokemonStore } from '@/state/pokemon-store';
import type { PokemonListItem } from '@/types/pokemon';

export default function FavoritesScreen() {
  const router = useRouter();
  const items = usePokemonStore((state) => state.items);
  const favorites = usePokemonStore((state) => state.favorites);
  const toggleFavorite = usePokemonStore((state) => state.toggleFavorite);
  const detailCache = usePokemonStore((state) => state.detailCache);
  const getPokemonDetail = usePokemonStore((state) => state.getPokemonDetail);
  const [extraItems, setExtraItems] = useState<PokemonListItem[]>([]);

  const favoriteIds = useMemo(
    () => Object.keys(favorites).map((id) => Number(id)).filter((id) => Number.isFinite(id)),
    [favorites]
  );

  useEffect(() => {
    let active = true;

    async function hydrateMissingFavorites() {
      const known = new Set(items.map((item) => item.id));
      const missing = favoriteIds.filter((id) => !known.has(id));

      if (missing.length === 0) {
        if (active) {
          setExtraItems([]);
        }
        return;
      }

      const details = await Promise.all(
        missing.map(async (id) => {
          try {
            const detail = detailCache[id] || (await getPokemonDetail(id));
            return {
              id: detail.id,
              name: detail.name,
              imageUrl: detail.imageUrl,
              types: detail.types,
            } as PokemonListItem;
          } catch {
            return null;
          }
        })
      );

      if (active) {
        setExtraItems(details.filter((item): item is PokemonListItem => item !== null));
      }
    }

    hydrateMissingFavorites();

    return () => {
      active = false;
    };
  }, [detailCache, favoriteIds, getPokemonDetail, items]);

  const favoriteItems = useMemo(
    () =>
      [...items, ...extraItems]
        .filter((item) => Boolean(favorites[item.id]))
        .filter((item, index, array) => array.findIndex((candidate) => candidate.id === item.id) === index),
    [extraItems, favorites, items]
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <Text style={styles.heading}>Favorites</Text>
        <Text style={styles.subheading}>{favoriteItems.length} saved creatures</Text>

        <FlatList
          data={favoriteItems}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <PokemonCard
              item={item}
              favorite
              onPress={() =>
                router.push({
                  pathname: '/pokemon/[id]',
                  params: { id: String(item.id) },
                })
              }
              onToggleFavorite={() => toggleFavorite(item.id)}
            />
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No favorites yet. Tap the heart icon on any pokemon card.</Text>
          }
        />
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
    paddingTop: 12,
  },
  heading: {
    color: '#F8FAFC',
    fontSize: 30,
    fontWeight: '900',
  },
  subheading: {
    color: '#64748B',
    marginTop: 4,
    marginBottom: 12,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 40,
  },
  emptyText: {
    marginTop: 50,
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },
});

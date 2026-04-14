import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TypeChip } from '@/components/pokemon/type-chip';
import type { PokemonListItem, PokemonType } from '@/types/pokemon';

interface PokemonCardProps {
  item: PokemonListItem;
  favorite: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
}

export function PokemonCard({ item, favorite, onPress, onToggleFavorite }: PokemonCardProps) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.topRow}>
        <Text style={styles.id}>#{String(item.id).padStart(4, '0')}</Text>
        <Pressable onPress={onToggleFavorite} hitSlop={12}>
          <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={22} color={favorite ? '#EF4444' : '#94A3B8'} />
        </Pressable>
      </View>
      <Image source={{ uri: item.imageUrl }} style={styles.image} contentFit="contain" />
      <Text style={styles.name}>{item.name}</Text>
      <View style={styles.typesRow}>
        {(item.types.length > 0 ? item.types : (['normal'] as PokemonType[])).map((type) => (
          <TypeChip key={`${item.id}-${type}`} type={type} />
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0F172A',
    borderRadius: 20,
    padding: 14,
    gap: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  id: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  image: {
    width: '100%',
    height: 150,
  },
  name: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  typesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});

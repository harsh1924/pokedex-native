import { Pressable, StyleSheet, Text } from 'react-native';

import { TYPE_COLORS } from '@/constants/pokemon-types';
import type { PokemonType } from '@/types/pokemon';

interface TypeChipProps {
  type: PokemonType;
  selected?: boolean;
  onPress?: () => void;
}

export function TypeChip({ type, selected = false, onPress }: TypeChipProps) {
  const backgroundColor = TYPE_COLORS[type];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.chip, { backgroundColor }, selected && styles.selected]}>
      <Text style={styles.label}>{type.toUpperCase()}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 6,
  },
  selected: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  label: {
    color: '#111827',
    fontSize: 11,
    fontWeight: '800',
  },
});

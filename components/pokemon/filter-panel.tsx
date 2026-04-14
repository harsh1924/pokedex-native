import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TypeChip } from '@/components/pokemon/type-chip';
import type { PokemonSpecialFilter, PokemonType } from '@/types/pokemon';

const SPECIAL_FILTERS: PokemonSpecialFilter[] = ['all', 'strongest', 'mythical', 'legendary', 'starter'];

interface FilterPanelProps {
  selectedTypes: PokemonType[];
  availableTypes: PokemonType[];
  specialFilter: PokemonSpecialFilter;
  onToggleType: (type: PokemonType) => void;
  onChangeSpecialFilter: (value: PokemonSpecialFilter) => void;
}

export function FilterPanel({
  selectedTypes,
  availableTypes,
  specialFilter,
  onToggleType,
  onChangeSpecialFilter,
}: FilterPanelProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>Type Filters</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
        {availableTypes.map((type) => (
          <TypeChip
            key={type}
            type={type}
            selected={selectedTypes.includes(type)}
            onPress={() => onToggleType(type)}
          />
        ))}
      </ScrollView>

      <Text style={styles.sectionLabel}>Class Filters</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
        {SPECIAL_FILTERS.map((item) => (
          <Pressable
            key={item}
            onPress={() => onChangeSpecialFilter(item)}
            style={[styles.classFilterChip, specialFilter === item && styles.classFilterChipSelected]}>
            <Text style={[styles.classFilterChipText, specialFilter === item && styles.classFilterChipTextSelected]}>
              {item.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: '#E2E8F0',
  },
  classFilterChip: {
    marginRight: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#0F172A',
  },
  classFilterChipSelected: {
    borderColor: '#22D3EE',
    backgroundColor: '#22D3EE',
  },
  classFilterChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  classFilterChipTextSelected: {
    color: '#082F49',
  },
});

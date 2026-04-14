import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FilterPanel } from '@/components/pokemon/filter-panel';
import { usePokemonStore } from '@/state/pokemon-store';

export default function FiltersScreen() {
  const selectedTypes = usePokemonStore((state) => state.selectedTypes);
  const availableTypes = usePokemonStore((state) => state.availableTypes);
  const specialFilter = usePokemonStore((state) => state.specialFilter);
  const toggleType = usePokemonStore((state) => state.toggleType);
  const setSpecialFilter = usePokemonStore((state) => state.setSpecialFilter);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.page} contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Choose Type Filters</Text>
        <Text style={styles.subheading}>Selected: {selectedTypes.length} | Class: {specialFilter}</Text>

        <View style={styles.panelWrap}>
          <FilterPanel
            selectedTypes={selectedTypes}
            availableTypes={availableTypes}
            specialFilter={specialFilter}
            onToggleType={toggleType}
            onChangeSpecialFilter={setSpecialFilter}
          />
        </View>
      </ScrollView>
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
    paddingTop: 14,
  },
  content: {
    gap: 16,
  },
  heading: {
    color: '#F8FAFC',
    fontSize: 28,
    fontWeight: '900',
  },
  subheading: {
    color: '#94A3B8',
    fontWeight: '600',
  },
  panelWrap: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#1E293B',
    backgroundColor: '#0F172A',
    padding: 12,
  },
});

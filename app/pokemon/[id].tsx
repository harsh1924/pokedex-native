import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TypeChip } from '@/components/pokemon/type-chip';
import {
    fetchDamageRelations,
    fetchMoveDetails,
    fetchPokemonEvolution,
    fetchPokemonSpeciesMeta,
    fetchRelatedPokemon,
} from '@/services/api/pokemon-api';
import { usePokemonStore } from '@/state/pokemon-store';
import type {
    PokemonDamageRelations,
    PokemonDetail,
    PokemonEvolutionItem,
    PokemonListItem,
    PokemonMoveDetails,
    PokemonSpeciesMeta,
} from '@/types/pokemon';
import { SafeAreaView } from 'react-native-safe-area-context';

const RELATED_STEP = 24;

function hashColor(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = seed.charCodeAt(index) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 70%, 42%)`;
}

function captureInfo(rate: number) {
  if (rate >= 200) {
    return { label: 'Very Easy', color: '#22C55E' };
  }
  if (rate >= 150) {
    return { label: 'Easy', color: '#84CC16' };
  }
  if (rate >= 100) {
    return { label: 'Moderate', color: '#FACC15' };
  }
  if (rate >= 50) {
    return { label: 'Hard', color: '#FB923C' };
  }
  return { label: 'Very Hard', color: '#EF4444' };
}

function moveClassColor(value: string): string {
  const normalized = value.toLowerCase();
  if (normalized === 'physical') {
    return '#EF4444';
  }
  if (normalized === 'special') {
    return '#3B82F6';
  }
  if (normalized === 'status') {
    return '#A855F7';
  }
  return '#475569';
}

function DamageGroup({ title, values }: { title: string; values: string[] }) {
  return (
    <View style={styles.damageGroup}>
      <Text style={styles.damageTitle}>{title}</Text>
      <View style={styles.damageChipsWrap}>
        {values.length === 0 ? <Text style={styles.mutedText}>None</Text> : null}
        {values.map((value) => (
          <TypeChip key={`${title}-${value}`} type={value as PokemonDetail['types'][number]} />
        ))}
      </View>
    </View>
  );
}

function StatsBar({ label, value }: { label: string; value: number }) {
  const width = Math.min((value / 150) * 100, 100);
  const barColor = value > 80 ? '#EF4444' : value >= 55 ? '#F59E0B' : '#6890F0';

  return (
    <View style={styles.statsItem}>
      <View style={styles.statsRowTop}>
        <Text style={styles.statsLabel}>{label}</Text>
        <Text style={styles.statsValue}>{value}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${width}%`, backgroundColor: barColor }]} />
      </View>
    </View>
  );
}

export default function PokemonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const getPokemonDetail = usePokemonStore((state) => state.getPokemonDetail);

  const [detail, setDetail] = useState<PokemonDetail | null>(null);
  const [species, setSpecies] = useState<PokemonSpeciesMeta | null>(null);
  const [evolutionLine, setEvolutionLine] = useState<PokemonEvolutionItem[]>([]);
  const [damageRelations, setDamageRelations] = useState<PokemonDamageRelations | null>(null);
  const [relatedPokemon, setRelatedPokemon] = useState<PokemonListItem[]>([]);
  const [visibleCount, setVisibleCount] = useState(RELATED_STEP);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [selectedMove, setSelectedMove] = useState<PokemonMoveDetails | null>(null);
  const [moveLoading, setMoveLoading] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [visibleLearners, setVisibleLearners] = useState(30);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function run() {
      if (!id) {
        setError('Invalid pokemon id.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const detailResponse = await getPokemonDetail(Number(id));
        if (!active) {
          return;
        }

        setDetail(detailResponse);

        const [speciesMeta, evolution, relations, related] = await Promise.all([
          fetchPokemonSpeciesMeta(detailResponse.id),
          fetchPokemonEvolution(detailResponse.id),
          fetchDamageRelations(detailResponse.types),
          fetchRelatedPokemon(detailResponse.types, detailResponse.id),
        ]);

        if (!active) {
          return;
        }

        setSpecies(speciesMeta);
        setEvolutionLine(evolution);
        setDamageRelations(relations);
        setRelatedPokemon(related);
        setError(null);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not load pokemon detail.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    run();

    return () => {
      active = false;
    };
  }, [getPokemonDetail, id]);

  const relatedVisible = useMemo(() => relatedPokemon.slice(0, visibleCount), [relatedPokemon, visibleCount]);

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#22D3EE" />
      </SafeAreaView>
    );
  }

  if (error || !detail) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorText}>{error || 'Pokemon not found.'}</Text>
      </SafeAreaView>
    );
  }

  const capture = species ? captureInfo(species.captureRate) : null;

  async function onPressMove(moveName: string) {
    try {
      setMoveError(null);
      setMoveLoading(true);
      setSelectedMove(null);
      setVisibleLearners(30);
      setShowMoveModal(true);
      const details = await fetchMoveDetails(moveName);
      setSelectedMove(details);
    } catch (err) {
      setMoveError(err instanceof Error ? err.message : 'Could not load move details.');
    } finally {
      setMoveLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.idText}>#{String(detail.id).padStart(4, '0')}</Text>
        <Text style={styles.name}>{detail.name}</Text>
        <Image source={{ uri: detail.imageUrl }} style={styles.image} contentFit="contain" />

        <View style={styles.typesWrap}>
          {detail.types.map((type) => (
            <TypeChip key={type} type={type} />
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.detailText}>Height: {detail.height || 'Unknown'}</Text>
          <Text style={styles.detailText}>Weight: {detail.weight || 'Unknown'}</Text>
          <Text style={styles.detailText}>Base Friendship: {species?.baseFriendship ?? 'Unknown'}</Text>
          {species?.description ? <Text style={styles.descriptionText}>{species.description}</Text> : null}

          <View style={styles.abilitiesWrap}>
            {detail.abilities.map((ability) => (
              <Text key={ability} style={[styles.abilityChip, { backgroundColor: hashColor(ability) }]}>
                {ability}
              </Text>
            ))}
          </View>

          {capture ? (
            <View style={styles.captureBox}>
              <Text style={styles.detailText}>Capture Rate: {species?.captureRate}/255 ({capture.label})</Text>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.round(((species?.captureRate ?? 0) / 255) * 100)}%`,
                      backgroundColor: capture.color,
                    },
                  ]}
                />
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Base Stats</Text>
          <StatsBar label="HP" value={detail.stats.hp} />
          <StatsBar label="Attack" value={detail.stats.attack} />
          <StatsBar label="Defense" value={detail.stats.defense} />
          <StatsBar label="Sp. Attack" value={detail.stats.spAttack} />
          <StatsBar label="Sp. Defense" value={detail.stats.spDefense} />
          <StatsBar label="Speed" value={detail.stats.speed} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Moves</Text>
          <View style={styles.movesWrap}>
            {detail.moves.slice(0, 24).map((move) => (
              <Pressable key={move} style={styles.moveChip} onPress={() => onPressMove(move)}>
                <Text numberOfLines={2} ellipsizeMode="tail" style={styles.moveChipText}>
                  {move}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {evolutionLine.length > 1 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Evolution Line</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.evolutionWrap}>
                {evolutionLine.map((item, index) => (
                  <View key={item.id} style={styles.evolutionItemWrap}>
                    <Pressable
                      style={[styles.evolutionItem, item.id === detail.id ? styles.evolutionItemActive : undefined]}
                      onPress={() =>
                        router.push({
                          pathname: '/pokemon/[id]',
                          params: { id: String(item.id) },
                        })
                      }>
                      <Image source={{ uri: item.imageUrl }} style={styles.evoImage} contentFit="contain" />
                      <Text style={styles.evoName}>{item.name}</Text>
                    </Pressable>
                    {index < evolutionLine.length - 1 ? <Text style={styles.evoArrow}>-{'>'}</Text> : null}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        ) : null}

        {damageRelations ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Damage Relations</Text>
            <DamageGroup title="Double Damage From" values={damageRelations.doubleDamageFrom} />
            <DamageGroup title="Half Damage From" values={damageRelations.halfDamageFrom} />
            <DamageGroup title="No Damage From" values={damageRelations.noDamageFrom} />
            <DamageGroup title="Double Damage To" values={damageRelations.doubleDamageTo} />
            <DamageGroup title="Half Damage To" values={damageRelations.halfDamageTo} />
            <DamageGroup title="No Damage To" values={damageRelations.noDamageTo} />
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Related Pokemon</Text>
          <View style={styles.relatedGrid}>
            {relatedVisible.map((item) => (
              <Pressable
                key={item.id}
                style={styles.relatedCard}
                onPress={() =>
                  router.push({
                    pathname: '/pokemon/[id]',
                    params: { id: String(item.id) },
                  })
                }>
                <Image source={{ uri: item.imageUrl }} style={styles.relatedImage} contentFit="contain" />
                <Text style={styles.relatedName}>{item.name}</Text>
                <View style={styles.relatedTypes}>
                  {item.types.slice(0, 2).map((type) => (
                    <TypeChip key={`${item.id}-${type}`} type={type} />
                  ))}
                </View>
              </Pressable>
            ))}
          </View>

          {visibleCount < relatedPokemon.length ? (
            <Pressable style={styles.loadMoreButton} onPress={() => setVisibleCount((count) => count + RELATED_STEP)}>
              <Text style={styles.loadMoreText}>Load More Related</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <Modal
        visible={showMoveModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMoveModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{selectedMove?.name || 'Move Details'}</Text>
              <Pressable onPress={() => setShowMoveModal(false)} style={styles.modalCloseButton}>
                <Text style={styles.modalCloseText}>Close</Text>
              </Pressable>
            </View>

            {moveLoading ? (
              <View style={styles.modalLoadingWrap}>
                <ActivityIndicator size="small" color="#22D3EE" />
              </View>
            ) : moveError ? (
              <Text style={styles.modalErrorText}>{moveError}</Text>
            ) : selectedMove ? (
              <ScrollView contentContainerStyle={styles.modalScrollContent}>
                <View style={styles.modalMetaGrid}>
                  <Text style={styles.modalMetaText}>Type: {selectedMove.type}</Text>
                  <View style={styles.moveClassRow}>
                    <Text style={styles.modalMetaText}>Class:</Text>
                    <Text style={[styles.moveClassChip, { backgroundColor: moveClassColor(selectedMove.damageClass) }]}>
                      {selectedMove.damageClass}
                    </Text>
                  </View>
                  <Text style={styles.modalMetaText}>Power: {selectedMove.power ?? 'N/A'}</Text>
                  <Text style={styles.modalMetaText}>Accuracy: {selectedMove.accuracy ?? 'N/A'}</Text>
                  <Text style={styles.modalMetaText}>PP: {selectedMove.pp ?? 'N/A'}</Text>
                </View>

                <Text style={styles.modalSectionTitle}>Effect</Text>
                <Text style={styles.modalBodyText}>{selectedMove.effect}</Text>

                <Text style={styles.modalSectionTitle}>
                  Pokemon That Learn This Move ({selectedMove.learnedByPokemon.length})
                </Text>
                <View style={styles.learnersWrap}>
                  {selectedMove.learnedByPokemon.slice(0, visibleLearners).map((pokemon) => (
                    <View key={`${pokemon.id}-${pokemon.name}`} style={styles.learnerCard}>
                      <Image source={{ uri: pokemon.imageUrl }} style={styles.learnerImage} contentFit="contain" />
                      <Text numberOfLines={1} style={styles.learnerName}>
                        {pokemon.name}
                      </Text>
                    </View>
                  ))}
                </View>

                {visibleLearners < selectedMove.learnedByPokemon.length ? (
                  <Pressable
                    style={styles.learnersMoreButton}
                    onPress={() => setVisibleLearners((count) => count + 30)}>
                    <Text style={styles.learnersMoreButtonText}>Load More Pokemon</Text>
                  </Pressable>
                ) : null}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#020617',
  },
  centered: {
    flex: 1,
    backgroundColor: '#020617',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  errorText: {
    color: '#FCA5A5',
    textAlign: 'center',
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 14,
    paddingBottom: 80,
  },
  idText: {
    color: '#64748B',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  name: {
    color: '#F8FAFC',
    fontSize: 34,
    fontWeight: '900',
  },
  image: {
    width: '100%',
    height: 260,
  },
  typesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  section: {
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 16,
    backgroundColor: '#0F172A',
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    color: '#E2E8F0',
    fontSize: 20,
    fontWeight: '800',
  },
  detailText: {
    color: '#E2E8F0',
    fontWeight: '600',
  },
  descriptionText: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 20,
  },
  abilitiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  abilityChip: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 11,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  captureBox: {
    gap: 8,
    marginTop: 4,
  },
  statsItem: {
    gap: 5,
  },
  statsRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsLabel: {
    color: '#CBD5E1',
    fontWeight: '700',
    textTransform: 'uppercase',
    fontSize: 12,
  },
  statsValue: {
    color: '#F8FAFC',
    fontWeight: '700',
  },
  track: {
    width: '100%',
    height: 10,
    backgroundColor: '#1E293B',
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  movesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  moveChip: {
    width: '48%',
    backgroundColor: '#1E293B',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 44,
    justifyContent: 'center',
  },
  moveChipText: {
    color: '#E2E8F0',
    fontWeight: '600',
    fontSize: 12,
    lineHeight: 16,
  },
  evolutionWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  evolutionItemWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  evolutionItem: {
    alignItems: 'center',
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    minWidth: 100,
  },
  evolutionItemActive: {
    borderColor: '#F97316',
    backgroundColor: '#1E293B',
  },
  evoImage: {
    width: 70,
    height: 70,
  },
  evoName: {
    color: '#E2E8F0',
    fontWeight: '700',
    fontSize: 12,
  },
  evoArrow: {
    color: '#64748B',
    marginHorizontal: 8,
    fontWeight: '900',
  },
  damageGroup: {
    gap: 6,
  },
  damageTitle: {
    color: '#CBD5E1',
    fontWeight: '700',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  damageChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  mutedText: {
    color: '#64748B',
    fontWeight: '600',
  },
  relatedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  relatedCard: {
    width: '48%',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 14,
    backgroundColor: '#0B1220',
    padding: 10,
    gap: 8,
  },
  relatedImage: {
    width: '100%',
    height: 100,
  },
  relatedName: {
    color: '#F8FAFC',
    fontWeight: '800',
    fontSize: 13,
    minHeight: 34,
  },
  relatedTypes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 4,
  },
  loadMoreButton: {
    borderRadius: 999,
    backgroundColor: '#EF4444',
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignSelf: 'center',
    marginTop: 6,
  },
  loadMoreText: {
    color: '#FEE2E2',
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.85)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    maxHeight: '85%',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
    backgroundColor: '#0F172A',
    padding: 14,
    gap: 10,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: {
    color: '#F8FAFC',
    fontWeight: '900',
    fontSize: 20,
    flex: 1,
  },
  modalCloseButton: {
    backgroundColor: '#334155',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  modalCloseText: {
    color: '#E2E8F0',
    fontWeight: '700',
    fontSize: 12,
  },
  modalLoadingWrap: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  modalErrorText: {
    color: '#FCA5A5',
    fontWeight: '600',
  },
  modalScrollContent: {
    gap: 10,
    paddingBottom: 10,
  },
  modalMetaGrid: {
    gap: 4,
  },
  moveClassRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalMetaText: {
    color: '#CBD5E1',
    fontWeight: '600',
  },
  moveClassChip: {
    color: '#F8FAFC',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: '700',
    overflow: 'hidden',
    textTransform: 'uppercase',
  },
  modalSectionTitle: {
    color: '#E2E8F0',
    fontWeight: '800',
    fontSize: 16,
    marginTop: 4,
  },
  modalBodyText: {
    color: '#CBD5E1',
    lineHeight: 20,
  },
  learnersWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  learnerCard: {
    width: '32%',
    backgroundColor: '#1E293B',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 6,
  },
  learnerImage: {
    width: 46,
    height: 46,
  },
  learnerName: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '700',
    width: '100%',
    textAlign: 'center',
  },
  learnersMoreButton: {
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 6,
  },
  learnersMoreButtonText: {
    color: '#DBEAFE',
    fontWeight: '700',
    fontSize: 12,
  },
});

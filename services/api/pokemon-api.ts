import { POKEMON_TYPES } from '@/constants/pokemon-types';
import type {
    PokemonDamageRelations,
    PokemonDetail,
    PokemonEvolutionItem,
    PokemonListItem,
    PokemonListQuery,
    PokemonListResponse,
    PokemonMoveDetails,
    PokemonSpeciesMeta,
    PokemonType,
} from '@/types/pokemon';
import { apiGet } from './client';

interface PokeApiNamed {
  name: string;
  url: string;
}

interface PokeApiListResponse {
  count: number;
  results: PokeApiNamed[];
}

interface PokeApiTypeItem {
  type: { name: string };
}

interface PokeApiAbilityItem {
  ability: { name: string };
}

interface PokeApiMoveItem {
  move: { name: string };
}

interface PokeApiStatItem {
  base_stat: number;
  stat: { name: string };
}

interface PokeApiPokemon {
  id: number;
  name: string;
  types: PokeApiTypeItem[];
  abilities: PokeApiAbilityItem[];
  moves: PokeApiMoveItem[];
  height: number;
  weight: number;
  stats: PokeApiStatItem[];
  sprites?: {
    other?: {
      'official-artwork'?: {
        front_default?: string;
      };
    };
  };
}

interface PokeApiSpecies {
  capture_rate: number;
  base_happiness: number;
  is_mythical: boolean;
  is_legendary: boolean;
  flavor_text_entries: {
    flavor_text: string;
    language: { name: string };
  }[];
  evolution_chain: {
    url: string;
  };
}

interface PokeApiEvolutionNode {
  species: {
    name: string;
    url: string;
  };
  evolves_to: PokeApiEvolutionNode[];
}

interface PokeApiEvolutionChain {
  chain: PokeApiEvolutionNode;
}

interface PokeApiDamageRelations {
  double_damage_from: { name: string }[];
  half_damage_from: { name: string }[];
  no_damage_from: { name: string }[];
  double_damage_to: { name: string }[];
  half_damage_to: { name: string }[];
  no_damage_to: { name: string }[];
}

interface PokeApiTypeResponse {
  pokemon: { pokemon: PokeApiNamed }[];
  damage_relations: PokeApiDamageRelations;
}

interface PokeApiMoveResponse {
  name: string;
  accuracy: number | null;
  power: number | null;
  pp: number | null;
  type: { name: string };
  damage_class: { name: string };
  effect_entries: {
    effect: string;
    short_effect: string;
    language: { name: string };
  }[];
  learned_by_pokemon: {
    name: string;
    url: string;
  }[];
}

interface BackendListResponse {
  data: PokemonListItem[];
  total: number;
  nextOffset: number | null;
}

const STARTER_IDS = new Set<number>([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 152, 153, 154, 155, 156, 157, 158, 159, 160, 252, 253, 254, 255,
  256, 257, 258, 259, 260, 387, 388, 389, 390, 391, 392, 393, 394, 395, 495, 496, 497, 498, 499,
  500, 501, 502, 503, 650, 651, 652, 653, 654, 655, 656, 657, 658, 722, 723, 724, 725, 726, 727,
  728, 729, 730, 810, 811, 812, 813, 814, 815, 816, 817, 818, 906, 907, 908, 909, 910, 911, 912,
  913, 914,
]);

let pokeApiCatalogCache: PokeApiNamed[] | null = null;

function extractId(url: string): number {
  const segments = url.split('/').filter(Boolean);
  const id = Number(segments[segments.length - 1]);
  return Number.isNaN(id) ? 0 : id;
}

function normalizeName(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function mapType(value: string): PokemonType {
  if (POKEMON_TYPES.includes(value as PokemonType)) {
    return value as PokemonType;
  }
  return 'normal';
}

function toImageUrl(id: number, fallback?: string): string {
  if (fallback) {
    return fallback;
  }

  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

function getStatTotal(stats: PokeApiStatItem[]): number {
  return stats.reduce((total, current) => total + current.base_stat, 0);
}

function mapPokemonDetail(payload: PokeApiPokemon): PokemonDetail {
  const statsByName: Record<string, number> = payload.stats.reduce((acc, item) => {
    acc[item.stat.name] = item.base_stat;
    return acc;
  }, {} as Record<string, number>);

  return {
    id: payload.id,
    name: normalizeName(payload.name),
    imageUrl: toImageUrl(payload.id, payload.sprites?.other?.['official-artwork']?.front_default),
    types: payload.types.map((entry) => mapType(entry.type.name)),
    height: `${(payload.height / 10).toFixed(1)} m`,
    weight: `${(payload.weight / 10).toFixed(1)} kg`,
    abilities: payload.abilities.map((entry) => normalizeName(entry.ability.name.replace(/-/g, ' '))),
    moves: payload.moves.map((entry) => normalizeName(entry.move.name.replace(/-/g, ' '))),
    stats: {
      hp: statsByName.hp ?? 0,
      attack: statsByName.attack ?? 0,
      defense: statsByName.defense ?? 0,
      spAttack: statsByName['special-attack'] ?? 0,
      spDefense: statsByName['special-defense'] ?? 0,
      speed: statsByName.speed ?? 0,
    },
    baseStatTotal: getStatTotal(payload.stats),
    description: undefined,
  };
}

function mapFallbackListItem(entry: PokeApiNamed): PokemonListItem {
  const id = extractId(entry.url);
  return {
    id,
    name: normalizeName(entry.name),
    imageUrl: toImageUrl(id),
    types: [],
  };
}

function isBackendListResponse(value: unknown): value is BackendListResponse {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<BackendListResponse>;
  return Array.isArray(candidate.data) && typeof candidate.total === 'number';
}

function isPokeApiListResponse(value: unknown): value is PokeApiListResponse {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<PokeApiListResponse>;
  return typeof candidate.count === 'number' && Array.isArray(candidate.results);
}

function isPokeApiPokemon(value: unknown): value is PokeApiPokemon {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<PokeApiPokemon>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.name === 'string' &&
    Array.isArray(candidate.types) &&
    Array.isArray(candidate.abilities) &&
    Array.isArray(candidate.stats)
  );
}

function computeNextOffset(offset: number, limit: number, total: number): number | null {
  return offset + limit >= total ? null : offset + limit;
}

async function getPokeApiCatalog(): Promise<PokeApiNamed[]> {
  if (pokeApiCatalogCache) {
    return pokeApiCatalogCache;
  }

  const response = await apiGet<PokeApiListResponse>('/pokemon', {
    limit: 1302,
    offset: 0,
  });

  pokeApiCatalogCache = response.results;
  return response.results;
}

async function enrichListItems(items: PokemonListItem[]): Promise<PokemonListItem[]> {
  const enriched = await Promise.all(
    items.map(async (item) => {
      try {
        const detailPayload = await apiGet<unknown>(`/pokemon/${item.id}`);
        if (!isPokeApiPokemon(detailPayload)) {
          return item;
        }

        const species = await apiGet<PokeApiSpecies>(`/pokemon-species/${item.id}`);
        return {
          ...item,
          imageUrl: toImageUrl(item.id, detailPayload.sprites?.other?.['official-artwork']?.front_default),
          types: detailPayload.types.map((entry) => mapType(entry.type.name)),
          baseStatTotal: getStatTotal(detailPayload.stats),
          isLegendary: Boolean(species.is_legendary),
          isMythical: Boolean(species.is_mythical),
        };
      } catch {
        return item;
      }
    })
  );

  return enriched;
}

function applySpecialFilter(items: PokemonListItem[], specialFilter: PokemonListQuery['specialFilter']) {
  switch (specialFilter) {
    case 'strongest':
      return [...items]
        .sort((a, b) => (b.baseStatTotal ?? 0) - (a.baseStatTotal ?? 0))
        .filter((item) => (item.baseStatTotal ?? 0) >= 540);
    case 'mythical':
      return items.filter((item) => Boolean(item.isMythical));
    case 'legendary':
      return items.filter((item) => Boolean(item.isLegendary));
    case 'starter':
      return items.filter((item) => STARTER_IDS.has(item.id));
    case 'all':
    default:
      return items;
  }
}

function applySearchFilter(items: PokemonListItem[], search?: string): PokemonListItem[] {
  if (!search) {
    return items;
  }

  const lowered = search.toLowerCase();
  return items.filter((item) => item.name.toLowerCase().includes(lowered) || String(item.id) === lowered);
}

export async function fetchPokemonList(query: PokemonListQuery): Promise<PokemonListResponse> {
  const typeFilter = query.types?.[0];
  const normalizedSearch = query.search?.trim().toLowerCase();

  let list: PokemonListItem[] = [];
  let total = 0;

  if (!typeFilter) {
    const listResponse = await apiGet<unknown>('/pokemon', {
      limit: query.limit,
      offset: query.offset,
      search: normalizedSearch,
      types: query.types?.join(','),
      specialFilter: query.specialFilter,
    });

    if (isBackendListResponse(listResponse)) {
      list = listResponse.data.slice(0, query.limit);
      total = listResponse.total;
    } else if (isPokeApiListResponse(listResponse)) {
      if (normalizedSearch) {
        const fullCatalog = await getPokeApiCatalog();
        const filtered = fullCatalog.filter((entry) => {
          const id = extractId(entry.url);
          return entry.name.toLowerCase().includes(normalizedSearch) || String(id) === normalizedSearch;
        });

        const paged = filtered.slice(query.offset, query.offset + query.limit);
        list = paged.map(mapFallbackListItem);
        total = filtered.length;
      } else {
        list = listResponse.results.map(mapFallbackListItem);
        total = listResponse.count;
      }
    } else {
      throw new Error('Unsupported list response shape.');
    }
  } else {
    const typeResponse = await apiGet<PokeApiTypeResponse>(`/type/${typeFilter}`);
    const entries = typeResponse.pokemon.map((item) => item.pokemon);
    const filtered = normalizedSearch
      ? entries.filter((entry) => {
          const id = extractId(entry.url);
          return entry.name.toLowerCase().includes(normalizedSearch) || String(id) === normalizedSearch;
        })
      : entries;
    const paged = filtered.slice(query.offset, query.offset + query.limit);
    list = paged.map(mapFallbackListItem);
    total = filtered.length;
  }

  let enriched = await enrichListItems(list);

  if (query.types && query.types.length > 1) {
    enriched = enriched.filter((item) => query.types?.every((type) => item.types.includes(type)));
  }

  enriched = applySearchFilter(enriched, query.search);
  enriched = applySpecialFilter(enriched, query.specialFilter);

  const nextOffset = computeNextOffset(query.offset, query.limit, total);

  return {
    data: enriched,
    total,
    nextOffset,
  };
}

export async function fetchPokemonDetail(id: string | number): Promise<PokemonDetail> {
  const payload = await apiGet<unknown>(`/pokemon/${id}`);

  if (isPokeApiPokemon(payload)) {
    return mapPokemonDetail(payload);
  }

  if (payload && typeof payload === 'object') {
    const backend = payload as Partial<PokemonDetail>;
    if (typeof backend.id === 'number' && typeof backend.name === 'string') {
      return {
        id: backend.id,
        name: backend.name,
        imageUrl: backend.imageUrl ?? toImageUrl(backend.id),
        types: (backend.types ?? []).map((type) => mapType(type)),
        description: backend.description,
        height: backend.height,
        weight: backend.weight,
        abilities: backend.abilities ?? [],
        moves: backend.moves ?? [],
        stats: backend.stats ?? {
          hp: 0,
          attack: 0,
          defense: 0,
          spAttack: 0,
          spDefense: 0,
          speed: 0,
        },
      };
    }
  }

  throw new Error('Unsupported pokemon detail response shape.');
}

export async function fetchPokemonSpeciesMeta(id: number): Promise<PokemonSpeciesMeta> {
  const species = await apiGet<PokeApiSpecies>(`/pokemon-species/${id}`);
  const englishText = species.flavor_text_entries.find((entry) => entry.language.name === 'en');

  return {
    captureRate: species.capture_rate,
    baseFriendship: species.base_happiness,
    description: englishText?.flavor_text?.replace(/\f|\n/g, ' '),
    isMythical: species.is_mythical,
    isLegendary: species.is_legendary,
  };
}

function flattenEvolution(node: PokeApiEvolutionNode, output: PokemonEvolutionItem[]) {
  const id = extractId(node.species.url);
  output.push({
    id,
    name: normalizeName(node.species.name),
    imageUrl: toImageUrl(id),
  });

  node.evolves_to.forEach((next) => flattenEvolution(next, output));
}

export async function fetchPokemonEvolution(id: number): Promise<PokemonEvolutionItem[]> {
  const species = await apiGet<PokeApiSpecies>(`/pokemon-species/${id}`);
  const evolutionChain = await apiGet<PokeApiEvolutionChain>(species.evolution_chain.url.replace('https://pokeapi.co/api/v2', ''));
  const result: PokemonEvolutionItem[] = [];
  flattenEvolution(evolutionChain.chain, result);

  const unique = result.filter((item, index, array) => array.findIndex((entry) => entry.id === item.id) === index);
  return unique;
}

function mergeDamageTypes(current: Set<PokemonType>, incoming: { name: string }[]) {
  incoming.forEach((entry) => current.add(mapType(entry.name)));
}

export async function fetchDamageRelations(types: PokemonType[]): Promise<PokemonDamageRelations> {
  const doubleFrom = new Set<PokemonType>();
  const halfFrom = new Set<PokemonType>();
  const noneFrom = new Set<PokemonType>();
  const doubleTo = new Set<PokemonType>();
  const halfTo = new Set<PokemonType>();
  const noneTo = new Set<PokemonType>();

  await Promise.all(
    types.map(async (type) => {
      const payload = await apiGet<PokeApiTypeResponse>(`/type/${type}`);
      mergeDamageTypes(doubleFrom, payload.damage_relations.double_damage_from);
      mergeDamageTypes(halfFrom, payload.damage_relations.half_damage_from);
      mergeDamageTypes(noneFrom, payload.damage_relations.no_damage_from);
      mergeDamageTypes(doubleTo, payload.damage_relations.double_damage_to);
      mergeDamageTypes(halfTo, payload.damage_relations.half_damage_to);
      mergeDamageTypes(noneTo, payload.damage_relations.no_damage_to);
    })
  );

  return {
    doubleDamageFrom: [...doubleFrom],
    halfDamageFrom: [...halfFrom],
    noDamageFrom: [...noneFrom],
    doubleDamageTo: [...doubleTo],
    halfDamageTo: [...halfTo],
    noDamageTo: [...noneTo],
  };
}

export async function fetchRelatedPokemon(types: PokemonType[], excludeId: number): Promise<PokemonListItem[]> {
  const map = new Map<number, PokemonListItem>();

  await Promise.all(
    types.map(async (type) => {
      const payload = await apiGet<PokeApiTypeResponse>(`/type/${type}`);
      payload.pokemon.forEach((entry) => {
        const id = extractId(entry.pokemon.url);
        if (!id || id === excludeId || map.has(id)) {
          return;
        }

        map.set(id, {
          id,
          name: normalizeName(entry.pokemon.name),
          imageUrl: toImageUrl(id),
          types: [type],
        });
      });
    })
  );

  const baseList = [...map.values()].slice(0, 200);
  return enrichListItems(baseList);
}

export async function fetchPokemonTypes(): Promise<PokemonType[]> {
  try {
    const response = await apiGet<unknown>('/pokemon/types');
    if (Array.isArray(response)) {
      return response.map((entry) => mapType(String(entry)));
    }
    return POKEMON_TYPES;
  } catch {
    return POKEMON_TYPES;
  }
}

export async function fetchMoveDetails(moveName: string): Promise<PokemonMoveDetails> {
  const normalized = moveName.toLowerCase().trim().replace(/\s+/g, '-');
  const payload = await apiGet<PokeApiMoveResponse>(`/move/${normalized}`);
  const effectEntry = payload.effect_entries.find((entry) => entry.language.name === 'en');

  return {
    name: normalizeName(payload.name.replace(/-/g, ' ')),
    type: mapType(payload.type.name),
    power: payload.power,
    accuracy: payload.accuracy,
    pp: payload.pp,
    damageClass: normalizeName(payload.damage_class.name),
    effect: effectEntry?.short_effect || effectEntry?.effect || 'No effect data available.',
    learnedByPokemon: payload.learned_by_pokemon
      .map((entry) => {
        const id = extractId(entry.url);
        return {
          id,
          name: normalizeName(entry.name),
          imageUrl: toImageUrl(id),
        };
      })
      .sort((a, b) => a.id - b.id),
  };
}

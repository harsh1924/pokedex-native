export type PokemonType =
  | 'normal'
  | 'fire'
  | 'water'
  | 'electric'
  | 'grass'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy';

export type PokemonSpecialFilter = 'all' | 'strongest' | 'mythical' | 'legendary' | 'starter';

export interface PokemonListItem {
  id: number;
  name: string;
  imageUrl: string;
  types: PokemonType[];
  baseStatTotal?: number;
  isMythical?: boolean;
  isLegendary?: boolean;
}

export interface PokemonDetail extends PokemonListItem {
  description?: string;
  height?: string;
  weight?: string;
  abilities: string[];
  moves: string[];
  stats: {
    hp: number;
    attack: number;
    defense: number;
    spAttack: number;
    spDefense: number;
    speed: number;
  };
}

export interface PokemonListResponse {
  data: PokemonListItem[];
  total: number;
  nextOffset: number | null;
}

export interface PokemonListQuery {
  limit: number;
  offset: number;
  search?: string;
  types?: PokemonType[];
  specialFilter?: PokemonSpecialFilter;
}

export interface PokemonSpeciesMeta {
  captureRate: number;
  baseFriendship: number;
  description?: string;
  isMythical: boolean;
  isLegendary: boolean;
}

export interface PokemonEvolutionItem {
  id: number;
  name: string;
  imageUrl: string;
}

export interface PokemonDamageRelations {
  doubleDamageFrom: PokemonType[];
  halfDamageFrom: PokemonType[];
  noDamageFrom: PokemonType[];
  doubleDamageTo: PokemonType[];
  halfDamageTo: PokemonType[];
  noDamageTo: PokemonType[];
}

export interface PokemonMoveDetails {
  name: string;
  type: PokemonType;
  power: number | null;
  accuracy: number | null;
  pp: number | null;
  damageClass: string;
  effect: string;
  learnedByPokemon: {
    id: number;
    name: string;
    imageUrl: string;
  }[];
}

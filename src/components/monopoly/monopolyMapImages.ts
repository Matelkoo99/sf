import polskaMapImg from '../../assets/images/monopoly_map_polska_1798586920801.jpg';
import europaMapImg from '../../assets/images/monopoly_map_europa_1798586923874.jpg';
import rickMortyMapImg from '../../assets/images/monopoly_map_rick_morty_1798586923206.jpg';
import { MonopolyMapId } from '../../../shared/monopolyTypes';

export const MONOPOLY_MAP_IMAGES: Record<MonopolyMapId, string> = {
  polska: polskaMapImg,
  europa: europaMapImg,
  rick_and_morty: rickMortyMapImg,
};

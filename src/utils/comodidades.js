/**
 * Catálogo de comodidades exibidas como ícones nas acomodações.
 * O banco guarda só os `id` (coluna `acomodacoes.comodidades text[]`).
 * Para adicionar uma nova comodidade, basta incluir um item aqui.
 * Não troque o `id` de um item existente: as acomodações já salvas o referenciam.
 */
import {
  FaWifi, FaSnowflake, FaFan, FaTv, FaSwimmingPool, FaCoffee, FaParking, FaWater,
  FaUmbrellaBeach, FaUtensils, FaHotTub, FaShower, FaPaw, FaBaby, FaWheelchair,
  FaSmokingBan, FaLeaf, FaBed, FaCouch, FaConciergeBell, FaBroom,
} from 'react-icons/fa';
import { MdBalcony, MdOutdoorGrill, MdKitchen, MdMicrowave, MdLocalLaundryService, MdLock } from 'react-icons/md';

export const COMODIDADES = [
  { id: 'wifi',             label: 'Wi-Fi',                 icon: FaWifi },
  { id: 'ar_condicionado',  label: 'Ar-condicionado',       icon: FaSnowflake },
  { id: 'ventilador',       label: 'Ventilador',            icon: FaFan },
  { id: 'tv',               label: 'TV',                    icon: FaTv },
  { id: 'cama_casal',       label: 'Cama de casal',         icon: FaBed },
  { id: 'sofa_cama',        label: 'Sofá-cama',             icon: FaCouch },
  { id: 'chuveiro_quente',  label: 'Chuveiro quente',       icon: FaShower },
  { id: 'hidromassagem',    label: 'Hidromassagem',         icon: FaHotTub },
  { id: 'frigobar',         label: 'Frigobar',              icon: MdKitchen },
  { id: 'cozinha',          label: 'Cozinha equipada',      icon: FaUtensils },
  { id: 'micro_ondas',      label: 'Micro-ondas',           icon: MdMicrowave },
  { id: 'cafe_manha',       label: 'Café da manhã',         icon: FaCoffee },
  { id: 'varanda',          label: 'Varanda',               icon: MdBalcony },
  { id: 'churrasqueira',    label: 'Churrasqueira',         icon: MdOutdoorGrill },
  { id: 'piscina',          label: 'Piscina',               icon: FaSwimmingPool },
  { id: 'vista_mar',        label: 'Vista para o mar',      icon: FaWater },
  { id: 'pe_na_areia',      label: 'Pé na areia',           icon: FaUmbrellaBeach },
  { id: 'jardim',           label: 'Jardim / área verde',   icon: FaLeaf },
  { id: 'estacionamento',   label: 'Estacionamento',        icon: FaParking },
  { id: 'cofre',            label: 'Cofre',                 icon: MdLock },
  { id: 'lavanderia',       label: 'Lavanderia',            icon: MdLocalLaundryService },
  { id: 'limpeza_diaria',   label: 'Limpeza diária',        icon: FaBroom },
  { id: 'recepcao_24h',     label: 'Recepção 24h',          icon: FaConciergeBell },
  { id: 'pet_friendly',     label: 'Aceita pets',           icon: FaPaw },
  { id: 'berco',            label: 'Berço disponível',      icon: FaBaby },
  { id: 'acessivel',        label: 'Acessível',             icon: FaWheelchair },
  { id: 'nao_fumante',      label: 'Não fumante',           icon: FaSmokingBan },
];

const POR_ID = new Map(COMODIDADES.map((c) => [c.id, c]));

/** Converte a lista de ids salva no banco em itens do catálogo (ignora ids desconhecidos), na ordem do catálogo. */
export const resolverComodidades = (ids) => {
  if (!Array.isArray(ids) || ids.length === 0) return [];
  const set = new Set(ids);
  return COMODIDADES.filter((c) => set.has(c.id) && POR_ID.has(c.id));
};

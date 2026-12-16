import { FaHome, FaCalendarCheck, FaBed, FaImages, FaUsers, FaTags, FaPlusCircle } from 'react-icons/fa';

/** Páginas do painel por perfil. A ordem define o menu lateral. */
export const PAGES_ADMIN = [
  { id: 'dashboard',   icon: FaHome,          label: 'Visão geral',  title: 'Visão geral' },
  { id: 'reservas',    icon: FaCalendarCheck, label: 'Reservas',     title: 'Reservas' },
  { id: 'acomodacoes', icon: FaBed,           label: 'Acomodações',  title: 'Acomodações' },
  { id: 'galeria',     icon: FaImages,        label: 'Galeria',      title: 'Galeria de fotos' },
  { id: 'calendario',  icon: FaTags,          label: 'Pacotes',      title: 'Pacotes promocionais' },
  { id: 'clientes',    icon: FaUsers,         label: 'Usuários',     title: 'Usuários' },
];

export const PAGES_CLIENTE = [
  { id: 'dashboard', icon: FaHome,          label: 'Início',          title: 'Início' },
  { id: 'reservas',  icon: FaCalendarCheck, label: 'Minhas reservas', title: 'Minhas reservas' },
  { id: 'reservar',  icon: FaPlusCircle,    label: 'Fazer reserva',   title: 'Fazer reserva' },
];

export const getPages = (isAdmin) => (isAdmin ? PAGES_ADMIN : PAGES_CLIENTE);

/** Garante que a página pedida existe para o perfil; senão volta ao início. */
export const resolvePage = (pageId, isAdmin) => {
  const id = String(pageId || '').toLowerCase();
  return getPages(isAdmin).some((p) => p.id === id) ? id : 'dashboard';
};

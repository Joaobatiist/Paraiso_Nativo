/**
 * FOTOS DO CARROSSEL DAS TELAS DE LOGIN / CADASTRO / NOVA SENHA
 *
 * Para adicionar uma foto:
 *   1. Coloque o arquivo na pasta  public/  (ex.: public/piscina.jpg)
 *   2. Adicione uma linha abaixo:  { src: '/piscina.jpg', legenda: 'Texto que aparece sobre a foto' }
 *
 * Dicas:
 *   - Prefira fotos em pé (retrato) ou quadradas, com pelo menos 1200px de altura.
 *   - Mantenha cada arquivo abaixo de ~400 KB para a tela abrir rápido.
 *   - "legenda" é opcional; sem ela aparece só a frase padrão.
 *   - A ordem da lista é a ordem em que as fotos passam.
 */
export const FOTOS_LOGIN = [
  { src: '/FAROL.jpg',  legenda: 'Seu refúgio de tranquilidade, a 500 metros do mar.' },
  { src: '/lagoa.jpg',  legenda: 'Natureza preservada ao longo da Linha Verde baiana.' },
  { src: '/pedras.jpg', legenda: 'Fins de tarde inesquecíveis na praia de Subaúma.' },
  { src: '/farol1.jpg', legenda: 'Um lar na praia para você e sua família.' },
];

/** Tempo (em milissegundos) que cada foto fica na tela. */
export const INTERVALO_FOTOS_MS = 6000;

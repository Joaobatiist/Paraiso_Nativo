import { FaHome, FaFeatherAlt, FaTree, FaWhatsapp, FaArrowRight, FaPaw } from 'react-icons/fa';
import './Essencia.css';

/** WhatsApp de reservas (o mesmo do rodapé). */
const WHATSAPP_RESERVAS = '5575998250840';
const MENSAGEM_WHATSAPP = 'Olá! Vi o site do Paraíso Nativo e gostaria de saber mais sobre a hospedagem.';

const destaques = [
  { valor: '500 m', legenda: 'até a praia de Subaúma' },
  { valor: '100 km', legenda: 'de Salvador, pela Linha Verde' },
  { valor: <FaPaw aria-label="Pet friendly" />, legenda: 'Pet friendly: seu pet é bem-vindo' },
];

const pilares = [
  { icone: FaHome,       titulo: 'Seu lar na praia',     descricao: 'Apartamentos completos, com cozinha, sala e suíte para a família toda.' },
  { icone: FaFeatherAlt, titulo: 'Paz e sossego',        descricao: 'Um refúgio longe do barulho para desacelerar e renovar as energias.' },
  { icone: FaTree,       titulo: 'Natureza preservada',  descricao: 'Coqueiros, lagoas e piscinas naturais da Linha Verde baiana ao redor.' },
  { icone: FaWhatsapp,   titulo: 'Atendimento direto',   descricao: 'Fale com a família pelo WhatsApp e tire suas dúvidas antes de reservar.' },
];

const fotos = [
  { src: '/FAROL.jpg',  alt: 'Pôr do sol na praia, com o farol ao fundo e pessoas caminhando na beira do mar', legenda: 'Fim de tarde na praia', classe: 'is-principal' },
  { src: '/pedras.jpg', alt: 'Piscinas naturais entre as pedras na maré baixa, com barcos ao fundo',           legenda: 'Piscinas naturais na maré baixa' },
  { src: '/lagoa.jpg',  alt: 'Pessoas se banhando em uma lagoa de água clara ao pôr do sol',                      legenda: 'Lagoas de água clara' },
];

const irParaAcomodacoes = (e) => {
  e.preventDefault();
  const alvo = document.getElementById('accommodation');
  if (!alvo) return;
  window.scrollTo({ top: alvo.getBoundingClientRect().top + window.scrollY - 76, behavior: 'smooth' });
};

const Essencia = () => (
  <section id="about" className="essence-section" aria-labelledby="essence-title">
    <div className="essence-inner">
      <div className="essence-intro">
        <div className="essence-text">
          <span className="section-label">Nossa essência</span>
          <h2 id="essence-title" className="essence-title">
            Um sonho de família, a <em>500 metros do mar</em>
          </h2>
          <p className="essence-lead">
            O Paraíso Nativo nasceu do desejo de criar um lugar onde cada hóspede se sinta em casa.
            Na praia de Subaúma, no litoral norte da Bahia, recebemos você com a tranquilidade de quem
            vive aqui, e com o cuidado de quem faz questão de cada detalhe.
          </p>

          <dl className="essence-destaques">
            {destaques.map(({ valor, legenda }) => (
              <div key={legenda}>
                <dt>{valor}</dt>
                <dd>{legenda}</dd>
              </div>
            ))}
          </dl>

          <div className="essence-acoes">
            <a href="#accommodation" className="essence-btn is-primary" onClick={irParaAcomodacoes}>
              Conhecer as acomodações <FaArrowRight aria-hidden="true" />
            </a>
            <a
              href={`https://wa.me/${WHATSAPP_RESERVAS}?text=${encodeURIComponent(MENSAGEM_WHATSAPP)}`}
              className="essence-btn is-whatsapp"
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaWhatsapp aria-hidden="true" /> Falar no WhatsApp
            </a>
          </div>
        </div>

        <div className="essence-galeria">
          {fotos.map(({ src, alt, legenda, classe }) => (
            <figure key={src} className={`essence-foto ${classe || ''}`}>
              <img src={src} alt={alt} loading="lazy" />
              <figcaption>{legenda}</figcaption>
            </figure>
          ))}
        </div>
      </div>

      <ul className="essence-pilares">
        {pilares.map((pilar) => {
          const Icone = pilar.icone;
          return (
            <li key={pilar.titulo}>
              <span className="essence-pilar-icone"><Icone aria-hidden="true" /></span>
              <h3>{pilar.titulo}</h3>
              <p>{pilar.descricao}</p>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);

export default Essencia;

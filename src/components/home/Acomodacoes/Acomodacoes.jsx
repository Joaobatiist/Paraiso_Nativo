import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FaUserFriends, FaArrowRight, FaChevronLeft, FaChevronRight, FaImage, FaImages,
  FaCalendarAlt, FaSearch, FaTimes, FaSpinner, FaTag, FaDoorOpen,
} from 'react-icons/fa';
import { acomodacaoService } from '@services/acomodacaoService';
import { reservaService } from '@services/reservaService';
import { calcularReservaService } from '@services/calcularReservaService';
import { supabase } from '@lib/supabase';
import { normalizarAcomodacaoCard } from '@utils/normalizadores';
import { hoje, dataMaximaReserva, dataDentroDoLimite, formatarData, formatarMoeda, contarNoites, pluralizar } from '@utils/formatters';
import { calcularDiariaPorHospedes } from '@utils/calculadores';
import { useCarrossel } from '@hooks/useCarrossel';
import { usePagination } from '@hooks/usePagination';
import { Pagination } from '@components/ui';
import PhotoModal from '@components/ui/PhotoModal';
import { ComodidadesLista } from '@components/ui/Comodidades';
import './Acomodacoes.css';

const BUSCA_VAZIA = { checkin: '', checkout: '', hospedes: 2 };

// ─── Card ─────────────────────────────────────────────────────────────────────
const AcomodacaoCard = ({ item, resultado, buscando, onReservar, onAbrirFotos }) => {
  const { idx, setIdx, prev, next, usarDots } = useCarrossel(item.fotos);
  const emManutencao = item.statusRaw !== 'disponivel';
  const temFotos = item.fotos.length > 0;

  // Selo do canto: só quando informa algo útil.
  let selo = null;
  if (emManutencao) selo = { tom: 'neutro', texto: item.badge };
  else if (resultado?.semCapacidade) selo = { tom: 'neutro', texto: `Até ${pluralizar(item.capacidade, 'hóspede', 'hóspedes')}` };
  else if (resultado && !resultado.erro) {
    selo = resultado.disponivel
      ? { tom: 'ok', texto: item.quantidade > 1 && resultado.disponiveis < item.quantidade ? `Restam ${resultado.disponiveis}` : 'Disponível' }
      : { tom: 'esgotado', texto: 'Esgotado nas datas' };
  }
  const bloqueado = emManutencao || resultado?.semCapacidade || (resultado && !resultado.erro && !resultado.disponivel);

  return (
    <article className={`accom-card${bloqueado ? ' is-blocked' : ''}`}>
      <div className="accom-media">
        {temFotos ? (
          <button type="button" className="accom-media-open" onClick={() => onAbrirFotos(item, idx)} aria-label={`Ver fotos de ${item.nome}`}>
            <img src={item.fotos[idx]} alt={`${item.nome} — foto ${idx + 1}`} loading="lazy" />
          </button>
        ) : (
          <div className="accom-sem-foto"><FaImage aria-hidden="true" /><span>Fotos em breve</span></div>
        )}

        {selo && <span className={`accom-selo is-${selo.tom}`}>{selo.texto}</span>}
        {temFotos && (
          <button type="button" className="accom-fotos-btn" onClick={() => onAbrirFotos(item, idx)}>
            <FaImages aria-hidden="true" /> {item.fotos.length}
          </button>
        )}

        {item.fotos.length > 1 && (
          <>
            <button type="button" className="accom-nav is-left" onClick={prev} aria-label="Foto anterior"><FaChevronLeft /></button>
            <button type="button" className="accom-nav is-right" onClick={next} aria-label="Próxima foto"><FaChevronRight /></button>
          </>
        )}
        {usarDots && (
          <div className="accom-dots">
            {item.fotos.map((_, i) => (
              <button key={i} type="button" className={i === idx ? 'is-active' : undefined} onClick={() => setIdx(i)} aria-label={`Foto ${i + 1}`} />
            ))}
          </div>
        )}
      </div>

      <div className="accom-body">
        <h3 className="accom-name">{item.nome}</h3>
        <ul className="accom-specs">
          <li><FaUserFriends aria-hidden="true" /> Até {pluralizar(item.capacidade, 'hóspede', 'hóspedes')}</li>
          {item.quantidade > 1 && <li><FaDoorOpen aria-hidden="true" /> {item.quantidade} unidades</li>}
        </ul>
        {item.descricao && <p className="accom-desc" title={item.descricao}>{item.descricao}</p>}
        <div className="accom-comodidades"><ComodidadesLista ids={item.comodidades} variant="icones" max={6} /></div>

        <div className="accom-footer">
          <div className="accom-preco" aria-live="polite">
            {buscando ? (
              <span className="accom-preco-label"><FaSpinner className="spin" aria-hidden="true" /> Calculando…</span>
            ) : resultado?.disponivel && resultado.valorTotal != null ? (
              <>
                <span className="accom-preco-label">
                  Total · {pluralizar(resultado.noites, 'noite', 'noites')}
                  {resultado.temPacote && <span className="accom-pacote"><FaTag aria-hidden="true" /> pacote</span>}
                </span>
                <strong>{formatarMoeda(resultado.valorTotal)}</strong>
              </>
            ) : item.valorDiaria > 0 ? (
              <>
                <span className="accom-preco-label">A partir de</span>
                <strong>{formatarMoeda(item.valorDiaria)}<small> / noite</small></strong>
              </>
            ) : null}
          </div>
          <button type="button" className="accom-cta" onClick={() => onReservar(item)} disabled={bloqueado}>
            {emManutencao ? 'Indisponível' : <>Reservar <FaArrowRight aria-hidden="true" /></>}
          </button>
        </div>
      </div>
    </article>
  );
};

// ─── Seção principal ──────────────────────────────────────────────────────────
const Acomodacoes = () => {
  const [acomodacoes, setAcomodacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [fotos, setFotos] = useState(null);
  const [busca, setBusca] = useState(BUSCA_VAZIA);
  const [buscaAplicada, setBuscaAplicada] = useState(null);
  const [resultados, setResultados] = useState({});
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState('');
  const sectionRef = useRef(null);

  useEffect(() => {
    let cancelado = false;
    acomodacaoService.listarTodasComFotos()
      .then((dados) => { if (!cancelado && dados?.length > 0) setAcomodacoes(dados.map(normalizarAcomodacaoCard)); })
      .catch(() => { if (!cancelado) setErro('Não foi possível carregar as acomodações agora.'); })
      .finally(() => { if (!cancelado) setLoading(false); });
    return () => { cancelado = true; };
  }, []);

  const capacidadeMaxima = Math.max(2, ...acomodacoes.map((a) => a.capacidade));
  const MAX_DATA = dataMaximaReserva();

  const setCampo = (campo) => (e) => {
    const valor = e.target.value;
    setBusca((prev) => {
      const prox = { ...prev, [campo]: valor };
      if (campo === 'checkin' && prev.checkout && prev.checkout <= valor) prox.checkout = '';
      return prox;
    });
    setErroBusca('');
  };

  const buscar = async (e) => {
    e.preventDefault();
    const { checkin, checkout } = busca;
    const hospedes = Number(busca.hospedes) || 1;
    if (!checkin || !checkout) return setErroBusca('Escolha as datas de check-in e check-out.');
    if (checkout <= checkin) return setErroBusca('O check-out deve ser depois do check-in.');
    if (!dataDentroDoLimite(checkin) || !dataDentroDoLimite(checkout)) {
      return setErroBusca(`Reservas abertas de hoje até ${formatarData(MAX_DATA)}.`);
    }

    setBuscando(true);
    setErroBusca('');
    const noites = contarNoites(checkin, checkout);
    const entradas = await Promise.all(acomodacoes.map(async (a) => {
      if (a.statusRaw !== 'disponivel') return [a.id, null];
      if (hospedes > a.capacidade) return [a.id, { semCapacidade: true }];
      try {
        const { disponivel, disponiveis } = await reservaService.verificarDisponibilidade(a.id, checkin, checkout, a.quantidade);
        let valorTotal = calcularDiariaPorHospedes(hospedes, a.valorDiaria) * noites;
        let temPacote = false;
        try {
          const calc = await calcularReservaService.calcularValorTotal(a.id, checkin, checkout, a.valorDiaria, hospedes);
          if (calc?.valorTotal > 0) { valorTotal = calc.valorTotal; temPacote = Boolean(calc.pacotesAplicados); }
        } catch { /* sem acesso aos pacotes: mantém a estimativa pela diária */ }
        return [a.id, { disponivel, disponiveis, noites, valorTotal: a.valorDiaria > 0 ? valorTotal : null, temPacote }];
      } catch {
        return [a.id, { erro: true }];
      }
    }));
    setResultados(Object.fromEntries(entradas));
    setBuscaAplicada({ checkin, checkout, hospedes, noites });
    setBuscando(false);
  };

  const limparBusca = () => {
    setBusca(BUSCA_VAZIA);
    setBuscaAplicada(null);
    setResultados({});
    setErroBusca('');
  };

  // Com busca feita, as disponíveis aparecem primeiro.
  const ordenadas = useMemo(() => {
    if (!buscaAplicada) return acomodacoes;
    const peso = (a) => {
      const r = resultados[a.id];
      if (r?.disponivel) return 0;
      if (r?.erro) return 1;
      return 2;
    };
    return [...acomodacoes].sort((a, b) => peso(a) - peso(b));
  }, [acomodacoes, resultados, buscaAplicada]);

  const totalDisponiveis = buscaAplicada ? Object.values(resultados).filter((r) => r?.disponivel).length : 0;
  const pagination = usePagination(ordenadas, { resetKey: buscaAplicada ? `${buscaAplicada.checkin}|${buscaAplicada.checkout}|${buscaAplicada.hospedes}` : '' });

  const rolarParaTopo = () => sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const reservar = async (item) => {
    const { data } = await supabase.auth.getSession();
    const params = new URLSearchParams({ acomodacao: String(item.id) });
    if (buscaAplicada) {
      params.set('checkin', buscaAplicada.checkin);
      params.set('checkout', buscaAplicada.checkout);
      params.set('hospedes', String(buscaAplicada.hospedes));
    }
    window.location.href = data?.session?.user
      ? `/dashboard?page=reservar&${params}`
      : `/login?${params}`;
  };

  return (
    <section id="accommodation" className="accommodation-section" ref={sectionRef}>
      <div className="section-header">
        <span className="section-label">Hospede-se</span>
        <h2 className="section-title">Nossas acomodações</h2>
        <p className="section-desc">Apartamentos completos a poucos passos do mar. Escolha as datas para ver a disponibilidade e o valor total da sua estadia.</p>
      </div>

      {!loading && acomodacoes.length > 0 && (
        <form className="accom-busca" onSubmit={buscar} noValidate>
          <label className="accom-busca-campo">
            <span><FaCalendarAlt aria-hidden="true" /> Check-in</span>
            <input type="date" value={busca.checkin} min={hoje()} max={MAX_DATA} onChange={setCampo('checkin')} />
          </label>
          <label className="accom-busca-campo">
            <span><FaCalendarAlt aria-hidden="true" /> Check-out</span>
            <input type="date" value={busca.checkout} min={busca.checkin || hoje()} max={MAX_DATA} onChange={setCampo('checkout')} />
          </label>
          <label className="accom-busca-campo">
            <span><FaUserFriends aria-hidden="true" /> Hóspedes</span>
            <select value={busca.hospedes} onChange={setCampo('hospedes')}>
              {Array.from({ length: capacidadeMaxima }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{pluralizar(n, 'hóspede', 'hóspedes')}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="accom-busca-btn" disabled={buscando}>
            {buscando ? <FaSpinner className="spin" aria-hidden="true" /> : <FaSearch aria-hidden="true" />}
            <span>Ver disponibilidade</span>
          </button>
        </form>
      )}

      {erroBusca && <p className="accom-busca-erro" role="alert">{erroBusca}</p>}
      {buscaAplicada && !buscando && (
        <div className="accom-busca-resumo" aria-live="polite">
          <p>
            <strong>{totalDisponiveis === 0 ? 'Nenhuma acomodação disponível' : `${pluralizar(totalDisponiveis, 'acomodação disponível', 'acomodações disponíveis')}`}</strong>
            {' '}de {formatarData(buscaAplicada.checkin)} a {formatarData(buscaAplicada.checkout)} · {pluralizar(buscaAplicada.noites, 'noite', 'noites')} · {pluralizar(buscaAplicada.hospedes, 'hóspede', 'hóspedes')}
          </p>
          <button type="button" onClick={limparBusca}><FaTimes aria-hidden="true" /> Limpar</button>
        </div>
      )}

      {loading ? (
        <div className="accommodation-grid" aria-busy="true" aria-label="Carregando acomodações">
          {[0, 1, 2].map((i) => (
            <div key={i} className="accom-card is-skeleton">
              <div className="accom-media" />
              <div className="accom-body"><span /><span /><span /></div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {erro && <p className="accom-notice">{erro}</p>}
          {!erro && acomodacoes.length === 0 && (
            <p className="accom-notice">Em breve novas acomodações. Fale com a gente pelo WhatsApp!</p>
          )}
          <div className="accommodation-grid">
            {pagination.pageItems.map((item) => (
              <AcomodacaoCard
                key={item.id}
                item={item}
                resultado={buscaAplicada ? resultados[item.id] : null}
                buscando={buscando}
                onReservar={reservar}
                onAbrirFotos={(a, idx) => setFotos({ fotos: a.fotos, nome: a.nome, idx })}
              />
            ))}
          </div>
          <Pagination pagination={pagination} label="acomodações" standalone onPageChange={rolarParaTopo} />
        </>
      )}

      {fotos && (
        <PhotoModal fotos={fotos.fotos} nome={fotos.nome} initialIndex={fotos.idx} onClose={() => setFotos(null)} />
      )}
    </section>
  );
};

export default Acomodacoes;

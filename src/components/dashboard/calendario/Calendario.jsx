import { useCallback, useEffect, useMemo, useState } from 'react';
import { FaChevronLeft, FaChevronRight, FaTags, FaTrashAlt, FaSpinner, FaCheck, FaBed, FaSearch } from 'react-icons/fa';
import { pacotePromoService } from '@services/pacotePromoService';
import { acomodacaoService } from '@services/acomodacaoService';
import { PageHeader, EmptyState, Alert, FormField, Pagination, TableSkeleton, SearchInput } from '@components/ui';
import { usePagination } from '@hooks/usePagination';
import { useConfirm, useToast } from '@hooks/useFeedback';
import { formatarData, formatarMoeda, hoje, contarNoites, pluralizar } from '@utils/formatters';
import { normalizarBusca } from '@utils/status';
import './calendario.css';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MESES_VISIVEIS = 4;

/** Date local → "YYYY-MM-DD" (sem conversão de fuso) */
const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const Calendario = () => {
  const toast = useToast();
  const confirm = useConfirm();

  const [inicioVisivel, setInicioVisivel] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [dataInicio, setDataInicio] = useState(null); // "YYYY-MM-DD"
  const [dataFim, setDataFim] = useState(null);
  const [valor, setValor] = useState('');
  const [descricao, setDescricao] = useState('');
  const [acomodacaoId, setAcomodacaoId] = useState('');
  const [acomodacoes, setAcomodacoes] = useState([]);
  const [pacotes, setPacotes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [removendo, setRemovendo] = useState(null);
  const [erro, setErro] = useState('');
  const [erroForm, setErroForm] = useState('');
  const [filtroAcom, setFiltroAcom] = useState('todas');
  const [busca, setBusca] = useState('');

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const [acoms, pacs] = await Promise.all([
        acomodacaoService.listarTodasComFotos(),
        pacotePromoService.listarTodos(),
      ]);
      setAcomodacoes([...(acoms || [])].sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR')));
      setPacotes(pacs || []);
    } catch {
      setErro('Não foi possível carregar os pacotes. Tente novamente.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { carregarDados(); }, [carregarDados]);

  const dataHoje = hoje();
  const [selIni, selFim] = dataInicio && dataFim
    ? [dataInicio, dataFim].sort()
    : [dataInicio, dataInicio];

  // Dias já cobertos por pacotes da acomodação escolhida
  const pacotesDaAcomodacao = useMemo(
    () => pacotes.filter((p) => p.acomodacao_id === acomodacaoId),
    [pacotes, acomodacaoId],
  );
  const diaTemPacote = (iso) => pacotesDaAcomodacao.some(
    (p) => iso >= String(p.data_inicial).slice(0, 10) && iso <= String(p.data_final).slice(0, 10),
  );

  const sobreposto = Boolean(dataInicio && dataFim) && pacotesDaAcomodacao.some(
    (p) => String(p.data_inicial).slice(0, 10) <= selFim && String(p.data_final).slice(0, 10) >= selIni,
  );

  const selecionarDia = (iso) => {
    if (iso < dataHoje) return;
    setErroForm('');
    if (!dataInicio || dataFim) {
      setDataInicio(iso);
      setDataFim(null);
    } else if (iso === dataInicio) {
      setDataInicio(null);
    } else {
      setDataFim(iso);
    }
  };

  const navegar = (delta) => {
    setInicioVisivel((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1));
  };

  const resetar = () => {
    setDataInicio(null);
    setDataFim(null);
    setValor('');
    setDescricao('');
    setErroForm('');
  };

  const salvarPacote = async (e) => {
    e.preventDefault();
    if (!acomodacaoId) return setErroForm('Selecione a acomodação.');
    if (!dataInicio || !dataFim) return setErroForm('Selecione no calendário a data inicial e a final.');
    if (!valor || Number(valor) <= 0) return setErroForm('Informe o valor total do pacote.');
    if (!descricao.trim()) return setErroForm('Dê um nome ao pacote (ex.: Pacote de Réveillon).');

    setSalvando(true);
    setErroForm('');
    try {
      await pacotePromoService.criar({
        acomodacao_id: acomodacaoId,
        data_inicial: selIni,
        data_final: selFim,
        valor: parseFloat(valor),
        descricao: descricao.trim(),
      });
      toast.success('Pacote promocional criado.');
      resetar();
      await carregarDados();
    } catch {
      setErroForm('Não foi possível salvar o pacote. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  const deletarPacote = async (pacote) => {
    const ok = await confirm({
      title: 'Excluir pacote?',
      message: `"${pacote.descricao}" deixará de ser aplicado às novas reservas de ${pacote.acomodacoes?.nome || 'acomodação'}.`,
      confirmLabel: 'Excluir pacote',
      tone: 'danger',
    });
    if (!ok) return;
    setRemovendo(pacote.id);
    try {
      await pacotePromoService.deletar(pacote.id);
      setPacotes((prev) => prev.filter((p) => p.id !== pacote.id));
      toast.success('Pacote excluído.');
    } catch {
      toast.error('Não foi possível excluir o pacote.');
    } finally {
      setRemovendo(null);
    }
  };

  /* ── Lista de pacotes ── */
  const pacotesFiltrados = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    return pacotes
      .filter((p) => filtroAcom === 'todas' || p.acomodacao_id === filtroAcom)
      .filter((p) => !termo || normalizarBusca(`${p.descricao} ${p.acomodacoes?.nome || ''}`).includes(termo))
      .sort((a, b) => String(a.data_inicial).localeCompare(String(b.data_inicial)));
  }, [pacotes, filtroAcom, busca]);

  const pagination = usePagination(pacotesFiltrados, { resetKey: `${filtroAcom}|${busca}` });

  /* ── Renderização de um mês ── */
  const renderMes = (offset) => {
    const base = new Date(inicioVisivel.getFullYear(), inicioVisivel.getMonth() + offset, 1);
    const ano = base.getFullYear();
    const mes = base.getMonth();
    const diasNoMes = new Date(ano, mes + 1, 0).getDate();
    const vazios = base.getDay();

    return (
      <div key={`${ano}-${mes}`} className="cal-mes">
        <p className="cal-mes-titulo">{MESES[mes]} <span>{ano}</span></p>
        <div className="cal-semana" aria-hidden="true">
          {DIAS_SEMANA.map((d, i) => <span key={i}>{d}</span>)}
        </div>
        <div className="cal-dias">
          {Array.from({ length: vazios }).map((_, i) => <span key={`v${i}`} />)}
          {Array.from({ length: diasNoMes }, (_, i) => i + 1).map((dia) => {
            const iso = isoLocal(new Date(ano, mes, dia));
            const passado = iso < dataHoje;
            const ehInicio = iso === selIni;
            const ehFim = dataFim && iso === selFim;
            const noIntervalo = dataFim && iso > selIni && iso < selFim;
            const classes = [
              'cal-dia',
              passado && 'is-past',
              iso === dataHoje && 'is-today',
              (ehInicio || ehFim) && 'is-selected',
              noIntervalo && 'is-range',
              acomodacaoId && diaTemPacote(iso) && 'has-pacote',
            ].filter(Boolean).join(' ');
            return (
              <button
                key={iso}
                type="button"
                className={classes}
                disabled={passado}
                onClick={() => selecionarDia(iso)}
                aria-pressed={Boolean(ehInicio || ehFim || noIntervalo)}
                aria-label={`${dia} de ${MESES[mes]} de ${ano}`}
              >
                {dia}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const fimVisivel = new Date(inicioVisivel.getFullYear(), inicioVisivel.getMonth() + MESES_VISIVEIS - 1, 1);
  const noites = dataInicio && dataFim ? contarNoites(selIni, selFim) : 0;

  return (
    <div className="page">
      <PageHeader
        title="Pacotes promocionais"
        description="Defina um valor fechado para períodos especiais (feriados, temporada). Ele substitui as diárias desses dias no cálculo da reserva."
      />

      {erro && <Alert tone="danger">{erro}</Alert>}

      <div className="cal-layout">
        {/* ── Calendário ── */}
        <section className="card">
          <div className="card-header">
            <div>
              <h3>1. Escolha o período</h3>
              <p>Clique na data inicial e depois na final.</p>
            </div>
            <div className="cal-nav">
              <button type="button" className="btn btn-icon" onClick={() => navegar(-1)} aria-label="Mês anterior"><FaChevronLeft /></button>
              <span className="cal-nav-label">
                {MESES[inicioVisivel.getMonth()].slice(0, 3)} {inicioVisivel.getFullYear()} – {MESES[fimVisivel.getMonth()].slice(0, 3)} {fimVisivel.getFullYear()}
              </span>
              <button type="button" className="btn btn-icon" onClick={() => navegar(1)} aria-label="Próximo mês"><FaChevronRight /></button>
            </div>
          </div>
          <div className="card-body">
            <div className="cal-meses">
              {Array.from({ length: MESES_VISIVEIS }, (_, i) => renderMes(i))}
            </div>
            <div className="cal-legenda" aria-hidden="true">
              <span><i className="lg-sel" /> Selecionado</span>
              <span><i className="lg-range" /> Período</span>
              {acomodacaoId && <span><i className="lg-pacote" /> Já tem pacote</span>}
            </div>
          </div>
        </section>

        {/* ── Formulário ── */}
        <section className="card cal-form">
          <div className="card-header">
            <div>
              <h3>2. Detalhes do pacote</h3>
              <p>Valor total para o período inteiro.</p>
            </div>
          </div>
          <form className="card-body form-stack" onSubmit={salvarPacote} noValidate>
            <FormField label="Acomodação" required htmlFor="pac-acom" icon={FaBed}>
              <select id="pac-acom" className="select has-icon" value={acomodacaoId} onChange={(e) => { setAcomodacaoId(e.target.value); setErroForm(''); }} disabled={carregando}>
                <option value="">Selecione…</option>
                {acomodacoes.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
              </select>
            </FormField>

            <div className={`cal-periodo${dataInicio ? ' is-filled' : ''}`}>
              <div>
                <span>Início</span>
                <strong>{dataInicio ? formatarData(selIni) : '—'}</strong>
              </div>
              <FaChevronRight aria-hidden="true" />
              <div>
                <span>Fim</span>
                <strong>{dataFim ? formatarData(selFim) : '—'}</strong>
              </div>
              {noites > 0 && <em>{pluralizar(noites + 1, 'dia', 'dias')}</em>}
            </div>

            {sobreposto && (
              <Alert tone="warning">Este período se sobrepõe a um pacote já existente desta acomodação.</Alert>
            )}

            <FormField label="Nome do pacote" required htmlFor="pac-desc">
              <input id="pac-desc" className="input" value={descricao} onChange={(e) => { setDescricao(e.target.value); setErroForm(''); }} placeholder="Ex.: Pacote de Réveillon" maxLength={80} />
            </FormField>

            <FormField label="Valor total (R$)" required htmlFor="pac-valor" hint={valor ? `Será cobrado ${formatarMoeda(valor)} pelo período.` : undefined}>
              <input id="pac-valor" className="input" type="number" min={0} step="0.01" inputMode="decimal" value={valor} onChange={(e) => { setValor(e.target.value); setErroForm(''); }} placeholder="Ex.: 1.200,00" />
            </FormField>

            {erroForm && <Alert tone="danger">{erroForm}</Alert>}

            <div className="cal-form-actions">
              <button type="button" className="btn btn-ghost" onClick={resetar} disabled={salvando}>Limpar</button>
              <button type="submit" className="btn btn-primary" disabled={salvando}>
                {salvando ? <><FaSpinner className="spin" /> Salvando…</> : <><FaCheck /> Salvar pacote</>}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* ── Lista de pacotes ── */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3>Pacotes cadastrados</h3>
            <p>{carregando ? 'Carregando…' : pluralizar(pacotes.length, 'pacote', 'pacotes')}</p>
          </div>
        </div>
        <div className="toolbar">
          <SearchInput value={busca} onChange={setBusca} placeholder="Buscar pacote" label="Buscar pacotes" />
          <select className="select cal-filtro" value={filtroAcom} onChange={(e) => setFiltroAcom(e.target.value)} aria-label="Filtrar por acomodação">
            <option value="todas">Todas as acomodações</option>
            {acomodacoes.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
        </div>

        {carregando ? (
          <TableSkeleton rows={4} cols={5} />
        ) : pacotes.length === 0 ? (
          <EmptyState icon={FaTags} title="Nenhum pacote criado" description="Use o calendário acima para criar o primeiro pacote promocional." />
        ) : pacotesFiltrados.length === 0 ? (
          <EmptyState
            icon={FaSearch}
            title="Nenhum pacote encontrado"
            description="Altere a busca ou o filtro de acomodação."
            action={<button type="button" className="btn btn-secondary" onClick={() => { setBusca(''); setFiltroAcom('todas'); }}>Limpar filtros</button>}
          />
        ) : (
          <>
            <div className="table-wrap table-desktop">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Pacote</th>
                    <th scope="col">Acomodação</th>
                    <th scope="col">Período</th>
                    <th scope="col" className="num">Valor</th>
                    <th scope="col" className="actions"><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pagination.pageItems.map((p) => {
                    const encerrado = String(p.data_final).slice(0, 10) < dataHoje;
                    return (
                      <tr key={p.id} className={encerrado ? 'is-past-row' : undefined}>
                        <td>
                          <div className="cell-stack">
                            <span className="cell-primary">{p.descricao}</span>
                            {encerrado && <span className="cell-secondary">Encerrado</span>}
                          </div>
                        </td>
                        <td>{p.acomodacoes?.nome || <span className="muted">Acomodação removida</span>}</td>
                        <td className="nowrap">{formatarData(p.data_inicial)} → {formatarData(p.data_final)}</td>
                        <td className="num">{formatarMoeda(p.valor)}</td>
                        <td className="actions">
                          <button type="button" className="btn btn-icon is-danger" onClick={() => deletarPacote(p)} disabled={removendo === p.id} aria-label={`Excluir ${p.descricao}`} title="Excluir">
                            {removendo === p.id ? <FaSpinner className="spin" /> : <FaTrashAlt />}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="list-mobile">
              {pagination.pageItems.map((p) => (
                <article key={p.id} className="list-item">
                  <div className="list-item-head">
                    <div className="cell-stack">
                      <span className="cell-primary">{p.descricao}</span>
                      <span className="cell-secondary">{p.acomodacoes?.nome || 'Acomodação removida'}</span>
                    </div>
                    <strong className="tabular">{formatarMoeda(p.valor)}</strong>
                  </div>
                  <dl className="list-item-meta">
                    <div><dt>Início</dt><dd>{formatarData(p.data_inicial)}</dd></div>
                    <div><dt>Fim</dt><dd>{formatarData(p.data_final)}</dd></div>
                  </dl>
                  <div className="list-item-actions">
                    <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => deletarPacote(p)} disabled={removendo === p.id}>
                      <FaTrashAlt /> Excluir
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <Pagination pagination={pagination} label={pacotesFiltrados.length === 1 ? 'pacote' : 'pacotes'} />
      </section>
    </div>
  );
};

export default Calendario;

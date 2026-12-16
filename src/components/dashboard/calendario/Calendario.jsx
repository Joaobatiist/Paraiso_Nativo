import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight, FaTags, FaTrashAlt, FaSpinner, FaCheck, FaBed, FaSearch, FaRedo } from 'react-icons/fa';
import { pacotePromoService } from '@services/pacotePromoService';
import { acomodacaoService } from '@services/acomodacaoService';
import { PageHeader, EmptyState, Alert, FormField, Pagination, TableSkeleton, SearchInput } from '@components/ui';
import { usePagination } from '@hooks/usePagination';
import { useConfirm, useToast } from '@hooks/useFeedback';
import { formatarData, formatarMoeda, hoje, contarNoites, pluralizar, dataMaximaReserva } from '@utils/formatters';
import { datasEspeciaisNoPeriodo, mapaDatasEspeciais } from '@utils/feriados';
import { RECORRENCIAS, gerarPeriodos } from '@utils/pacoteRecorrencia';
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
  const [recorrencia, setRecorrencia] = useState('nenhuma');
  const [repeticoes, setRepeticoes] = useState(4);
  const formRef = useRef(null);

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
  const dataMax = dataMaximaReserva();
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
    if (iso < dataHoje || iso > dataMax) return;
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

  // Não deixa navegar além do último mês reservável (1 ano e meio à frente).
  const ultimoInicioPermitido = (() => {
    const [a, m] = dataMax.split('-').map(Number);
    return new Date(a, m - 1 - (MESES_VISIVEIS - 1), 1);
  })();
  const podeAvancar = inicioVisivel < ultimoInicioPermitido;
  const navegar = (delta) => {
    setInicioVisivel((d) => {
      const novo = new Date(d.getFullYear(), d.getMonth() + delta, 1);
      return novo > ultimoInicioPermitido ? ultimoInicioPermitido : novo;
    });
  };

  /* ── Repetição ── */
  const geracao = useMemo(() => gerarPeriodos({
    inicio: selIni, fim: dataFim ? selFim : null, recorrencia, repeticoes,
    dataMaxima: dataMax, existentes: pacotesDaAcomodacao,
  }), [selIni, selFim, dataFim, recorrencia, repeticoes, dataMax, pacotesDaAcomodacao]);
  const maxRepeticoes = useMemo(() => (
    recorrencia === 'nenhuma' || !dataFim ? 1
      : gerarPeriodos({ inicio: selIni, fim: selFim, recorrencia, repeticoes: 500, dataMaxima: dataMax }).periodos.length || 1
  ), [selIni, selFim, dataFim, recorrencia, dataMax]);
  const periodosNovos = geracao.periodos.filter((p) => !p.conflito);
  const periodosIgnorados = geracao.periodos.length - periodosNovos.length;

  const repetirPacote = (pacote) => {
    setAcomodacaoId(pacote.acomodacao_id);
    setDataInicio(String(pacote.data_inicial).slice(0, 10));
    setDataFim(String(pacote.data_final).slice(0, 10));
    setDescricao(pacote.descricao || '');
    setValor(String(pacote.valor ?? ''));
    setRecorrencia('anual');
    setRepeticoes(2);
    setErroForm('');
    const [a, m] = String(pacote.data_inicial).slice(0, 7).split('-').map(Number);
    const inicio = new Date(a, m - 1, 1);
    setInicioVisivel(inicio > ultimoInicioPermitido ? ultimoInicioPermitido : inicio);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast.info('Pacote carregado. Ajuste a repetição e salve.');
  };

  const resetar = () => {
    setDataInicio(null);
    setDataFim(null);
    setValor('');
    setDescricao('');
    setErroForm('');
    setRecorrencia('nenhuma');
    setRepeticoes(4);
  };

  const salvarPacote = async (e) => {
    e.preventDefault();
    if (!acomodacaoId) return setErroForm('Selecione a acomodação.');
    if (!dataInicio || !dataFim) return setErroForm('Selecione no calendário a data inicial e a final.');
    if (!valor || Number(valor) <= 0) return setErroForm('Informe o valor total do pacote.');
    if (!descricao.trim()) return setErroForm('Dê um nome ao pacote (ex.: Pacote de Réveillon).');
    if (selFim > dataMax) return setErroForm(`O pacote deve terminar até ${formatarData(dataMax)} (limite de reservas).`);
    if (recorrencia !== 'nenhuma') {
      if (geracao.erro) return setErroForm(geracao.erro);
      if (periodosNovos.length === 0) return setErroForm('Todas as repetições já têm pacote cadastrado nesta acomodação.');
    }

    setSalvando(true);
    setErroForm('');
    try {
      const base = { acomodacao_id: acomodacaoId, valor: parseFloat(valor), descricao: descricao.trim() };
      if (recorrencia === 'nenhuma') {
        await pacotePromoService.criar({ ...base, data_inicial: selIni, data_final: selFim });
        toast.success('Pacote promocional criado.');
      } else {
        await pacotePromoService.criarVarios(periodosNovos.map((p) => ({ ...base, data_inicial: p.data_inicial, data_final: p.data_final })));
        toast.success(`${pluralizar(periodosNovos.length, 'pacote criado', 'pacotes criados')}${periodosIgnorados ? ` (${periodosIgnorados} já existia${periodosIgnorados > 1 ? 'm' : ''})` : ''}.`);
      }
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

  /* ── Feriados e datas comemorativas dos meses visíveis ── */
  const fimVisivel = new Date(inicioVisivel.getFullYear(), inicioVisivel.getMonth() + MESES_VISIVEIS - 1, 1);
  const isoIniVisivel = isoLocal(inicioVisivel);
  const isoFimVisivel = isoLocal(new Date(fimVisivel.getFullYear(), fimVisivel.getMonth() + 1, 0));
  const especiaisVisiveis = useMemo(() => datasEspeciaisNoPeriodo(isoIniVisivel, isoFimVisivel), [isoIniVisivel, isoFimVisivel]);
  const mapaEspeciais = useMemo(() => mapaDatasEspeciais(isoIniVisivel, isoFimVisivel), [isoIniVisivel, isoFimVisivel]);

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
            const foraDoLimite = iso > dataMax;
            const especiais = mapaEspeciais.get(iso) || [];
            const ehFeriado = especiais.some((d) => d.tipo === 'feriado');
            const nomesEspeciais = especiais.map((d) => d.nome).join(' · ');
            const ehInicio = iso === selIni;
            const ehFim = dataFim && iso === selFim;
            const noIntervalo = dataFim && iso > selIni && iso < selFim;
            const classes = [
              'cal-dia',
              (passado || foraDoLimite) && 'is-past',
              ehFeriado && 'is-feriado',
              !ehFeriado && especiais.length > 0 && 'is-comemorativa',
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
                disabled={passado || foraDoLimite}
                onClick={() => selecionarDia(iso)}
                aria-pressed={Boolean(ehInicio || ehFim || noIntervalo)}
                aria-label={`${dia} de ${MESES[mes]} de ${ano}${nomesEspeciais ? ` — ${nomesEspeciais}` : ''}`}
                title={nomesEspeciais || undefined}
              >
                {dia}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const noites = dataInicio && dataFim ? contarNoites(selIni, selFim) : 0;

  return (
    <div className="page">
      <PageHeader
        title="Pacotes promocionais"
        description="Defina um valor fechado para períodos especiais (feriados, temporada) e, se quiser, repita toda semana, mês ou ano. Ele substitui as diárias desses dias no cálculo da reserva."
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
              <button type="button" className="btn btn-icon" onClick={() => navegar(1)} disabled={!podeAvancar} aria-label="Próximo mês"><FaChevronRight /></button>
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
              <span><i className="lg-feriado" /> Feriado</span>
              <span><i className="lg-comemorativa" /> Data comemorativa</span>
            </div>
            {especiaisVisiveis.length > 0 && (
              <ul className="cal-especiais" aria-label="Feriados e datas comemorativas no período exibido">
                {especiaisVisiveis.map((d) => (
                  <li key={`${d.data}-${d.nome}`} className={`is-${d.tipo}`}>
                    <strong>{formatarData(d.data).slice(0, 5)}</strong> {d.nome}
                  </li>
                ))}
              </ul>
            )}
            <p className="cal-limite">Reservas e pacotes vão até {formatarData(dataMax)} (1 ano e meio à frente).</p>
          </div>
        </section>

        {/* ── Formulário ── */}
        <section className="card cal-form" ref={formRef}>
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

            <div className="form-grid">
              <FormField label="Repetir pacote" htmlFor="pac-rec" icon={FaRedo}>
                <select id="pac-rec" className="select has-icon" value={recorrencia} onChange={(e) => { setRecorrencia(e.target.value); setErroForm(''); }}>
                  {RECORRENCIAS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </FormField>
              {recorrencia !== 'nenhuma' && (
                <FormField label="Quantas vezes" htmlFor="pac-rep" hint={dataFim ? `Máx. ${maxRepeticoes} até ${formatarData(dataMax)}` : 'Conta o período escolhido'}>
                  <input id="pac-rep" className="input" type="number" min={1} max={maxRepeticoes} value={repeticoes}
                    onChange={(e) => { setRepeticoes(Math.min(maxRepeticoes, Math.max(1, Number(e.target.value) || 1))); setErroForm(''); }} />
                </FormField>
              )}
            </div>

            {recorrencia !== 'nenhuma' && dataFim && (
              geracao.erro ? <Alert tone="warning">{geracao.erro}</Alert> : (
                <div className="cal-repeticoes">
                  <p>
                    {pluralizar(periodosNovos.length, 'pacote será criado', 'pacotes serão criados')}
                    {periodosIgnorados > 0 && ` · ${periodosIgnorados} já existe${periodosIgnorados > 1 ? 'm' : ''} e será${periodosIgnorados > 1 ? 'ão' : ''} ignorado${periodosIgnorados > 1 ? 's' : ''}`}
                  </p>
                  <ul>
                    {geracao.periodos.map((p) => (
                      <li key={p.data_inicial} className={p.conflito ? 'is-conflito' : undefined}>
                        {formatarData(p.data_inicial)} → {formatarData(p.data_final)}
                        {p.conflito && <em>já existe</em>}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            )}

            {erroForm && <Alert tone="danger">{erroForm}</Alert>}

            <div className="cal-form-actions">
              <button type="button" className="btn btn-ghost" onClick={resetar} disabled={salvando}>Limpar</button>
              <button type="submit" className="btn btn-primary" disabled={salvando}>
                {salvando ? <><FaSpinner className="spin" /> Salvando…</>
                  : <><FaCheck /> {recorrencia !== 'nenhuma' && periodosNovos.length > 1 ? `Salvar ${periodosNovos.length} pacotes` : 'Salvar pacote'}</>}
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
                          <button type="button" className="btn btn-icon" onClick={() => repetirPacote(p)} aria-label={`Repetir ${p.descricao}`} title="Repetir pacote">
                            <FaRedo />
                          </button>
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
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => repetirPacote(p)}>
                      <FaRedo /> Repetir
                    </button>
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

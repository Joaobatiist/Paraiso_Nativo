import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FaCheck, FaTimes, FaSyncAlt, FaPlus, FaEye, FaCalendarAlt, FaUserFriends,
  FaCreditCard, FaEnvelope, FaSearch, FaArrowRight, FaBed,
} from 'react-icons/fa';
import { reservaService } from '@services/reservaService';
import CadastroReserva from './CadastroReserva';
import {
  PageHeader, StatusBadge, EmptyState, Alert, SearchInput, FilterTabs,
  TableSkeleton, Pagination, Modal, DetailList,
} from '@components/ui';
import { usePagination } from '@hooks/usePagination';
import { useConfirm, useToast } from '@hooks/useFeedback';
import { formatarData, formatarDataCurta, formatarMoeda, contarNoites, pluralizar } from '@utils/formatters';
import { ordenarReservasPorData } from '@utils/time';
import { normalizarBusca, iniciais } from '@utils/status';
import { hospedeDaReserva } from '@utils/hospede';
import './GerenciarReservas.css';

const FILTROS = [
  { value: 'todas', label: 'Todas' },
  { value: 'pendente', label: 'Pendentes' },
  { value: 'confirmada', label: 'Confirmadas' },
  { value: 'cancelada', label: 'Canceladas' },
];

const Periodo = ({ r }) => {
  const noites = contarNoites(r.data_checkin, r.data_checkout);
  return (
    <div className="cell-stack">
      <span className="nowrap">{formatarDataCurta(r.data_checkin)} → {formatarDataCurta(r.data_checkout)}</span>
      <span className="cell-secondary">{pluralizar(noites, 'noite', 'noites')}</span>
    </div>
  );
};

const GerenciarReservas = ({ modoCliente = false, userId = null, onNavigate }) => {
  const toast = useToast();
  const confirm = useConfirm();

  const [reservas, setReservas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState('todas');
  const [busca, setBusca] = useState('');
  const [mostrarCadastro, setMostrarCadastro] = useState(false);
  const [selecionada, setSelecionada] = useState(null);
  const [acaoEmAndamento, setAcaoEmAndamento] = useState(null); // id da reserva em atualização
  const [pagando, setPagando] = useState(false);

  const carregar = useCallback(async (force = false) => {
    setLoading(true);
    setErro('');
    try {
      const data = modoCliente && userId
        ? await reservaService.listarPorUsuario(userId, { force })
        : await reservaService.listarTodas({ force });
      setReservas(ordenarReservasPorData(data || []));
    } catch (e) {
      setErro('Não foi possível carregar as reservas. ' + (e.message || ''));
    } finally {
      setLoading(false);
    }
  }, [modoCliente, userId]);

  useEffect(() => { carregar(); }, [carregar]);

  const contagem = useMemo(() => {
    const c = { todas: reservas.length, pendente: 0, confirmada: 0, cancelada: 0 };
    reservas.forEach((r) => { if (c[r.status_reserva] != null) c[r.status_reserva] += 1; });
    return c;
  }, [reservas]);

  const filtradas = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    return reservas.filter((r) => {
      if (filtro !== 'todas' && r.status_reserva !== filtro) return false;
      if (!termo) return true;
      const alvo = normalizarBusca([
        hospedeDaReserva(r).nome, hospedeDaReserva(r).email, hospedeDaReserva(r).documento, hospedeDaReserva(r).telefone, r.acomodacoes?.nome,
      ].join(' '));
      return alvo.includes(termo);
    });
  }, [reservas, filtro, busca]);

  const pagination = usePagination(filtradas, { resetKey: `${filtro}|${busca}` });

  const atualizarLocal = (id, status) => {
    setReservas((prev) => prev.map((r) => (r.id === id ? { ...r, status_reserva: status } : r)));
    setSelecionada((s) => (s && s.id === id ? { ...s, status_reserva: status } : s));
  };

  const mudarStatus = async (reserva, novoStatus) => {
    if (novoStatus === 'cancelada') {
      const ok = await confirm({
        title: 'Cancelar reserva?',
        message: modoCliente
          ? 'Sua reserva será cancelada e as datas ficarão livres para outros hóspedes. Esta ação não pode ser desfeita.'
          : `A reserva de ${hospedeDaReserva(reserva).nome || 'hóspede'} em ${reserva.acomodacoes?.nome || 'acomodação'} será cancelada. Esta ação não pode ser desfeita.`,
        confirmLabel: 'Cancelar reserva',
        cancelLabel: 'Manter reserva',
        tone: 'danger',
      });
      if (!ok) return;
    }

    setAcaoEmAndamento(reserva.id);
    try {
      const resultado = await reservaService.mudarStatus(reserva.id, novoStatus);
      if (!resultado) throw new Error('Verifique suas permissões e tente novamente.');
      atualizarLocal(reserva.id, novoStatus);
      toast.success(novoStatus === 'confirmada' ? 'Reserva confirmada.' : 'Reserva cancelada.');
    } catch (e) {
      toast.error('Não foi possível atualizar a reserva. ' + (e.message || ''));
    } finally {
      setAcaoEmAndamento(null);
    }
  };

  const pagar = async (reserva) => {
    setPagando(true);
    try {
      const url = await reservaService.iniciarPagamento(reserva.id);
      window.location.href = url;
    } catch {
      toast.error('Não foi possível iniciar o pagamento. Tente novamente.');
      setPagando(false);
    }
  };

  const irParaReservar = () => {
    if (onNavigate) onNavigate('reservar');
    else window.location.href = '/dashboard?page=reservar';
  };

  /* ───────────── Estados de lista ───────────── */
  const semResultados = !loading && filtradas.length === 0;
  const listaVazia = !loading && reservas.length === 0;

  const renderVazio = () => {
    if (listaVazia) {
      return (
        <EmptyState
          icon={FaCalendarAlt}
          title={modoCliente ? 'Você ainda não tem reservas' : 'Nenhuma reserva cadastrada'}
          description={modoCliente
            ? 'Escolha uma acomodação e garanta seus dias de descanso no Paraíso Nativo.'
            : 'Reservas feitas pelo site ou cadastradas manualmente aparecerão aqui.'}
          action={modoCliente ? (
            <button type="button" className="btn btn-primary" onClick={irParaReservar}><FaPlus /> Fazer reserva</button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setMostrarCadastro(true)}><FaPlus /> Nova reserva</button>
          )}
        />
      );
    }
    return (
      <EmptyState
        icon={FaSearch}
        title="Nenhuma reserva encontrada"
        description="Tente outro termo de busca ou altere o filtro de status."
        action={(
          <button type="button" className="btn btn-secondary" onClick={() => { setBusca(''); setFiltro('todas'); }}>
            Limpar filtros
          </button>
        )}
      />
    );
  };

  /* ───────────── Ações de linha (admin) ───────────── */
  const renderAcoes = (r, compact = false) => {
    const ocupado = acaoEmAndamento === r.id;
    if (compact) {
      return (
        <div className="list-item-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelecionada(r)}>
            <FaEye /> Detalhes
          </button>
          {r.status_reserva !== 'confirmada' && (
            <button type="button" className="btn btn-success btn-sm" disabled={ocupado} onClick={() => mudarStatus(r, 'confirmada')}>
              <FaCheck /> Confirmar
            </button>
          )}
          {r.status_reserva !== 'cancelada' && (
            <button type="button" className="btn btn-danger-soft btn-sm" disabled={ocupado} onClick={() => mudarStatus(r, 'cancelada')}>
              <FaTimes /> Cancelar
            </button>
          )}
        </div>
      );
    }
    return (
      <div className="actions-inner">
        <button type="button" className="btn btn-icon is-primary" title="Ver detalhes" aria-label="Ver detalhes" onClick={() => setSelecionada(r)}>
          <FaEye />
        </button>
        {r.status_reserva !== 'confirmada' ? (
          <button type="button" className="btn btn-icon is-success" title="Confirmar reserva" aria-label="Confirmar reserva" disabled={ocupado} onClick={() => mudarStatus(r, 'confirmada')}>
            <FaCheck />
          </button>
        ) : <span className="btn-icon-slot" aria-hidden="true" />}
        {r.status_reserva !== 'cancelada' ? (
          <button type="button" className="btn btn-icon is-danger" title="Cancelar reserva" aria-label="Cancelar reserva" disabled={ocupado} onClick={() => mudarStatus(r, 'cancelada')}>
            <FaTimes />
          </button>
        ) : <span className="btn-icon-slot" aria-hidden="true" />}
      </div>
    );
  };

  /* ───────────── Visão admin: tabela ───────────── */
  const renderAdmin = () => (
    <>
      <div className="table-wrap table-desktop">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Hóspede</th>
              <th scope="col">Acomodação</th>
              <th scope="col">Período</th>
              <th scope="col" className="num">Valor</th>
              <th scope="col">Status</th>
              <th scope="col" className="actions"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {pagination.pageItems.map((r) => (
              <tr key={r.id}>
                <td>
                  <div className="cell-media">
                    <span className="avatar" aria-hidden="true">{iniciais(hospedeDaReserva(r).nome)}</span>
                    <div className="cell-stack">
                      <span className="cell-primary">{hospedeDaReserva(r).nome || 'Hóspede sem cadastro'}</span>
                      <span className="cell-secondary">{hospedeDaReserva(r).email || hospedeDaReserva(r).telefone || '—'}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <div className="cell-stack">
                    <span>{r.acomodacoes?.nome || '—'}</span>
                    {r.hospedes ? <span className="cell-secondary">{pluralizar(Number(r.hospedes), 'hóspede', 'hóspedes')}</span> : null}
                  </div>
                </td>
                <td><Periodo r={r} /></td>
                <td className="num">{formatarMoeda(r.valor_total)}</td>
                <td><StatusBadge status={r.status_reserva} /></td>
                <td className="actions">{renderAcoes(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="list-mobile">
        {pagination.pageItems.map((r) => (
          <article key={r.id} className="list-item">
            <div className="list-item-head">
              <div className="cell-media">
                <span className="avatar" aria-hidden="true">{iniciais(hospedeDaReserva(r).nome)}</span>
                <div className="cell-stack">
                  <span className="cell-primary">{hospedeDaReserva(r).nome || 'Hóspede sem cadastro'}</span>
                  <span className="cell-secondary">{r.acomodacoes?.nome || '—'}</span>
                </div>
              </div>
              <StatusBadge status={r.status_reserva} />
            </div>
            <dl className="list-item-meta">
              <div><dt>Check-in</dt><dd>{formatarData(r.data_checkin)}</dd></div>
              <div><dt>Check-out</dt><dd>{formatarData(r.data_checkout)}</dd></div>
              <div><dt>Noites</dt><dd>{contarNoites(r.data_checkin, r.data_checkout)}</dd></div>
              <div><dt>Valor</dt><dd>{formatarMoeda(r.valor_total)}</dd></div>
            </dl>
            {renderAcoes(r, true)}
          </article>
        ))}
      </div>
    </>
  );

  /* ───────────── Visão cliente: cards ───────────── */
  const renderCliente = () => (
    <div className="booking-list">
      {pagination.pageItems.map((r) => {
        const noites = contarNoites(r.data_checkin, r.data_checkout);
        const pendente = r.status_reserva === 'pendente';
        return (
          <article key={r.id} className={`booking-card is-${r.status_reserva || 'pendente'}`}>
            <div className="booking-card-main">
              <div className="booking-card-title">
                <span className="booking-card-icon" aria-hidden="true"><FaBed /></span>
                <div className="cell-stack">
                  <h3>{r.acomodacoes?.nome || 'Acomodação'}</h3>
                  <span className="cell-secondary">Reserva feita em {formatarData(r.criado_em)}</span>
                </div>
              </div>
              <StatusBadge status={r.status_reserva} />
            </div>

            <dl className="booking-card-facts">
              <div><dt><FaCalendarAlt aria-hidden="true" /> Check-in</dt><dd>{formatarData(r.data_checkin)}</dd></div>
              <div><dt><FaCalendarAlt aria-hidden="true" /> Check-out</dt><dd>{formatarData(r.data_checkout)}</dd></div>
              <div><dt><FaUserFriends aria-hidden="true" /> Estadia</dt><dd>{pluralizar(noites, 'noite', 'noites')}{r.hospedes ? ` · ${pluralizar(Number(r.hospedes), 'hóspede', 'hóspedes')}` : ''}</dd></div>
              <div><dt>Total</dt><dd className="booking-card-total">{formatarMoeda(r.valor_total)}</dd></div>
            </dl>

            <div className="booking-card-actions">
              {pendente && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => pagar(r)} disabled={pagando}>
                  <FaCreditCard /> Concluir pagamento
                </button>
              )}
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelecionada(r)}>
                Ver detalhes
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );

  /* ───────────── Modal de detalhes ───────────── */
  const renderDetalhes = () => {
    const r = selecionada;
    const noites = contarNoites(r.data_checkin, r.data_checkout);
    const ocupado = acaoEmAndamento === r.id || pagando;
    const status = r.status_reserva || 'pendente';

    const footer = modoCliente ? (
      <>
        <button type="button" className="btn btn-secondary" onClick={() => setSelecionada(null)} disabled={ocupado}>Fechar</button>
        {status === 'pendente' && (
          <>
            <button type="button" className="btn btn-danger-soft" onClick={() => mudarStatus(r, 'cancelada')} disabled={ocupado}>
              Cancelar reserva
            </button>
            <button type="button" className="btn btn-primary" onClick={() => pagar(r)} disabled={ocupado}>
              {pagando ? <><FaSyncAlt className="spin" /> Redirecionando…</> : <>Concluir pagamento <FaArrowRight /></>}
            </button>
          </>
        )}
      </>
    ) : (
      <>
        <button type="button" className="btn btn-secondary" onClick={() => setSelecionada(null)} disabled={ocupado}>Fechar</button>
        {status !== 'cancelada' && (
          <button type="button" className="btn btn-danger-soft" onClick={() => mudarStatus(r, 'cancelada')} disabled={ocupado}>
            <FaTimes /> Cancelar
          </button>
        )}
        {status !== 'confirmada' && (
          <button type="button" className="btn btn-success" onClick={() => mudarStatus(r, 'confirmada')} disabled={ocupado}>
            <FaCheck /> Confirmar
          </button>
        )}
      </>
    );

    return (
      <Modal
        title={r.acomodacoes?.nome || 'Detalhes da reserva'}
        subtitle={`${formatarData(r.data_checkin)} a ${formatarData(r.data_checkout)} · ${pluralizar(noites, 'noite', 'noites')}`}
        icon={FaCalendarAlt}
        onClose={() => setSelecionada(null)}
        busy={ocupado}
        footer={footer}
      >
        {modoCliente && status === 'pendente' && (
          <div className="modal-alert">
            <Alert tone="warning" title="Pagamento pendente">
              Conclua o pagamento para garantir sua reserva. Reservas não pagas são canceladas automaticamente.
            </Alert>
          </div>
        )}
        {modoCliente && status === 'confirmada' && (
          <div className="modal-alert">
            <Alert tone="success" title="Reserva confirmada!">
              Enviamos um e-mail de <strong className="inline">paraisonativo@gmail.com</strong> com os detalhes do check-in e as regras da pousada.
            </Alert>
          </div>
        )}
        {modoCliente && status === 'cancelada' && (
          <div className="modal-alert">
            <Alert tone="danger" title="Reserva cancelada">Esta reserva não está mais ativa.</Alert>
          </div>
        )}

        {!modoCliente && (
          <div className="detail-group">
            <p className="detail-group-title">Hóspede</p>
            <DetailList items={[
              { label: 'Nome', value: hospedeDaReserva(r).nome || '—' },
              { label: 'Documento', value: hospedeDaReserva(r).documento || '—' },
              { label: 'E-mail', value: hospedeDaReserva(r).email ? <a href={`mailto:${hospedeDaReserva(r).email}`}>{hospedeDaReserva(r).email}</a> : '—' },
              { label: 'Telefone', value: hospedeDaReserva(r).telefone || '—' },
              { label: 'Conta no site', value: hospedeDaReserva(r).temConta ? 'Sim' : 'Não (reserva feita pela recepção)' },
            ]} />
          </div>
        )}

        <div className="detail-group">
          <p className="detail-group-title">Estadia</p>
          <DetailList items={[
            { label: 'Check-in', value: `${formatarData(r.data_checkin)}${modoCliente ? ' · a partir das 14h' : ''}` },
            { label: 'Check-out', value: `${formatarData(r.data_checkout)}${modoCliente ? ' · até as 12h' : ''}` },
            { label: 'Hóspedes', value: r.hospedes ? pluralizar(Number(r.hospedes), 'hóspede', 'hóspedes') : '—' },
            { label: 'Status', value: <StatusBadge status={status} /> },
          ]} />
        </div>

        <div className="detail-group">
          <p className="detail-group-title">Pagamento</p>
          <DetailList items={[
            { label: 'Valor total', value: <strong>{formatarMoeda(r.valor_total)}</strong> },
            { label: 'Pagamento', value: <StatusBadge status={r.status_pagamento} kind="pagamento" /> },
            { label: 'Criada em', value: formatarData(r.criado_em) },
          ]} />
        </div>

        {modoCliente && status === 'confirmada' && (
          <p className="booking-help"><FaEnvelope aria-hidden="true" /> Não recebeu o e-mail? Verifique a caixa de spam.</p>
        )}
      </Modal>
    );
  };

  return (
    <div className="page">
      <PageHeader
        title={modoCliente ? 'Minhas reservas' : 'Reservas'}
        description={modoCliente
          ? 'Acompanhe o status e os pagamentos das suas estadias.'
          : 'Confirme, cancele e acompanhe todas as reservas da pousada.'}
      >
        <button type="button" className="btn btn-secondary" onClick={() => carregar(true)} disabled={loading}>
          <FaSyncAlt className={loading ? 'spin' : undefined} /> Atualizar
        </button>
        {modoCliente ? (
          <button type="button" className="btn btn-primary" onClick={irParaReservar}>
            <FaPlus /> Fazer reserva
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => setMostrarCadastro(true)}>
            <FaPlus /> Nova reserva
          </button>
        )}
      </PageHeader>

      {erro && <Alert tone="danger">{erro}</Alert>}

      <section className="card">
        <div className="toolbar">
          {!modoCliente && (
            <SearchInput
              value={busca}
              onChange={setBusca}
              placeholder="Buscar hóspede, CPF ou acomodação"
              label="Buscar reservas"
            />
          )}
          <FilterTabs
            label="Filtrar por status"
            value={filtro}
            onChange={setFiltro}
            options={FILTROS.map((f) => ({ ...f, count: loading ? null : contagem[f.value] }))}
          />
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={modoCliente ? 4 : 6} />
        ) : semResultados ? (
          renderVazio()
        ) : modoCliente ? (
          renderCliente()
        ) : (
          renderAdmin()
        )}

        <Pagination pagination={pagination} label={filtradas.length === 1 ? 'reserva' : 'reservas'} />
      </section>

      {mostrarCadastro && !modoCliente && (
        <CadastroReserva
          onClose={() => setMostrarCadastro(false)}
          onSuccess={() => { setMostrarCadastro(false); carregar(true); toast.success('Reserva criada com sucesso.'); }}
        />
      )}

      {selecionada && renderDetalhes()}
    </div>
  );
};

export default GerenciarReservas;

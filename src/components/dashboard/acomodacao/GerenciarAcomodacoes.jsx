import { useCallback, useEffect, useMemo, useState } from 'react';
import { FaBed, FaEdit, FaSyncAlt, FaPlus, FaSearch, FaImages, FaUserFriends } from 'react-icons/fa';
import { acomodacaoService } from '@services/acomodacaoService';
import {
  PageHeader, EmptyState, Alert, SearchInput, FilterTabs, TableSkeleton, Pagination,
} from '@components/ui';
import { usePagination } from '@hooks/usePagination';
import { useToast } from '@hooks/useFeedback';
import { formatarMoeda, pluralizar } from '@utils/formatters';
import { ACOMODACAO_STATUS_OPCOES, getStatusInfo, normalizarBusca } from '@utils/status';
import EditarAcomodacaoModal from './EditarAcomodacaoModal';
import './GerenciarAcomodacoes.css';

const capaDe = (a) => a.url_capa || a.galeria_fotos?.[0]?.url_imagem || null;

const Thumb = ({ a }) => {
  const capa = capaDe(a);
  return capa
    ? <img src={capa} alt="" className="thumb" loading="lazy" />
    : <span className="thumb" aria-hidden="true"><FaBed /></span>;
};

const GerenciarAcomodacoes = ({ onNovaCadastro }) => {
  const toast = useToast();
  const [acomodacoes, setAcomodacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [editando, setEditando] = useState(null);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('todas');
  const [salvandoStatus, setSalvandoStatus] = useState(null);

  const carregar = useCallback(async (force = false) => {
    setLoading(true);
    setErro('');
    try {
      const data = await acomodacaoService.listarTodasComFotos({ force });
      setAcomodacoes([...(data || [])].sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR')));
    } catch (e) {
      setErro('Não foi possível carregar as acomodações. ' + (e.message || ''));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const contagem = useMemo(() => {
    const c = { todas: acomodacoes.length };
    ACOMODACAO_STATUS_OPCOES.forEach((o) => { c[o.value] = 0; });
    acomodacoes.forEach((a) => { const s = a.status || 'disponivel'; c[s] = (c[s] || 0) + 1; });
    return c;
  }, [acomodacoes]);

  const filtradas = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    return acomodacoes.filter((a) => {
      if (filtro !== 'todas' && (a.status || 'disponivel') !== filtro) return false;
      return !termo || normalizarBusca(`${a.nome} ${a.descricao || ''}`).includes(termo);
    });
  }, [acomodacoes, busca, filtro]);

  const pagination = usePagination(filtradas, { resetKey: `${filtro}|${busca}` });

  const handleMudarStatus = async (a, novoStatus) => {
    const anterior = a.status;
    setSalvandoStatus(a.id);
    setAcomodacoes((prev) => prev.map((x) => (x.id === a.id ? { ...x, status: novoStatus } : x)));
    try {
      await acomodacaoService.atualizarStatus(a.id, novoStatus);
      toast.success(`${a.nome}: status alterado para ${getStatusInfo(novoStatus, 'acomodacao').label}.`);
    } catch (e) {
      setAcomodacoes((prev) => prev.map((x) => (x.id === a.id ? { ...x, status: anterior } : x)));
      toast.error('Não foi possível alterar o status. ' + (e.message || ''));
    } finally {
      setSalvandoStatus(null);
    }
  };

  const renderStatusSelect = (a) => {
    const atual = a.status || 'disponivel';
    const { tone } = getStatusInfo(atual, 'acomodacao');
    return (
      <select
        className={`select select-inline tone-${tone}`}
        value={atual}
        disabled={salvandoStatus === a.id}
        onChange={(e) => handleMudarStatus(a, e.target.value)}
        aria-label={`Status de ${a.nome}`}
      >
        {ACOMODACAO_STATUS_OPCOES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  };

  const renderLista = () => (
    <>
      <div className="table-wrap table-desktop">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Acomodação</th>
              <th scope="col" className="num">Diária</th>
              <th scope="col">Capacidade</th>
              <th scope="col">Unidades</th>
              <th scope="col">Fotos</th>
              <th scope="col">Status</th>
              <th scope="col" className="actions"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {pagination.pageItems.map((a) => {
              const nFotos = a.galeria_fotos?.length || 0;
              return (
                <tr key={a.id}>
                  <td>
                    <div className="cell-media">
                      <Thumb a={a} />
                      <div className="cell-stack acom-cell-text">
                        <span className="cell-primary">{a.nome}</span>
                        {a.descricao && <span className="cell-secondary acom-desc" title={a.descricao}>{a.descricao}</span>}
                      </div>
                    </div>
                  </td>
                  <td className="num nowrap">{formatarMoeda(a.preco_diaria)}</td>
                  <td className="nowrap">{a.capacidade_pessoas ? pluralizar(Number(a.capacidade_pessoas), 'pessoa', 'pessoas') : '—'}</td>
                  <td className="tabular">{a.quantidade || 1}</td>
                  <td>
                    <span className={`acom-fotos${nFotos === 0 ? ' is-empty' : ''}`}>
                      <FaImages aria-hidden="true" /> {nFotos}
                    </span>
                  </td>
                  <td>{renderStatusSelect(a)}</td>
                  <td className="actions">
                    <button type="button" className="btn btn-icon is-primary" title="Editar" aria-label={`Editar ${a.nome}`} onClick={() => setEditando(a)}>
                      <FaEdit />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="list-mobile">
        {pagination.pageItems.map((a) => (
          <article key={a.id} className="list-item">
            <div className="list-item-head">
              <div className="cell-media">
                <Thumb a={a} />
                <div className="cell-stack">
                  <span className="cell-primary">{a.nome}</span>
                  <span className="cell-secondary">{formatarMoeda(a.preco_diaria)} / noite</span>
                </div>
              </div>
            </div>
            <dl className="list-item-meta">
              <div><dt>Capacidade</dt><dd><FaUserFriends aria-hidden="true" /> {a.capacidade_pessoas || '—'}</dd></div>
              <div><dt>Unidades · Fotos</dt><dd>{a.quantidade || 1} · {a.galeria_fotos?.length || 0}</dd></div>
            </dl>
            <div className="list-item-actions">
              {renderStatusSelect(a)}
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditando(a)}><FaEdit /> Editar</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );

  return (
    <div className="page">
      <PageHeader title="Acomodações" description="Gerencie preços, capacidade e disponibilidade dos quartos exibidos no site.">
        <button type="button" className="btn btn-secondary" onClick={() => carregar(true)} disabled={loading}>
          <FaSyncAlt className={loading ? 'spin' : undefined} /> Atualizar
        </button>
        {onNovaCadastro && (
          <button type="button" className="btn btn-primary" onClick={onNovaCadastro}>
            <FaPlus /> Nova acomodação
          </button>
        )}
      </PageHeader>

      {erro && <Alert tone="danger">{erro}</Alert>}

      <section className="card">
        <div className="toolbar">
          <SearchInput value={busca} onChange={setBusca} placeholder="Buscar acomodação" label="Buscar acomodações" />
          <FilterTabs
            label="Filtrar por status"
            value={filtro}
            onChange={setFiltro}
            options={[
              { value: 'todas', label: 'Todas', count: loading ? null : contagem.todas },
              ...ACOMODACAO_STATUS_OPCOES.map((o) => ({ value: o.value, label: o.label, count: loading ? null : contagem[o.value] })),
            ]}
          />
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : acomodacoes.length === 0 ? (
          <EmptyState
            icon={FaBed}
            title="Nenhuma acomodação cadastrada"
            description="Cadastre a primeira acomodação para que ela apareça no site e possa receber reservas."
            action={onNovaCadastro && (
              <button type="button" className="btn btn-primary" onClick={onNovaCadastro}><FaPlus /> Cadastrar acomodação</button>
            )}
          />
        ) : filtradas.length === 0 ? (
          <EmptyState
            icon={FaSearch}
            title="Nenhuma acomodação encontrada"
            description="Tente outro termo de busca ou altere o filtro."
            action={<button type="button" className="btn btn-secondary" onClick={() => { setBusca(''); setFiltro('todas'); }}>Limpar filtros</button>}
          />
        ) : (
          renderLista()
        )}

        <Pagination pagination={pagination} label={filtradas.length === 1 ? 'acomodação' : 'acomodações'} />
      </section>

      {editando && (
        <EditarAcomodacaoModal
          acomodacao={editando}
          onClose={() => setEditando(null)}
          onSalvo={(payload) => {
            setAcomodacoes((prev) => prev.map((x) => (x.id === editando.id ? { ...x, ...payload } : x)));
            toast.success('Alterações salvas.');
            setEditando(null);
          }}
        />
      )}
    </div>
  );
};

export default GerenciarAcomodacoes;

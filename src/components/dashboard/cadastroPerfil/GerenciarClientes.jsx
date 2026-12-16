import { useCallback, useEffect, useMemo, useState } from 'react';
import { FaSyncAlt, FaUserPlus, FaEye, FaUsers, FaSearch, FaUser } from 'react-icons/fa';
import { supabaseService } from '@services/supabaseService';
import {
  PageHeader, EmptyState, Alert, SearchInput, FilterTabs, TableSkeleton, Pagination, Modal, DetailList, StatusBadge,
} from '@components/ui';
import { usePagination } from '@hooks/usePagination';
import { useToast } from '@hooks/useFeedback';
import { normalizarBusca, iniciais } from '@utils/status';
import CadastroFuncionario from './CadastroFuncionario';

const roleDe = (p) => (String(p.role || 'cliente').toLowerCase() === 'admin' ? 'admin' : 'cliente');

const localDe = (p) => [p.cidade, p.estado].filter(Boolean).join(' / ') || '—';

const GerenciarClientes = () => {
  const toast = useToast();
  const [perfis, setPerfis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [selecionado, setSelecionado] = useState(null);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('todos');

  const carregar = useCallback(async (force = false) => {
    setLoading(true);
    setErro('');
    try {
      const data = await supabaseService.getAll('perfis', '*', { force });
      setPerfis([...(data || [])].sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR')));
    } catch (e) {
      setErro('Não foi possível carregar os usuários. ' + (e.message || ''));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const contagem = useMemo(() => {
    const c = { todos: perfis.length, cliente: 0, admin: 0 };
    perfis.forEach((p) => { c[roleDe(p)] += 1; });
    return c;
  }, [perfis]);

  const filtrados = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    const termoDigitos = busca.replace(/\D/g, '');
    return perfis.filter((p) => {
      if (filtro !== 'todos' && roleDe(p) !== filtro) return false;
      if (!termo) return true;
      const texto = normalizarBusca(`${p.nome || ''} ${p.email || ''} ${p.cidade || ''}`);
      const digitos = `${p.documento || ''}${p.telefone || ''}`.replace(/\D/g, '');
      return texto.includes(termo) || (termoDigitos.length >= 3 && digitos.includes(termoDigitos));
    });
  }, [perfis, busca, filtro]);

  const pagination = usePagination(filtrados, { resetKey: `${filtro}|${busca}` });

  return (
    <div className="page">
      <PageHeader title="Usuários" description="Hóspedes cadastrados no site e administradores com acesso ao painel.">
        <button type="button" className="btn btn-secondary" onClick={() => carregar(true)} disabled={loading}>
          <FaSyncAlt className={loading ? 'spin' : undefined} /> Atualizar
        </button>
        <button type="button" className="btn btn-primary" onClick={() => setCadastroAberto(true)}>
          <FaUserPlus /> Novo administrador
        </button>
      </PageHeader>

      {erro && <Alert tone="danger">{erro}</Alert>}

      <section className="card">
        <div className="toolbar">
          <SearchInput value={busca} onChange={setBusca} placeholder="Buscar por nome, e-mail, CPF ou telefone" label="Buscar usuários" />
          <FilterTabs
            label="Filtrar por perfil"
            value={filtro}
            onChange={setFiltro}
            options={[
              { value: 'todos', label: 'Todos', count: loading ? null : contagem.todos },
              { value: 'cliente', label: 'Hóspedes', count: loading ? null : contagem.cliente },
              { value: 'admin', label: 'Administradores', count: loading ? null : contagem.admin },
            ]}
          />
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : perfis.length === 0 ? (
          <EmptyState icon={FaUsers} title="Nenhum usuário cadastrado" description="Os hóspedes aparecem aqui assim que criarem uma conta no site." />
        ) : filtrados.length === 0 ? (
          <EmptyState
            icon={FaSearch}
            title="Nenhum usuário encontrado"
            description="Tente outro termo de busca ou altere o filtro."
            action={<button type="button" className="btn btn-secondary" onClick={() => { setBusca(''); setFiltro('todos'); }}>Limpar filtros</button>}
          />
        ) : (
          <>
            <div className="table-wrap table-desktop">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Usuário</th>
                    <th scope="col">Documento</th>
                    <th scope="col">Telefone</th>
                    <th scope="col">Cidade</th>
                    <th scope="col">Perfil</th>
                    <th scope="col" className="actions"><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pagination.pageItems.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="cell-media">
                          <span className={`avatar${roleDe(p) === 'admin' ? '' : ' is-accent'}`} aria-hidden="true">{iniciais(p.nome || p.email)}</span>
                          <div className="cell-stack">
                            <span className="cell-primary">{p.nome || 'Sem nome'}</span>
                            <span className="cell-secondary">{p.email || '—'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="tabular nowrap">{p.documento || <span className="muted">—</span>}</td>
                      <td className="tabular nowrap">{p.telefone || <span className="muted">—</span>}</td>
                      <td>{localDe(p)}</td>
                      <td><StatusBadge status={roleDe(p)} kind="role" /></td>
                      <td className="actions">
                        <button type="button" className="btn btn-icon is-primary" title="Ver dados" aria-label={`Ver dados de ${p.nome || p.email}`} onClick={() => setSelecionado(p)}>
                          <FaEye />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="list-mobile">
              {pagination.pageItems.map((p) => (
                <article key={p.id} className="list-item">
                  <div className="list-item-head">
                    <div className="cell-media">
                      <span className={`avatar${roleDe(p) === 'admin' ? '' : ' is-accent'}`} aria-hidden="true">{iniciais(p.nome || p.email)}</span>
                      <div className="cell-stack">
                        <span className="cell-primary">{p.nome || 'Sem nome'}</span>
                        <span className="cell-secondary">{p.email || '—'}</span>
                      </div>
                    </div>
                    <StatusBadge status={roleDe(p)} kind="role" />
                  </div>
                  <div className="list-item-actions">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelecionado(p)}><FaEye /> Ver dados</button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <Pagination pagination={pagination} label={filtrados.length === 1 ? 'usuário' : 'usuários'} />
      </section>

      {cadastroAberto && (
        <CadastroFuncionario
          onClose={() => setCadastroAberto(false)}
          onSuccess={() => {
            setCadastroAberto(false);
            toast.success('Administrador cadastrado. O acesso ao painel já está liberado.');
            carregar(true);
          }}
        />
      )}

      {selecionado && (
        <Modal
          title={selecionado.nome || 'Usuário'}
          subtitle={selecionado.email}
          icon={FaUser}
          onClose={() => setSelecionado(null)}
          footer={<button type="button" className="btn btn-secondary" onClick={() => setSelecionado(null)}>Fechar</button>}
        >
          <div className="detail-group">
            <p className="detail-group-title">Identificação</p>
            <DetailList items={[
              { label: 'Nome', value: selecionado.nome || '—' },
              { label: 'Perfil', value: <StatusBadge status={roleDe(selecionado)} kind="role" /> },
              { label: 'Documento', value: selecionado.documento || '—' },
              { label: 'Telefone', value: selecionado.telefone || '—' },
              { label: 'E-mail', value: selecionado.email || '—', full: true },
            ]} />
          </div>
          <div className="detail-group">
            <p className="detail-group-title">Endereço</p>
            <DetailList items={[
              { label: 'Rua', value: selecionado.rua || '—', full: true },
              { label: 'Bairro', value: selecionado.bairro || '—' },
              { label: 'CEP', value: selecionado.cep || '—' },
              { label: 'Cidade', value: selecionado.cidade || '—' },
              { label: 'Estado', value: selecionado.estado || '—' },
            ]} />
          </div>
        </Modal>
      )}
    </div>
  );
};

export default GerenciarClientes;

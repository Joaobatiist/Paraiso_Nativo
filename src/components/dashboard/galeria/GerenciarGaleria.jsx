import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FaBed, FaSyncAlt, FaTrashAlt, FaCloudUploadAlt, FaImages, FaSpinner, FaTimes, FaSearch } from 'react-icons/fa';
import { acomodacaoService } from '@services/acomodacaoService';
import { galeriaService } from '@services/galeriaService';
import { storageService } from '@services/arquivoService';
import { PageHeader, EmptyState, Alert, SearchInput, Pagination } from '@components/ui';
import { usePagination } from '@hooks/usePagination';
import { useConfirm, useToast } from '@hooks/useFeedback';
import { normalizarBusca } from '@utils/status';
import { pluralizar } from '@utils/formatters';
import './GerenciarGaleria.css';

const GerenciarGaleria = () => {
  const toast = useToast();
  const confirm = useConfirm();
  const inputRef = useRef(null);

  const [acomodacoes, setAcomodacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [selecionadaId, setSelecionadaId] = useState(null);
  const [busca, setBusca] = useState('');
  const [arquivos, setArquivos] = useState([]); // [{ file, preview }]
  const [enviando, setEnviando] = useState(false);
  const [removendo, setRemovendo] = useState(null);
  const [arrastando, setArrastando] = useState(false);

  const carregar = useCallback(async (force = false) => {
    setLoading(true);
    setErro('');
    try {
      const data = await acomodacaoService.listarTodasComFotos({ force });
      const lista = [...(data || [])].sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
      setAcomodacoes(lista);
      setSelecionadaId((atual) => (lista.some((a) => a.id === atual) ? atual : lista[0]?.id ?? null));
    } catch (e) {
      setErro('Não foi possível carregar a galeria. ' + (e.message || ''));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  // Libera as URLs de pré-visualização restantes ao sair da tela
  const arquivosRef = useRef(arquivos);
  useEffect(() => { arquivosRef.current = arquivos; }, [arquivos]);
  useEffect(() => () => arquivosRef.current.forEach((a) => URL.revokeObjectURL(a.preview)), []);

  const limparArquivos = () => {
    arquivos.forEach((a) => URL.revokeObjectURL(a.preview));
    setArquivos([]);
  };

  const filtradas = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    return termo ? acomodacoes.filter((a) => normalizarBusca(a.nome).includes(termo)) : acomodacoes;
  }, [acomodacoes, busca]);

  const listaPag = usePagination(filtradas, { resetKey: busca });

  const selecionada = acomodacoes.find((a) => a.id === selecionadaId) || null;
  const fotos = useMemo(() => selecionada?.galeria_fotos || [], [selecionada]);
  const fotosPag = usePagination(fotos, { resetKey: String(selecionadaId) });

  const selecionar = (id) => {
    setSelecionadaId(id);
    limparArquivos();
  };

  const adicionarArquivos = (fileList) => {
    const imagens = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (imagens.length < (fileList?.length || 0)) toast.info('Apenas arquivos de imagem foram adicionados.');
    setArquivos((prev) => [...prev, ...imagens.map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
  };

  const removerArquivo = (idx) => {
    URL.revokeObjectURL(arquivos[idx].preview);
    setArquivos((prev) => prev.filter((_, i) => i !== idx));
  };

  const enviar = async () => {
    if (!selecionada || arquivos.length === 0) return;
    setEnviando(true);
    let enviados = 0;
    try {
      for (const { file } of arquivos) {
        const url = await storageService.subirFotoAcomodacao(file);
        await galeriaService.adicionarFoto(selecionada.id, url || null);
        enviados += 1;
      }
      toast.success(`${pluralizar(enviados, 'foto adicionada', 'fotos adicionadas')} em ${selecionada.nome}.`);
      limparArquivos();
    } catch (e) {
      toast.error(`Falha ao enviar${enviados ? ` (${enviados} enviada(s) antes do erro)` : ''}. ${e.message || ''}`);
    } finally {
      setEnviando(false);
      carregar(true);
    }
  };

  const removerFoto = async (foto) => {
    const ok = await confirm({
      title: 'Remover foto?',
      message: 'A foto deixará de aparecer no site para esta acomodação.',
      confirmLabel: 'Remover foto',
      tone: 'danger',
    });
    if (!ok) return;
    setRemovendo(foto.id);
    try {
      await galeriaService.removerFoto(foto.id);
      setAcomodacoes((prev) => prev.map((a) => (
        a.id === selecionadaId ? { ...a, galeria_fotos: (a.galeria_fotos || []).filter((f) => f.id !== foto.id) } : a
      )));
      toast.success('Foto removida.');
    } catch (e) {
      toast.error('Não foi possível remover a foto. ' + (e.message || ''));
    } finally {
      setRemovendo(null);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setArrastando(false);
    if (!enviando) adicionarArquivos(e.dataTransfer.files);
  };

  return (
    <div className="page">
      <PageHeader title="Galeria de fotos" description="Escolha uma acomodação para adicionar ou remover as fotos exibidas no site.">
        <button type="button" className="btn btn-secondary" onClick={() => carregar(true)} disabled={loading}>
          <FaSyncAlt className={loading ? 'spin' : undefined} /> Atualizar
        </button>
      </PageHeader>

      {erro && <Alert tone="danger">{erro}</Alert>}

      {!loading && acomodacoes.length === 0 ? (
        <section className="card">
          <EmptyState icon={FaBed} title="Nenhuma acomodação cadastrada" description="Cadastre uma acomodação antes de adicionar fotos." />
        </section>
      ) : (
        <div className="galeria-layout">
          {/* ── Lista de acomodações ── */}
          <section className="card galeria-lista" aria-label="Acomodações">
            <div className="toolbar">
              <SearchInput value={busca} onChange={setBusca} placeholder="Buscar acomodação" label="Buscar acomodação" />
            </div>

            {loading ? (
              <div className="galeria-lista-items">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="galeria-lista-item" aria-hidden="true">
                    <span className="skeleton thumb" />
                    <span className="skeleton" style={{ height: 12, flex: 1 }} />
                  </div>
                ))}
              </div>
            ) : filtradas.length === 0 ? (
              <EmptyState icon={FaSearch} title="Nada encontrado" description="Tente outro nome." />
            ) : (
              <div className="galeria-lista-items" role="listbox" aria-label="Selecione uma acomodação">
                {listaPag.pageItems.map((a) => {
                  const n = a.galeria_fotos?.length || 0;
                  const capa = a.url_capa || a.galeria_fotos?.[0]?.url_imagem;
                  const ativo = a.id === selecionadaId;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      role="option"
                      aria-selected={ativo}
                      className={`galeria-lista-item${ativo ? ' is-active' : ''}`}
                      onClick={() => selecionar(a.id)}
                    >
                      {capa ? <img src={capa} alt="" className="thumb" loading="lazy" /> : <span className="thumb"><FaBed /></span>}
                      <span className="cell-stack">
                        <span className="cell-primary">{a.nome}</span>
                        <span className={`cell-secondary${n === 0 ? ' text-warning' : ''}`}>
                          {n === 0 ? 'Sem fotos' : pluralizar(n, 'foto', 'fotos')}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <Pagination pagination={listaPag} label="acomodações" />
          </section>

          {/* ── Fotos da acomodação selecionada ── */}
          <section className="card galeria-detalhe" aria-live="polite">
            {!selecionada ? (
              <EmptyState icon={FaImages} title="Selecione uma acomodação" description="As fotos aparecerão aqui." />
            ) : (
              <>
                <div className="card-header">
                  <div>
                    <h3>{selecionada.nome}</h3>
                    <p>{fotos.length === 0 ? 'Nenhuma foto cadastrada' : pluralizar(fotos.length, 'foto no site', 'fotos no site')}</p>
                  </div>
                </div>

                <div className="card-body">
                  {/* Upload */}
                  <div
                    className={`dropzone${arrastando ? ' is-dragging' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
                    onDragLeave={() => setArrastando(false)}
                    onDrop={onDrop}
                  >
                    <FaCloudUploadAlt className="dropzone-icon" aria-hidden="true" />
                    <p><strong>Arraste imagens aqui</strong> ou</p>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => inputRef.current?.click()} disabled={enviando}>
                      Escolher arquivos
                    </button>
                    <p className="field-hint">JPG, PNG ou WEBP. Você pode selecionar várias de uma vez.</p>
                    <input
                      ref={inputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={(e) => { adicionarArquivos(e.target.files); e.target.value = ''; }}
                    />
                  </div>

                  {arquivos.length > 0 && (
                    <div className="upload-fila">
                      <div className="upload-fila-grid">
                        {arquivos.map((a, i) => (
                          <figure key={a.preview} className="foto-tile is-pending">
                            <img src={a.preview} alt={a.file.name} />
                            {!enviando && (
                              <button type="button" className="foto-tile-remove" onClick={() => removerArquivo(i)} aria-label={`Retirar ${a.file.name}`}>
                                <FaTimes />
                              </button>
                            )}
                          </figure>
                        ))}
                      </div>
                      <div className="upload-fila-acoes">
                        <span className="text-muted">{pluralizar(arquivos.length, 'imagem selecionada', 'imagens selecionadas')}</span>
                        <div className="upload-fila-botoes">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={limparArquivos} disabled={enviando}>Limpar</button>
                          <button type="button" className="btn btn-primary btn-sm" onClick={enviar} disabled={enviando}>
                            {enviando ? <><FaSpinner className="spin" /> Enviando…</> : <><FaCloudUploadAlt /> Enviar {arquivos.length > 1 ? `${arquivos.length} fotos` : 'foto'}</>}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Fotos publicadas */}
                  {fotos.length === 0 ? (
                    <p className="galeria-vazia text-muted">Esta acomodação ainda não tem fotos. Adicione pelo menos uma para que ela fique atraente no site.</p>
                  ) : (
                    <div className="foto-grid">
                      {fotosPag.pageItems.map((foto, i) => (
                        <figure key={foto.id} className="foto-tile">
                          <img src={foto.url_imagem} alt={`${selecionada.nome} — foto ${fotosPag.from + i}`} loading="lazy" />
                          <button
                            type="button"
                            className="foto-tile-remove"
                            onClick={() => removerFoto(foto)}
                            disabled={removendo === foto.id}
                            aria-label="Remover foto"
                            title="Remover foto"
                          >
                            {removendo === foto.id ? <FaSpinner className="spin" /> : <FaTrashAlt />}
                          </button>
                        </figure>
                      ))}
                    </div>
                  )}
                </div>

                <Pagination pagination={fotosPag} label="fotos" />
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default GerenciarGaleria;

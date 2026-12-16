import { useEffect, useMemo, useState } from 'react';
import {
  FaCalendarAlt, FaChevronLeft, FaChevronRight, FaImage, FaUserFriends, FaBed,
  FaLock, FaSpinner, FaTag, FaCheckCircle, FaArrowRight, FaExpand,
} from 'react-icons/fa';
import { acomodacaoService } from '@services/acomodacaoService';
import { reservaService } from '@services/reservaService';
import { perfilService } from '@services/perfilService';
import { calcularReservaService } from '@services/calcularReservaService';
import { pacotePromoService } from '@services/pacotePromoService';
import { useAuth } from '@hooks/useAuth';
import { usePagination } from '@hooks/usePagination';
import { normalizarAcomodacao } from '@utils/normalizadores';
import { calcularNoites, calcularDiariaPorHospedes, ACRESCIMO_POR_HOSPEDE, HOSPEDES_INCLUSOS, hospedesExtras } from '@utils/calculadores';
import { formatarMoeda, hoje, formatarData, pluralizar, dataMaximaReserva, dataDentroDoLimite } from '@utils/formatters';
import { validarReservaHome, perfilCamposFaltando } from '@utils/validators';
import { mascaraTelefone, mascaraCPF, mascaraCEP, apenasLetras, apenasLetrasNumeros } from '@utils/masks';
import { FormField, Alert, Pagination, StatusBadge, EmptyState } from '@components/ui';
import { datasEspeciaisNoPeriodo } from '@utils/feriados';
import { ComodidadesLista } from '@components/ui/Comodidades';
import PhotoModal from '@components/ui/PhotoModal';
import './Reserva.css';

const CAMPOS_PERFIL = [
  { campo: 'nome',      label: 'Nome completo', placeholder: 'Seu nome',        obrigatorio: true,  span: true, autoComplete: 'name' },
  { campo: 'documento', label: 'CPF ou CNPJ',   placeholder: '000.000.000-00',  obrigatorio: true,  inputMode: 'numeric' },
  { campo: 'telefone',  label: 'Telefone',      placeholder: '(00) 00000-0000', obrigatorio: true,  inputMode: 'tel', autoComplete: 'tel' },
  { campo: 'email',     label: 'E-mail',        placeholder: 'seu@email.com',   type: 'email', span: true, autoComplete: 'email' },
  { campo: 'cep',       label: 'CEP',           placeholder: '00000-000',       inputMode: 'numeric', autoComplete: 'postal-code' },
  { campo: 'rua',       label: 'Rua',           placeholder: 'Rua e número',    autoComplete: 'address-line1' },
  { campo: 'bairro',    label: 'Bairro',        placeholder: 'Bairro' },
  { campo: 'cidade',    label: 'Cidade',        placeholder: 'Cidade',          autoComplete: 'address-level2' },
  { campo: 'estado',    label: 'Estado',        placeholder: 'UF',              maxLength: 2, autoComplete: 'address-level1' },
];


const Reserva = () => {
  const [acomodacoes, setAcomodacoes] = useState([]);
  const [loadingAcomodacoes, setLoadingAcomodacoes] = useState(true);
  const { session, perfil, loading: loadingAuth } = useAuth();
  const [erro, setErro] = useState('');
  const [acomodacaoSelecionadaId, setAcomodacaoSelecionadaId] = useState('');
  const [fotoAtivaIndex, setFotoAtivaIndex] = useState(0);
  const [fotoAmpliada, setFotoAmpliada] = useState(false);
  const [form, setForm] = useState({ data_checkin: '', data_checkout: '', hospedes: 1 });
  const [perfilForm, setPerfilForm] = useState({
    nome: '', email: '', documento: '', telefone: '',
    cep: '', rua: '', bairro: '', cidade: '', estado: '',
  });
  const [salvando, setSalvando] = useState(false);
  const [calculo, setCalculo] = useState(null);

  // Preenche com o perfil salvo (ou com os dados da conta, se ainda não houver perfil)
  // sem apagar o que o hóspede já digitou.
  useEffect(() => {
    if (!session?.user?.id) return;
    const base = perfil || {};
    setPerfilForm((prev) => {
      const escolher = (campo, fallback = '') => base[campo] || prev[campo] || fallback;
      return {
        nome:      escolher('nome', session.user.user_metadata?.nome || ''),
        email:     escolher('email', session.user.email || ''),
        documento: escolher('documento'),
        telefone:  escolher('telefone'),
        cep:       escolher('cep'),
        rua:       escolher('rua'),
        bairro:    escolher('bairro'),
        cidade:    escolher('cidade'),
        estado:    escolher('estado'),
      };
    });
  }, [perfil, session?.user?.id, session?.user?.email, session?.user?.user_metadata?.nome]);

  const camposFaltando = perfilCamposFaltando(perfilForm);

  useEffect(() => {
    let cancelado = false;

    const carregar = async () => {
      if (loadingAuth) return;

      if (!session?.user?.id) {
        if (!cancelado) {
          setAcomodacoes([]);
          setAcomodacaoSelecionadaId('');
          setLoadingAcomodacoes(false);
        }
        return;
      }

      setLoadingAcomodacoes(true);
      try {
        const data = await acomodacaoService.listarTodasComFotos();
        if (cancelado) return;

        const lista = (data || []).map(normalizarAcomodacao);
        setAcomodacoes(lista);

        if (!lista.length) return;
        const params = new URLSearchParams(window.location.search);
        const preSelecionada = params.get('acomodacao');
        const existe = lista.some((item) => String(item.id) === String(preSelecionada));
        const primeiraDisponivel = lista.find((i) => i.status === 'disponivel') || lista[0];
        const escolhida = existe ? lista.find((item) => String(item.id) === String(preSelecionada)) : primeiraDisponivel;
        setAcomodacaoSelecionadaId(escolhida.id);

        // Datas e hóspedes vindos da busca da home (só aceita valores válidos).
        const checkin = params.get('checkin') || '';
        const checkout = params.get('checkout') || '';
        const hospedes = Number(params.get('hospedes'));
        if (dataDentroDoLimite(checkin) && dataDentroDoLimite(checkout) && checkout > checkin) {
          setForm((prev) => ({
            ...prev,
            data_checkin: checkin,
            data_checkout: checkout,
            hospedes: hospedes >= 1 ? Math.min(hospedes, escolhida.capacidadePessoas || 1) : prev.hospedes,
          }));
        }
      } catch (error) {
        console.error('Erro ao carregar acomodações:', error);
        if (!cancelado) setErro('Não foi possível carregar as acomodações. Recarregue a página.');
      } finally {
        if (!cancelado) setLoadingAcomodacoes(false);
      }
    };

    carregar();
    return () => { cancelado = true; };
  }, [session?.user?.id, loadingAuth]);

  const pagination = usePagination(acomodacoes);

  const acomodacaoSelecionada = useMemo(
    () => acomodacoes.find((item) => String(item.id) === String(acomodacaoSelecionadaId)) || null,
    [acomodacoes, acomodacaoSelecionadaId],
  );

  useEffect(() => {
    let cancelado = false;
    const calcularValor = async () => {
      if (!acomodacaoSelecionada?.id || !form.data_checkin || !form.data_checkout || form.data_checkout <= form.data_checkin) {
        setCalculo(null);
        return;
      }
      try {
        const resultado = await calcularReservaService.calcularValorTotal(
          acomodacaoSelecionada.id,
          form.data_checkin,
          form.data_checkout,
          acomodacaoSelecionada.precoDiaria,
          form.hospedes,
        );
        if (!cancelado) setCalculo(resultado);
      } catch {
        if (!cancelado) setCalculo(null);
      }
    };
    calcularValor();
    return () => { cancelado = true; };
  }, [acomodacaoSelecionada?.id, acomodacaoSelecionada?.precoDiaria, form.data_checkin, form.data_checkout, form.hospedes]);

  const noites = calcularNoites(form.data_checkin, form.data_checkout);
  const valorDiaria = calcularDiariaPorHospedes(form.hospedes, acomodacaoSelecionada?.precoDiaria);
  const valorEstimado = calculo?.valorTotal > 0 ? calculo.valorTotal : valorDiaria * noites;
  const temPacote = Boolean(calculo?.pacotesAplicados);
  const extraHospedes = hospedesExtras(form.hospedes);

  // Feriados/datas comemorativas: do período escolhido, ou os próximos 60 dias se ainda não escolheu.
  const datasEspeciais = useMemo(() => {
    if (form.data_checkin && form.data_checkout > form.data_checkin) {
      return { lista: datasEspeciaisNoPeriodo(form.data_checkin, form.data_checkout), noPeriodo: true };
    }
    const inicio = hoje();
    const [a, m, d] = inicio.split('-').map(Number);
    const fim = new Date(a, m - 1, d + 60);
    const fimIso = `${fim.getFullYear()}-${String(fim.getMonth() + 1).padStart(2, '0')}-${String(fim.getDate()).padStart(2, '0')}`;
    return { lista: datasEspeciaisNoPeriodo(inicio, fimIso).slice(0, 4), noPeriodo: false };
  }, [form.data_checkin, form.data_checkout]);

  const fotosSelecionadas = acomodacaoSelecionada?.fotos || [];
  const indisponivel = acomodacaoSelecionada && acomodacaoSelecionada.status !== 'disponivel';

  const handleSelecionarAcomodacao = (item) => {
    setAcomodacaoSelecionadaId(item.id);
    setFotoAtivaIndex(0);
    setErro('');
    setForm((prev) => ({
      ...prev,
      hospedes: Math.min(Number(prev.hospedes) || 1, item.capacidadePessoas || 1),
    }));
  };

  const handleChange = (campo, valor) => {
    setForm((prev) => {
      const next = { ...prev, [campo]: valor };
      if (campo === 'data_checkin' && prev.data_checkout && prev.data_checkout <= valor) next.data_checkout = '';
      return next;
    });
    setErro('');
  };

  const handlePerfilChange = (campo, valor) => {
    let v = valor;
    if (campo === 'telefone') v = mascaraTelefone(valor);
    if (campo === 'documento') v = mascaraCPF(valor);
    if (campo === 'cep') v = mascaraCEP(valor);
    if (campo === 'nome') v = apenasLetras(valor);
    if (campo === 'estado') v = valor.toUpperCase().slice(0, 2);
    if (campo === 'cidade') v = apenasLetras(valor);
    if (campo === 'bairro') v = apenasLetrasNumeros(valor);
    if (campo === 'rua') v = apenasLetrasNumeros(valor);
    setPerfilForm((prev) => ({ ...prev, [campo]: v }));
    setErro('');
  };

  const trocarFoto = (direcao) => {
    if (fotosSelecionadas.length <= 1) return;
    setFotoAtivaIndex((i) => (i + direcao + fotosSelecionadas.length) % fotosSelecionadas.length);
  };

  const handleSubmit = async (evento) => {
    evento.preventDefault();
    setErro('');

    const { valido, erros } = validarReservaHome({ acomodacaoSelecionada, session, perfilForm, form });
    if (!valido) {
      setErro(Object.values(erros)[0]);
      return;
    }

    setSalvando(true);
    try {
      // Salva os dados do hóspede primeiro: ficam guardados mesmo que a reserva seja barrada depois
      await perfilService.salvarPerfilCliente(session.user.id, perfilForm);

      const pacotesEmConflito = await pacotePromoService.listarPorAcomodacaoEIntervalo(
        acomodacaoSelecionada.id,
        form.data_checkin,
        form.data_checkout,
      );

      const pacotesComSobreposicaoParcial = pacotesEmConflito.filter((pacote) => {
        const dataInicialPacote = String(pacote.data_inicial).split('T')[0];
        const dataFinalPacote = String(pacote.data_final).split('T')[0];
        return !(form.data_checkin <= dataInicialPacote && form.data_checkout >= dataFinalPacote);
      });

      if (pacotesComSobreposicaoParcial.length > 0) {
        const datasConflito = pacotesComSobreposicaoParcial
          .map((p) => `${formatarData(p.data_inicial)} a ${formatarData(p.data_final)}`)
          .join(', ');
        setErro(`As datas precisam incluir o pacote promocional completo (${datasConflito}).`);
        return;
      }

      const novaReserva = await reservaService.criarNovaReserva({
        id_usuario: session.user.id,
        id_acomodacao: acomodacaoSelecionada.id,
        data_checkin: form.data_checkin,
        data_checkout: form.data_checkout,
        valor_total: valorEstimado,
        hospedes: Number(form.hospedes) || 1,
        status_reserva: 'pendente',
      });

      const urlPagamento = await reservaService.iniciarPagamento(novaReserva.id);
      window.location.href = urlPagamento;
    } catch (error) {
      const msg = error.message || '';
      if (msg.includes('impedir_conflito_reserva') || msg.includes('já está reservado')) {
        setErro('Você já tem uma reserva ativa para estas datas. Acesse "Minhas reservas" para concluir o pagamento ou cancelar.');
      } else {
        setErro(msg || 'Não foi possível finalizar a reserva agora.');
      }
    } finally {
      setSalvando(false);
    }
  };

  /* ───────────── Estados de entrada ───────────── */
  if (loadingAuth || (session?.user?.id && loadingAcomodacoes)) {
    return (
      <section className="reserva-page">
        <div className="loading-block"><FaSpinner className="spin" /> Carregando acomodações…</div>
      </section>
    );
  }

  if (!session?.user?.id) {
    return (
      <section className="reserva-page">
        <div className="card reserva-gate">
          <EmptyState
            icon={FaLock}
            title="Entre para reservar"
            description="Faça login ou crie sua conta gratuitamente para escolher as datas e concluir a reserva."
            action={<a href="/login" className="btn btn-primary">Entrar ou criar conta</a>}
          />
        </div>
      </section>
    );
  }

  if (!acomodacoes.length) {
    return (
      <section className="reserva-page">
        <div className="card">
          <EmptyState icon={FaBed} title="Nenhuma acomodação disponível" description="Volte em breve ou fale com a pousada pelo WhatsApp." />
        </div>
        {erro && <Alert tone="danger">{erro}</Alert>}
      </section>
    );
  }

  const textoBotao = salvando
    ? <><FaSpinner className="spin" /> Processando…</>
    : indisponivel
      ? 'Acomodação indisponível'
      : camposFaltando.length > 0
        ? 'Complete seus dados'
        : noites <= 0
          ? 'Escolha as datas'
          : <>Reservar e pagar <FaArrowRight /></>;

  return (
    <section className="reserva-page">
      <div className="page-header">
        <div className="page-header-text">
          <h2>Fazer reserva</h2>
          <p>Escolha a acomodação, as datas e confirme seus dados. O pagamento é feito com segurança pelo Mercado Pago.</p>
        </div>
      </div>

      <form className="reserva-layout" onSubmit={handleSubmit} noValidate>
        <div className="reserva-main">
          {/* ── 1. Acomodação ── */}
          <section className="card reserva-step">
            <header className="reserva-step-header">
              <span className="reserva-step-num">1</span>
              <div>
                <h3>Escolha a acomodação</h3>
                <p>{pluralizar(acomodacoes.length, 'opção', 'opções')} na pousada</p>
              </div>
            </header>

            <div className="reserva-opcoes" role="radiogroup" aria-label="Acomodações">
              {pagination.pageItems.map((a) => {
                const ativa = String(a.id) === String(acomodacaoSelecionadaId);
                const capa = a.fotos[0];
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={ativa}
                    className={`reserva-opcao${ativa ? ' is-active' : ''}${a.status !== 'disponivel' ? ' is-unavailable' : ''}`}
                    onClick={() => handleSelecionarAcomodacao(a)}
                  >
                    <span className="reserva-opcao-img">
                      {capa ? <img src={capa} alt="" loading="lazy" /> : <FaImage aria-hidden="true" />}
                      {ativa && <FaCheckCircle className="reserva-opcao-check" aria-hidden="true" />}
                    </span>
                    <span className="reserva-opcao-info">
                      <strong>{a.nome}</strong>
                      <span>{formatarMoeda(a.precoDiaria)} <small>/ noite</small></span>
                      <span className="reserva-opcao-meta">
                        <FaUserFriends aria-hidden="true" /> até {a.capacidadePessoas}
                        {a.status !== 'disponivel' && <StatusBadge status={a.status} kind="acomodacao" />}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <Pagination pagination={pagination} label="acomodações" />

            {acomodacaoSelecionada && (
              <div className="reserva-detalhe">
                <div className="reserva-galeria">
                  <div className="reserva-foto-principal">
                    {fotosSelecionadas.length > 0 ? (
                      <button
                        type="button"
                        className="reserva-foto-ampliar"
                        onClick={() => setFotoAmpliada(true)}
                        aria-label="Ampliar foto"
                        title="Clique para ampliar"
                      >
                        <img
                          src={fotosSelecionadas[fotoAtivaIndex]}
                          alt={`${acomodacaoSelecionada.nome} — foto ${fotoAtivaIndex + 1} de ${fotosSelecionadas.length}`}
                        />
                        <span className="reserva-foto-expand" aria-hidden="true"><FaExpand /></span>
                      </button>
                    ) : (
                      <div className="reserva-sem-foto"><FaImage /> Sem fotos cadastradas</div>
                    )}
                    {fotosSelecionadas.length > 1 && (
                      <>
                        <button type="button" className="reserva-nav-foto prev" onClick={() => trocarFoto(-1)} aria-label="Foto anterior"><FaChevronLeft /></button>
                        <button type="button" className="reserva-nav-foto next" onClick={() => trocarFoto(1)} aria-label="Próxima foto"><FaChevronRight /></button>
                        <span className="reserva-foto-contador">{fotoAtivaIndex + 1} / {fotosSelecionadas.length}</span>
                      </>
                    )}
                  </div>
                  {fotosSelecionadas.length > 1 && (
                    <div className="reserva-thumbs">
                      {fotosSelecionadas.map((foto, index) => (
                        <button
                          type="button"
                          key={`${foto}-${index}`}
                          className={`reserva-thumb${index === fotoAtivaIndex ? ' is-active' : ''}`}
                          onClick={() => setFotoAtivaIndex(index)}
                          aria-label={`Ver foto ${index + 1}`}
                        >
                          <img src={foto} alt="" loading="lazy" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="reserva-descricao">
                  <h4>{acomodacaoSelecionada.nome}</h4>
                  <p>{acomodacaoSelecionada.descricao}</p>
                  <ComodidadesLista ids={acomodacaoSelecionada.comodidades} />
                  <ul className="reserva-chips">
                    <li><FaUserFriends aria-hidden="true" /> Até {pluralizar(acomodacaoSelecionada.capacidadePessoas, 'hóspede', 'hóspedes')}</li>
                    <li><FaTag aria-hidden="true" /> {formatarMoeda(acomodacaoSelecionada.precoDiaria)} por noite</li>
                  </ul>
                  {indisponivel && (
                    <Alert tone="warning">Esta acomodação está temporariamente indisponível para novas reservas.</Alert>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* ── 2. Datas ── */}
          <section className="card reserva-step">
            <header className="reserva-step-header">
              <span className="reserva-step-num">2</span>
              <div>
                <h3>Datas e hóspedes</h3>
                <p>Check-in a partir das 14h · check-out até as 12h</p>
              </div>
            </header>
            <div className="form-grid form-grid-3 reserva-step-body">
              <FormField label="Check-in" icon={FaCalendarAlt} htmlFor="rv-checkin" required>
                <input id="rv-checkin" className="input has-icon" type="date" min={hoje()} max={dataMaximaReserva()} value={form.data_checkin}
                  onChange={(e) => handleChange('data_checkin', e.target.value)} />
              </FormField>
              <FormField label="Check-out" icon={FaCalendarAlt} htmlFor="rv-checkout" required>
                <input id="rv-checkout" className="input has-icon" type="date" min={form.data_checkin || hoje()} max={dataMaximaReserva()} value={form.data_checkout}
                  onChange={(e) => handleChange('data_checkout', e.target.value)} />
              </FormField>
              <FormField
                label="Hóspedes" icon={FaUserFriends} htmlFor="rv-hospedes"
                hint={`Acima de ${HOSPEDES_INCLUSOS}: + ${formatarMoeda(ACRESCIMO_POR_HOSPEDE)}/noite por pessoa`}
              >
                <select id="rv-hospedes" className="select has-icon" value={form.hospedes}
                  onChange={(e) => handleChange('hospedes', e.target.value)}>
                  {Array.from({ length: acomodacaoSelecionada?.capacidadePessoas || 1 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{pluralizar(n, 'hóspede', 'hóspedes')}</option>
                  ))}
                </select>
              </FormField>
            </div>
            <p className="reserva-limite">Reservas abertas até {formatarData(dataMaximaReserva())}.</p>
            {datasEspeciais.lista.length > 0 && (
              <div className="reserva-especiais">
                <p>{datasEspeciais.noPeriodo ? 'Datas especiais na sua estadia' : 'Próximos feriados e datas especiais'}</p>
                <ul>
                  {datasEspeciais.lista.map((d) => (
                    <li key={`${d.data}-${d.nome}`} className={`is-${d.tipo}`}>
                      <strong>{formatarData(d.data).slice(0, 5)}</strong> {d.nome}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* ── 3. Dados ── */}
          <section className="card reserva-step">
            <header className="reserva-step-header">
              <span className={`reserva-step-num${camposFaltando.length === 0 ? ' is-done' : ''}`}>
                {camposFaltando.length === 0 ? <FaCheckCircle aria-hidden="true" /> : '3'}
              </span>
              <div>
                <h3>Seus dados</h3>
                <p>Reserva vinculada a {session.user.email}. Os dados ficam salvos para as próximas reservas.</p>
              </div>
            </header>

            <div className="reserva-step-body form-stack">
              {camposFaltando.length > 0 && (
                <Alert tone="warning" title="Complete seus dados para reservar">
                  Falta preencher: {camposFaltando.map(({ label }) => label).join(', ')}.
                </Alert>
              )}
              <div className="form-grid">
                {CAMPOS_PERFIL.map(({ campo, label, type, placeholder, obrigatorio, inputMode, maxLength, span, autoComplete }) => {
                  const faltando = obrigatorio && !perfilForm[campo]?.trim();
                  return (
                    <FormField
                      key={campo}
                      label={label}
                      required={obrigatorio}
                      htmlFor={`rv-${campo}`}
                      className={`${span ? 'form-span-all' : ''}${faltando ? ' is-invalid' : ''}`}
                    >
                      <input
                        id={`rv-${campo}`}
                        className="input"
                        type={type || 'text'}
                        value={perfilForm[campo]}
                        onChange={(e) => handlePerfilChange(campo, e.target.value)}
                        placeholder={placeholder}
                        inputMode={inputMode}
                        maxLength={maxLength}
                        autoComplete={autoComplete}
                        aria-required={obrigatorio || undefined}
                      />
                    </FormField>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* ── Resumo ── */}
        <aside className="card reserva-resumo" aria-label="Resumo da reserva">
          <div className="reserva-resumo-head">
            {fotosSelecionadas[0]
              ? <img src={fotosSelecionadas[0]} alt="" />
              : <span className="reserva-resumo-placeholder"><FaBed /></span>}
            <div>
              <p className="reserva-resumo-label">Sua reserva</p>
              <strong>{acomodacaoSelecionada?.nome || 'Selecione uma acomodação'}</strong>
            </div>
          </div>

          <dl className="reserva-resumo-datas">
            <div><dt>Check-in</dt><dd>{form.data_checkin ? formatarData(form.data_checkin) : '—'}</dd></div>
            <div><dt>Check-out</dt><dd>{form.data_checkout ? formatarData(form.data_checkout) : '—'}</dd></div>
            <div><dt>Hóspedes</dt><dd>{form.hospedes}</dd></div>
          </dl>

          {noites > 0 ? (
            <div className="reserva-resumo-valores">
              {temPacote ? (
                <div className="reserva-resumo-linha">
                  <span><FaTag aria-hidden="true" /> Inclui pacote promocional</span>
                </div>
              ) : (
                <div className="reserva-resumo-linha">
                  <span>{formatarMoeda(valorDiaria)} × {pluralizar(noites, 'noite', 'noites')}</span>
                  <span>{formatarMoeda(valorDiaria * noites)}</span>
                </div>
              )}
              {!temPacote && extraHospedes > 0 && (
                <p className="reserva-resumo-nota">
                  Inclui {formatarMoeda(ACRESCIMO_POR_HOSPEDE * extraHospedes)}/noite por {pluralizar(extraHospedes, 'hóspede extra', 'hóspedes extras')}.
                </p>
              )}
              <div className="reserva-resumo-total">
                <span>Total</span>
                <strong>{formatarMoeda(valorEstimado)}</strong>
              </div>
            </div>
          ) : (
            <p className="reserva-resumo-vazio">Escolha as datas para ver o valor total.</p>
          )}

          {erro && <Alert tone="danger">{erro}</Alert>}

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            disabled={salvando || indisponivel || camposFaltando.length > 0 || noites <= 0}
          >
            {textoBotao}
          </button>
          <p className="reserva-resumo-seguro"><FaLock aria-hidden="true" /> Pagamento seguro via Mercado Pago. A reserva fica pendente até a confirmação.</p>
        </aside>
      </form>

      {fotoAmpliada && fotosSelecionadas.length > 0 && (
        <PhotoModal
          fotos={fotosSelecionadas}
          nome={acomodacaoSelecionada?.nome || 'Acomodação'}
          initialIndex={fotoAtivaIndex}
          onIndexChange={setFotoAtivaIndex}
          onClose={() => setFotoAmpliada(false)}
        />
      )}
    </section>
  );
};

export default Reserva;

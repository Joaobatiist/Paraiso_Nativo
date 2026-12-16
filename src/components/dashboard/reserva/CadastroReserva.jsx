import { useEffect, useState } from 'react';
import {
  FaCalendarAlt, FaSpinner, FaUser, FaEnvelope, FaIdCard,
  FaBed, FaPhone, FaUsers, FaConciergeBell, FaUndo, FaTag,
} from 'react-icons/fa';
import { acomodacaoService } from '@services/acomodacaoService';
import { reservaService } from '@services/reservaService';
import { perfilService } from '@services/perfilService';
import { calcularReservaService } from '@services/calcularReservaService';
import { mascaraCPF, mascaraTelefone, apenasLetras } from '@utils/masks';
import { validate } from '@utils/validators';
import { hoje, formatarMoeda, contarNoites, pluralizar, dataMaximaReserva } from '@utils/formatters';
import { Modal, FormField, Alert } from '@components/ui';
import {
  calcularDiariaPorHospedes, hospedesExtras, ACRESCIMO_POR_HOSPEDE, HOSPEDES_INCLUSOS,
} from '@utils/calculadores';

const FORM_ID = 'form-nova-reserva';

/* "Ícone" do campo de valor: o símbolo da moeda */
const IconeReal = ({ className }) => <span className={`${className} input-icon-text`}>R$</span>;

const estadoInicial = {
  nome: '', cpf: '', email: '', telefone: '',
  id_acomodacao: '', data_checkin: '', data_checkout: '',
  hospedes: '1',
};

const CadastroReserva = ({ onClose, onSuccess }) => {
  const [form, setForm] = useState(estadoInicial);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [acomodacoes, setAcomodacoes] = useState([]);
  // Resultado do cálculo, guardado com a "chave" dos dados que o geraram
  const [calculo, setCalculo] = useState({ chave: '', resultado: null });
  // Valor digitado pelo admin (null = usar o valor calculado)
  const [valorManual, setValorManual] = useState(null);

  useEffect(() => {
    acomodacaoService.listarTodasComFotos()
      .then((data) => setAcomodacoes(data || []))
      .catch(() => {});
  }, []);

  const handleChange = (campo, valor) => {
    let v = valor;
    if (campo === 'cpf')      v = mascaraCPF(valor);
    if (campo === 'telefone') v = mascaraTelefone(valor);
    if (campo === 'nome')     v = apenasLetras(valor);
    setForm((prev) => {
      const next = { ...prev, [campo]: v };
      if (campo === 'id_acomodacao') {
        const cap = Number(acomodacoes.find((a) => a.id === v)?.capacidade_pessoas) || 10;
        if (Number(next.hospedes) > cap) next.hospedes = String(cap);
      }
      return next;
    });
    if (errors[campo] || errors.submit) setErrors((prev) => ({ ...prev, [campo]: '', submit: '' }));
  };

  const acomodacao = acomodacoes.find((a) => a.id === form.id_acomodacao);
  const capacidade = Number(acomodacao?.capacidade_pessoas) || 10;
  const noites = contarNoites(form.data_checkin, form.data_checkout);
  const diaria = Number(acomodacao?.preco_diaria ?? acomodacao?.valor_diaria ?? 0);
  const extras = hospedesExtras(form.hospedes);

  // Recalcula (inclui pacotes promocionais) sempre que acomodação, datas ou hóspedes mudam
  const chaveCalculo = acomodacao && noites > 0
    ? `${form.id_acomodacao}|${form.data_checkin}|${form.data_checkout}|${form.hospedes}`
    : '';

  useEffect(() => {
    if (!chaveCalculo) return undefined;
    let cancelado = false;
    const [idAcom, checkin, checkout, hosp] = chaveCalculo.split('|');
    calcularReservaService.calcularValorTotal(idAcom, checkin, checkout, diaria, hosp)
      .then((resultado) => { if (!cancelado) setCalculo({ chave: chaveCalculo, resultado }); })
      .catch(() => {
        if (cancelado) return;
        const diariaHosp = calcularDiariaPorHospedes(hosp, diaria);
        setCalculo({
          chave: chaveCalculo,
          resultado: { dias: noites, pacotesAplicados: false, detalhes: [], valorTotal: noites * diariaHosp },
        });
      });
    return () => { cancelado = true; };
  }, [chaveCalculo, diaria, noites]);

  const resultado = calculo.chave === chaveCalculo ? calculo.resultado : null;
  const calculando = Boolean(chaveCalculo) && !resultado;

  // Detalhamento: noites normais × diária, acréscimo por pessoa extra, pacotes
  const detalhes = resultado?.detalhes || [];
  const noitesNormais = detalhes.length ? detalhes.filter((d) => !d.eh_pacote).length : noites;
  const totalPacotes = detalhes.filter((d) => d.eh_pacote).reduce((soma, d) => soma + (Number(d.valor) || 0), 0);
  const subtotalDiarias = noitesNormais * diaria;
  const subtotalExtras = noitesNormais * extras * ACRESCIMO_POR_HOSPEDE;
  const valorCalculado = resultado?.valorTotal ?? 0;

  const valorEditado = valorManual !== null;
  const valorFinal = valorEditado ? Number(String(valorManual).replace(',', '.')) : valorCalculado;
  const diferenca = valorEditado ? valorFinal - valorCalculado : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { valido, erros } = validate(form);
    if (!valido) {
      setErrors(erros);
      return;
    }
    setIsLoading(true);
    setErrors({});
    try {
      // Vincula a um perfil existente pelo CPF (sem criar novo — evita violação de RLS)
      // Sem conta, a reserva fica com id_usuario nulo e os dados do hóspede vão nas colunas hospede_*
      let idUsuario = null;
      const perfisEncontrados = await perfilService.buscarPorDocumento(form.cpf.trim());
      if (perfisEncontrados?.length > 0) idUsuario = perfisEncontrados[0].id;

      if (!acomodacao) throw new Error('Acomodação não encontrada.');

      if (calculando) throw new Error('Aguarde o cálculo do valor terminar.');
      if (!Number.isFinite(valorFinal) || valorFinal <= 0) {
        setErrors({ valor: 'Informe um valor maior que zero.' });
        return;
      }
      const valorTotal = Math.round(valorFinal * 100) / 100;

      // Reserva criada pelo admin já entra confirmada (sem pagamento online)
      await reservaService.criarNovaReserva({
        id_usuario: idUsuario,
        hospede_nome: form.nome.trim(),
        hospede_documento: form.cpf.trim(),
        hospede_email: form.email.trim(),
        hospede_telefone: form.telefone.trim(),
        id_acomodacao: form.id_acomodacao,
        data_checkin: form.data_checkin,
        data_checkout: form.data_checkout,
        valor_total: valorTotal,
        hospedes: form.hospedes,
        status_reserva: 'confirmada',
      });

      onSuccess?.();
    } catch (err) {
      setErrors({ submit: err.message || 'Erro ao criar reserva.' });
    } finally {
      setIsLoading(false);
    }
  };

  const bind = (campo) => ({
    id: `nr-${campo}`,
    value: form[campo],
    onChange: (e) => handleChange(campo, e.target.value),
  });

  return (
    <Modal
      size="lg"
      title="Nova reserva"
      subtitle="Cadastro manual — a reserva já entra como confirmada."
      icon={FaConciergeBell}
      onClose={onClose}
      busy={isLoading}
      closeOnBackdrop={false}
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isLoading}>Cancelar</button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={isLoading}>
            {isLoading ? <><FaSpinner className="spin" /> Salvando…</> : 'Criar reserva'}
          </button>
        </>
      )}
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="form-stack">
        {errors.submit && <Alert tone="danger">{errors.submit}</Alert>}

        <div className="form-section">
          <p className="form-section-title">Hóspede</p>
          <div className="form-grid">
            <FormField label="Nome completo" required icon={FaUser} error={errors.nome} htmlFor="nr-nome" className="form-span-all">
              <input className="input has-icon" placeholder="Nome do hóspede" {...bind('nome')} />
            </FormField>
            <FormField
              label="CPF" required icon={FaIdCard} error={errors.cpf} htmlFor="nr-cpf"
              hint="Se o CPF já tiver cadastro, a reserva é vinculada ao hóspede."
            >
              <input className="input has-icon" placeholder="000.000.000-00" inputMode="numeric" {...bind('cpf')} />
            </FormField>
            <FormField label="Telefone" required icon={FaPhone} error={errors.telefone} htmlFor="nr-telefone">
              <input className="input has-icon" placeholder="(00) 00000-0000" inputMode="tel" {...bind('telefone')} />
            </FormField>
            <FormField label="E-mail" required icon={FaEnvelope} error={errors.email} htmlFor="nr-email" className="form-span-all">
              <input className="input has-icon" type="email" placeholder="hospede@email.com" autoComplete="off" {...bind('email')} />
            </FormField>
          </div>
        </div>

        <div className="form-section">
          <p className="form-section-title">Estadia</p>
          <div className="form-grid">
            <FormField label="Acomodação" required icon={FaBed} error={errors.id_acomodacao} htmlFor="nr-id_acomodacao" className="form-span-all">
              <select className="select has-icon" {...bind('id_acomodacao')}>
                <option value="">Selecione uma acomodação</option>
                {acomodacoes.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome} — {formatarMoeda(a.preco_diaria)}/noite
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Check-in" required icon={FaCalendarAlt} error={errors.data_checkin} htmlFor="nr-data_checkin">
              <input className="input has-icon" type="date" min={hoje()} max={dataMaximaReserva()} {...bind('data_checkin')} />
            </FormField>
            <FormField label="Check-out" required icon={FaCalendarAlt} error={errors.data_checkout} htmlFor="nr-data_checkout">
              <input className="input has-icon" type="date" min={form.data_checkin || hoje()} max={dataMaximaReserva()} {...bind('data_checkout')} />
            </FormField>
            <FormField label="Hóspedes" icon={FaUsers} htmlFor="nr-hospedes" hint={acomodacao ? `Capacidade: até ${capacidade}` : undefined}>
              <select className="select has-icon" {...bind('hospedes')}>
                {Array.from({ length: capacidade }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={String(n)}>{pluralizar(n, 'hóspede', 'hóspedes')}</option>
                ))}
              </select>
            </FormField>
          </div>

          {acomodacao && noites > 0 && (
            <div className="valor-box" aria-live="polite">
              <ul className="valor-linhas">
                {noitesNormais > 0 && (
                  <li>
                    <span>{pluralizar(noitesNormais, 'diária', 'diárias')} × {formatarMoeda(diaria)}</span>
                    <span>{formatarMoeda(subtotalDiarias)}</span>
                  </li>
                )}
                {noitesNormais > 0 && extras > 0 && (
                  <li>
                    <span>
                      {pluralizar(extras, 'pessoa extra', 'pessoas extras')} × {formatarMoeda(ACRESCIMO_POR_HOSPEDE)} × {pluralizar(noitesNormais, 'noite', 'noites')}
                    </span>
                    <span>+ {formatarMoeda(subtotalExtras)}</span>
                  </li>
                )}
                {totalPacotes > 0 && (
                  <li className="valor-pacote">
                    <span><FaTag aria-hidden="true" /> Pacote promocional</span>
                    <span>{formatarMoeda(totalPacotes)}</span>
                  </li>
                )}
                <li className="valor-calculado">
                  <span>Valor calculado</span>
                  <strong>{calculando ? <FaSpinner className="spin" /> : formatarMoeda(valorCalculado)}</strong>
                </li>
              </ul>
              {extras === 0 && (
                <p className="valor-nota">
                  A diária inclui até {HOSPEDES_INCLUSOS} pessoas; cada pessoa a mais soma {formatarMoeda(ACRESCIMO_POR_HOSPEDE)} por noite.
                </p>
              )}

              <FormField
                label="Valor da reserva"
                icon={IconeReal}
                htmlFor="nr-valor"
                error={errors.valor}
                hint={valorEditado
                  ? `${diferenca < 0 ? 'Desconto' : 'Acréscimo'} de ${formatarMoeda(Math.abs(diferenca))} sobre o valor calculado.`
                  : 'Pode ser alterado (desconto, negociação etc.).'}
                end={valorEditado ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => { setValorManual(null); setErrors((prev) => ({ ...prev, valor: '' })); }}
                    title="Voltar ao valor calculado"
                  >
                    <FaUndo aria-hidden="true" /> Usar calculado
                  </button>
                ) : undefined}
              >
                <input
                    id="nr-valor"
                    className={`input has-icon valor-input${valorEditado ? ' is-edited' : ''}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    disabled={calculando}
                    value={valorEditado ? valorManual : (calculando ? '' : valorCalculado.toFixed(2))}
                    onChange={(e) => {
                      setValorManual(e.target.value);
                      if (errors.valor) setErrors((prev) => ({ ...prev, valor: '' }));
                    }}
                  />
              </FormField>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default CadastroReserva;

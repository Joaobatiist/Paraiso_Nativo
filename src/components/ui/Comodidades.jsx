import { COMODIDADES, resolverComodidades } from '@utils/comodidades';
import './comodidades.css';

/**
 * Exibe as comodidades como ícones.
 * - variant="chips"   → ícone + nome (página de reserva)
 * - variant="icones"  → só ícones com tooltip, compacto (cards da home); `max` limita e mostra "+N"
 */
export const ComodidadesLista = ({ ids, variant = 'chips', max }) => {
  const itens = resolverComodidades(ids);
  if (itens.length === 0) return null;
  const visiveis = max ? itens.slice(0, max) : itens;
  const restantes = itens.length - visiveis.length;

  return (
    <ul className={`comod-lista comod-${variant}`} aria-label="Comodidades">
      {visiveis.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.id} title={item.label}>
            <Icon aria-hidden="true" />
            <span className={variant === 'icones' ? 'sr-only' : undefined}>{item.label}</span>
          </li>
        );
      })}
      {restantes > 0 && (
        <li className="comod-mais" title={itens.slice(visiveis.length).map((c) => c.label).join(', ')}>
          +{restantes}
        </li>
      )}
    </ul>
  );
};

/** Seletor de comodidades para o formulário da acomodação. */
export const ComodidadesSeletor = ({ value = [], onChange, idPrefix = 'comod' }) => {
  const selecionadas = new Set(value);
  const alternar = (id) => {
    const proximo = new Set(selecionadas);
    if (proximo.has(id)) proximo.delete(id); else proximo.add(id);
    // Mantém a ordem do catálogo
    onChange(COMODIDADES.filter((c) => proximo.has(c.id)).map((c) => c.id));
  };

  return (
    <div className="comod-seletor" role="group" aria-label="Comodidades">
      {COMODIDADES.map(({ id, label, icon }) => {
        const Icon = icon;
        const ativo = selecionadas.has(id);
        return (
          <label key={id} htmlFor={`${idPrefix}-${id}`} className={`comod-opcao${ativo ? ' is-active' : ''}`}>
            <input id={`${idPrefix}-${id}`} type="checkbox" checked={ativo} onChange={() => alternar(id)} />
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </label>
        );
      })}
    </div>
  );
};

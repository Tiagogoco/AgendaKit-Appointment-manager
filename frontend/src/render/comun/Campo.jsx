import { useInteraccion } from '../interaccion.js';

const TIPOS_INPUT = { texto: 'text', telefono: 'tel', email: 'email' };
const AUTOCOMPLETAR = {
  'cliente.nombre': 'name',
  'cliente.telefono': 'tel',
  'cliente.email': 'email',
};

// R6: <label> + <input>, igual en Web y en Móvil. El tipo de input da el teclado correcto (R5 móvil).
export function Campo({ nodo, props }) {
  const { valores, cambiar, errores = {} } = useInteraccion();
  const idInput = `${nodo.id}-input`;
  const idError = `${nodo.id}-error`;
  const error = errores[props.campo];
  return (
    <div className="campo">
      <label htmlFor={idInput}>
        {props.etiqueta}
        {props.obligatorio ? null : <span className="campo-opcional"> (opcional)</span>}
      </label>
      <input
        id={idInput}
        name={props.campo}
        type={TIPOS_INPUT[props.tipoDato] ?? 'text'}
        inputMode={props.tipoDato === 'telefono' ? 'numeric' : undefined}
        autoComplete={AUTOCOMPLETAR[props.campo]}
        required={props.obligatorio}
        maxLength={props.max}
        value={valores[props.campo] ?? ''}
        onChange={(evento) => cambiar(props.campo, evento.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? idError : undefined}
      />
      {error ? (
        <p id={idError} className="campo-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

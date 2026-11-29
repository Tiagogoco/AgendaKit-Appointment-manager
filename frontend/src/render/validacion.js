// Validación de los Campo del PIM en el navegador. Las reglas son las mismas que pide A-08 al
// backend: nombre de 1 a 100 caracteres, teléfono de 10 dígitos y correo válido u omitido.

import { recorrer } from './flujo.js';

const TELEFONO = /^\d{10}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mensaje de error para un Campo (props del nodo PSM) o null si el valor es válido. */
export function validarCampo(props, valor) {
  const texto = typeof valor === 'string' ? valor.trim() : '';
  const etiqueta = props.etiqueta.toLowerCase();
  if (!texto) return props.obligatorio ? `Escribe tu ${etiqueta}.` : null;
  if (props.tipoDato === 'telefono' && !TELEFONO.test(texto)) {
    return 'El teléfono debe tener 10 dígitos.';
  }
  if (props.tipoDato === 'email' && !EMAIL.test(texto)) {
    return 'Revisa el correo: debe tener la forma nombre@dominio.com.';
  }
  if (props.max && texto.length > props.max) {
    return `Tu ${etiqueta} puede tener como máximo ${props.max} caracteres.`;
  }
  return null;
}

/** Valida todos los nodo Campo dentro de `nodo`. Devuelve { campo: mensaje } solo con los errores. */
export function validarCampos(nodo, valores) {
  const errores = {};
  recorrer(nodo, (n) => {
    if (n.componente !== 'Campo') return;
    const error = validarCampo(n.props, valores[n.props.campo]);
    if (error) errores[n.props.campo] = error;
  });
  return errores;
}

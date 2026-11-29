const ICONOS = { exito: '✓', error: '!', aviso: 'i' };

// Aviso que pone la página (no viene del PIM): horario ocupado, error de red, etc.
export function AvisoGeneral({ aviso }) {
  if (!aviso) return null;
  return (
    <div className={`aviso aviso-${aviso.nivel} aviso-general`} role="alert">
      <span className="aviso-icono" aria-hidden="true">
        {ICONOS[aviso.nivel]}
      </span>
      <p className="aviso-texto">{aviso.texto}</p>
    </div>
  );
}

import { useEffect, useState } from 'react';

const FRASES = [
  'Tu agenda, generada desde un modelo.',
  'Cambia el modelo, cambia tu página.',
  'Una misma app para cada negocio.',
];

// Panel decorativo del login: dunas abstractas en grises, la marca y frases que rotan.
export function ArteLogin() {
  const [frase, setFrase] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const intervalo = setInterval(() => setFrase((f) => (f + 1) % FRASES.length), 6000);
    return () => clearInterval(intervalo);
  }, []);

  return (
    <div className="login-arte">
      <svg
        className="login-arte-fondo"
        viewBox="0 0 400 600"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5b5b63" />
            <stop offset="0.55" stopColor="#3a3a40" />
            <stop offset="1" stopColor="#26262a" />
          </linearGradient>
          <linearGradient id="duna-clara" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8a8a92" />
            <stop offset="1" stopColor="#4a4a51" />
          </linearGradient>
          <linearGradient id="duna-oscura" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3f3f46" />
            <stop offset="1" stopColor="#1f1f23" />
          </linearGradient>
        </defs>
        <rect width="400" height="600" fill="url(#cielo)" />
        <path
          d="M0 330 C 90 300, 160 250, 250 215 C 300 196, 350 200, 400 225 L400 600 L0 600 Z"
          fill="url(#duna-clara)"
          opacity="0.85"
        />
        <path
          d="M0 420 C 70 380, 130 300, 210 270 C 260 250, 330 290, 400 330 L400 600 L0 600 Z"
          fill="url(#duna-oscura)"
        />
        <path
          d="M0 520 C 120 470, 260 450, 400 470 L400 600 L0 600 Z"
          fill="#1c1c1f"
          opacity="0.9"
        />
      </svg>

      <p className="login-marca">AgendaKit</p>

      <div className="login-frase">
        <p aria-live="polite">{FRASES[frase]}</p>
        <div className="login-puntos" role="group" aria-label="Frases">
          {FRASES.map((texto, i) => (
            <button
              key={texto}
              type="button"
              className="login-punto"
              aria-label={`Frase ${i + 1} de ${FRASES.length}`}
              aria-pressed={i === frase}
              onClick={() => setFrase(i)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

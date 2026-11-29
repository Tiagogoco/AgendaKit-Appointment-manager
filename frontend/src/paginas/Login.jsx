import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { iniciarSesion, leerToken } from '../api/cliente.js';
import { ArteLogin } from '../panel/ArteLogin.jsx';
import '../panel/panel.css';

// B-08: login del dueño (C5 POST /api/auth/login). Guarda el token y redirige al panel.
export function Login() {
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const avisoSesion = ubicacion.state?.motivo === 'sesion-cerrada';

  if (leerToken()) return <Navigate to="/panel" replace />;

  async function entrar(evento) {
    evento.preventDefault();
    if (!email.trim() || !password) {
      setError('Escribe tu correo y tu contraseña.');
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await iniciarSesion({ email: email.trim(), password });
      navegar(ubicacion.state?.desde ?? '/panel', { replace: true });
    } catch (fallo) {
      setError(fallo.mensaje);
      setEnviando(false);
    }
  }

  return (
    <main className="login">
      <div className="login-tarjeta">
        <ArteLogin />

        <section className="login-formulario" aria-labelledby="login-titulo">
          <h1 id="login-titulo">Entra a tu panel</h1>
          <p className="login-subtitulo">Administra las citas y el modelo de tu negocio.</p>

          {avisoSesion && !error ? (
            <p className="login-aviso" role="status">
              Tu sesión terminó. Vuelve a entrar.
            </p>
          ) : null}

          <form onSubmit={entrar} noValidate>
            <div className="campo">
              <label htmlFor="login-email">Correo</label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                placeholder="tu@correo.mx"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'login-error' : undefined}
                required
              />
            </div>

            <div className="campo">
              <label htmlFor="login-password">Contraseña</label>
              <div className="campo-con-boton">
                <input
                  id="login-password"
                  type={verPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Tu contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'login-error' : undefined}
                  required
                />
                <button
                  type="button"
                  className="boton-icono"
                  aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={verPassword}
                  onClick={() => setVerPassword((v) => !v)}
                >
                  <OjoIcono tachado={verPassword} />
                </button>
              </div>
            </div>

            {error ? (
              <p id="login-error" className="campo-error" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="boton boton-primario boton-ancho" disabled={enviando}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

function OjoIcono({ tachado }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
      {tachado ? <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.6" /> : null}
    </svg>
  );
}

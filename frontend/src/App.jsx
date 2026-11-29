import { Navigate, Route, Routes } from 'react-router-dom';
import { PanelLayout, RutaProtegida } from './panel/PanelLayout.jsx';
import { Editor } from './paginas/Editor.jsx';
import { Login } from './paginas/Login.jsx';
import { Panel } from './paginas/Panel.jsx';
import { Reservar } from './paginas/Reservar.jsx';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/n/barberia-el-filo" replace />} />
      <Route path="/n/:slug" element={<Reservar />} />
      <Route path="/panel/login" element={<Login />} />
      <Route
        path="/panel"
        element={
          <RutaProtegida>
            <PanelLayout />
          </RutaProtegida>
        }
      >
        <Route index element={<Panel />} />
        <Route path="editor" element={<Editor />} />
      </Route>
      <Route path="*" element={<NoEncontrada />} />
    </Routes>
  );
}

function NoEncontrada() {
  return (
    <main className="pagina">
      <h1>Página no encontrada</h1>
      <p>Revisa la dirección.</p>
    </main>
  );
}

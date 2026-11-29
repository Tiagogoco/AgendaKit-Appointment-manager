import { Aviso } from '../comun/Aviso.jsx';
import { Campo } from '../comun/Campo.jsx';
import { PestanasInferiores } from '../comun/Navegacion.jsx';
import { Paso } from '../comun/Paso.jsx';
import { BotonSecundario } from '../web/Botones.jsx';
import { FormularioColumnas } from '../web/FormularioColumnas.jsx';
import { BotonFijoInferior } from './BotonFijoInferior.jsx';
import { ChipsDosColumnas } from './ChipsDosColumnas.jsx';
import { FlujoPorPantallas } from './FlujoPorPantallas.jsx';
import { HojaResumen } from './HojaResumen.jsx';
import { ListaVertical } from './ListaVertical.jsx';
import { TiraDias } from './TiraDias.jsx';
import { AgendaPorDia } from './AgendaPorDia.jsx';
import { HojaPantallaCompleta } from './HojaPantallaCompleta.jsx';
import { TarjetasApiladas } from './TarjetasApiladas.jsx';

// Catálogo Móvil: un componente por cada `componente` que producen las reglas de reglas/movil.js.
export const catalogoMovil = {
  FlujoPorPantallas,
  Paso,
  ListaVertical,
  TiraDias,
  ChipsDosColumnas,
  FormularioColumnas,
  Campo,
  HojaResumen,
  BotonFijoInferior,
  BotonSecundario,
  Aviso,
  PestanasInferiores,
  TarjetasApiladas,
  AgendaPorDia,
  HojaPantallaCompleta,
};

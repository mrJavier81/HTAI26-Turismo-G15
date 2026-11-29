// Las rutas de la web: contrato, §5. Cada pantalla vive en su archivo; una spec
// cambia el suyo y no necesita tocar este.

import { Route, Routes } from "react-router";

import { GuardiaHuesped } from "./comun/GuardiaHuesped";
import { Marco } from "./comun/Marco";
import { NoEncontrada } from "./comun/NoEncontrada";
import { Toque } from "./comun/Toque";
import { BancoCamara } from "./dev/BancoCamara";
import { BancoDetector } from "./dev/BancoDetector";
import { BancoQr } from "./dev/BancoQr";
import { Etiquetas } from "./dev/Etiquetas";
import { PanelRecepcion } from "./gestion/PanelRecepcion";
import { Checkout } from "./huesped/Checkout";
import { InicioHuesped } from "./huesped/InicioHuesped";
import { Objetos } from "./huesped/Objetos";
import { PerfilHuesped } from "./huesped/PerfilHuesped";
import { Privacidad } from "./huesped/Privacidad";
import { Recorrido } from "./huesped/Recorrido";
import { Vincular } from "./huesped/Vincular";
import { SelectorRol } from "./inicio/SelectorRol";
import { AccesoPersonal } from "./personal/AccesoPersonal";
import { CapturaEntrada } from "./personal/CapturaEntrada";
import { CapturaSalida } from "./personal/CapturaSalida";
import { Cierre } from "./personal/Cierre";
import { FichaHabitacion } from "./personal/FichaHabitacion";
import { EntradaQr } from "./qr/EntradaQr";

export function App() {
  return (
    <Routes>
      <Route element={<Marco />}>
        {/* Huésped: botones de 44 px o más. Sin estancia vinculada, a vincular */}
        <Route path="huesped" element={<Toque para="huesped" />}>
          <Route element={<GuardiaHuesped />}>
            <Route index element={<InicioHuesped />} />
            <Route path="vincular" element={<Vincular />} />
            <Route path="privacidad" element={<Privacidad />} />
            <Route path="objetos" element={<Objetos />} />
            <Route path="recorrido" element={<Recorrido />} />
            <Route path="perfil" element={<PerfilHuesped />} />
            <Route path="checkout" element={<Checkout />} />
          </Route>
        </Route>

        {/* Personal, recepción, y la portada y «No encontrada», que usan todos:
            56 px o más */}
        <Route element={<Toque para="personal" />}>
          <Route index element={<SelectorRol />} />
          <Route path="*" element={<NoEncontrada />} />
          <Route path="personal" element={<AccesoPersonal />} />
          <Route
            path="personal/habitacion/:habitacion"
            element={<FichaHabitacion />}
          />
          <Route
            path="personal/intervencion/:id/entrada"
            element={<CapturaEntrada />}
          />
          <Route
            path="personal/intervencion/:id/salida"
            element={<CapturaSalida />}
          />
          <Route path="personal/intervencion/:id/cierre" element={<Cierre />} />
          <Route path="gestion" element={<PanelRecepcion />} />
        </Route>

        {/* Entrada desde un QR leído con la cámara del sistema */}
        <Route
          path="q/:habitacion/puerta"
          element={<EntradaQr tipo="puerta" />}
        />
        <Route
          path="q/:habitacion/zona/:id"
          element={<EntradaQr tipo="zona" />}
        />
        <Route
          path="q/:habitacion/paso/:id"
          element={<EntradaQr tipo="paso" />}
        />

        {/* Bancos de pruebas */}
        <Route path="dev/camara" element={<BancoCamara />} />
        <Route path="dev/qr" element={<BancoQr />} />
        <Route path="dev/etiquetas" element={<Etiquetas />} />
        <Route path="dev/detector" element={<BancoDetector />} />
      </Route>
    </Routes>
  );
}

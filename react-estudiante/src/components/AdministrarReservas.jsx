import { useState } from 'react';
import TablaAdminReservas from './TablaAdminReservas';
import useReservas from '../hooks/useReservas';
import useLaboratorios from '../hooks/useLaboratorios';
import useUsuarios from '../hooks/useUsuarios';

export default function AdministrarReservas() {
  const {
    datos: reservas,
    cargando,
    error: errorReservas,
    cancelar,
    actualizar,
    guardarCambios,
    operando,
  } = useReservas();
  const catalogo = useLaboratorios();
  const usuarios = useUsuarios();
  const [mensaje, setMensaje] = useState('');
  const [errorOperacion, setErrorOperacion] = useState('');

  async function cambiarEstado(reserva, estado) {
    setMensaje('');
    setErrorOperacion('');
    try {
      await guardarCambios(reserva.id, { estado });
      setMensaje(`Reserva ${reserva.codigo} actualizada a ${estado}.`);
    } catch (fallo) {
      setErrorOperacion(fallo.message || 'No se pudo actualizar la reserva.');
    }
  }

  async function confirmarEliminacion(reserva) {
    if (!window.confirm(`¿Eliminar la reserva ${reserva.codigo}?`)) return;
    setMensaje('');
    setErrorOperacion('');
    try {
      await cancelar(reserva.id);
      setMensaje(`La reserva ${reserva.codigo} fue eliminada.`);
    } catch (fallo) {
      setErrorOperacion(fallo.message || 'No se pudo eliminar la reserva.');
    }
  }

  if (cargando || catalogo.cargando || usuarios.cargando) {
    return <p role="status">Cargando reservas y datos del API...</p>;
  }

  const errorCarga = errorReservas || catalogo.error || usuarios.error;
  if (errorCarga) {
    return <div className="alert alert-danger" role="alert">
      <p>{errorCarga}</p>
      <button type="button" className="btn btn-outline-danger" onClick={() => {
        actualizar();
        catalogo.actualizar();
        usuarios.reintentar();
      }}>Reintentar</button>
    </div>;
  }

  return (
    <>
      <p className="text-body-secondary">Historial completo · {reservas.length} reservas</p>
      {mensaje && <p className="alert alert-success" role="status">{mensaje}</p>}
      {errorOperacion && <p className="alert alert-danger" role="alert">{errorOperacion}</p>}
      <TablaAdminReservas
        reservas={reservas}
        usuarios={usuarios.datos}
        laboratorios={catalogo.datos}
        onCambiarEstado={cambiarEstado}
        onDelete={confirmarEliminacion}
        operando={operando}
      />
    </>
  );
}

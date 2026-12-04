import {
  ocupacionPorLaboratorio,
  rankingLaboratoriosMasReservados,
  reservasPorEstado,
  sedesUnicas,
} from '../../../core-js/estadisticas.js';
import { leerDb } from '../data/db.js';

export async function obtenerEstadisticas(req, res) {
  const db = await leerDb();

  const ocupacion = ocupacionPorLaboratorio(db.reservas);
  const ranking = rankingLaboratoriosMasReservados(
    db.laboratorios,
    db.reservas,
  ).map((laboratorio) => ({
    laboratorioId: laboratorio.id,
    nombre: laboratorio.nombre,
    sede: laboratorio.sede,
    totalReservas: laboratorio.totalReservas,
  }));

  return res.json({
    reservasPorEstado: reservasPorEstado(db.reservas),
    ocupacionPorLaboratorio: Object.fromEntries(ocupacion),
    rankingLaboratorios: ranking,
    sedes: sedesUnicas(db.laboratorios),
    totalLaboratorios: db.laboratorios.length,
    totalReservas: db.reservas.length,
  });
}

import {
  ocupacionPorLaboratorio,
  rankingLaboratoriosMasReservados,
  reservasPorEstado,
  sedesUnicas,
} from '../../../core-js/estadisticas.js';
import { leerDb } from '../data/db.js';

export async function obtenerEstadisticas(req, res) {
  const db = await leerDb();

  const reservas = db.reservas.map((r) => ({ ...r, laboratorioId: String(r.laboratorioId) }));
  const laboratorios = db.laboratorios.map((l) => ({ ...l, id: String(l.id) }));
  const ocupacion = ocupacionPorLaboratorio(reservas);
  for (const lab of laboratorios) if (!ocupacion.has(lab.id)) ocupacion.set(lab.id, 0);
  const ranking = rankingLaboratoriosMasReservados(
    laboratorios,
    reservas,
  ).map((laboratorio) => ({
    laboratorioId: db.laboratorios.find((l) => String(l.id) === laboratorio.id).id,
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

import Link from 'next/link';
import { notFound } from 'next/navigation';

const API_URL = process.env.API_URL || 'http://localhost:3000';

export async function generateMetadata({ params }) {
    const { codigo } = await params;
    return {
        title: `Consulta de reserva ${codigo}`,
        description: `Consulta si la reserva ${codigo} fue aprobada, está pendiente o fue rechazada en CampusHub.`,
    };
}

async function buscarReservaPorCodigo(codigo) {
    if (!/^RES-\d{4,}$/i.test(codigo)) return null;
    const res = await fetch(
        `${API_URL}/reservas/publicas/codigo/${encodeURIComponent(codigo)}`,
        { cache: 'no-store' },
    );
    if (res.status === 404) return null;
    if (!res.ok) {
        throw new Error(`No se pudo consultar la reserva (${res.status}).`);
    }
    return res.json();
}

export default async function ConsultaReservaContenido({ params }) {
    const { codigo } = await params;
    const reserva = await buscarReservaPorCodigo(codigo);

    if (!reserva) {
        notFound();
    }

    return (
        <main className="mx-auto max-w-2xl p-6 space-y-6">
            <Link href="/" className="text-sm text-blue-600 underline">
                ← Volver al inicio
            </Link>

            <section className="rounded border p-5 space-y-2">
                <h1 className="text-xl font-bold">Reserva {reserva.codigo}</h1>
                <p><strong>Estado:</strong> {reserva.estado}</p>
                <p><strong>Fecha:</strong> {reserva.fecha}</p>
                <p><strong>Horario:</strong> {reserva.horaInicio} - {reserva.horaFin}</p>
            </section>
        </main>
    );
}


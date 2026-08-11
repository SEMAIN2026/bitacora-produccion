import { NextResponse } from 'next/server'
import { getTursoClient } from '@/lib/turso'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const client = getTursoClient()
    const result = await client.execute('SELECT * FROM Bitacora ORDER BY fecha DESC')

    const records = result.rows.map(row => ({
      id: row.id as string,
      fecha: row.fecha as string,
      dia: row.dia as string,
      operador: row.operador as string,
      maquina: row.maquina as string,
      piezaPrograma: row.piezaPrograma as string,
      pedidoVenta: row.pedidoVenta as string,
      actividad: row.actividad as string,
      fotoMaquina: row.fotoMaquina as string,
      piezasAProducir: Number(row.piezasAProducir),
      piezasProducidas: Number(row.piezasProducidas),
      piezasRechazadas: Number(row.piezasRechazadas),
      piezasRetrabajadas: Number(row.piezasRetrabajadas),
      piezasBuenas: Number(row.piezasBuenas),
      piezasPendientes: Number(row.piezasPendientes),
      setupMin: Number(row.setupMin),
      programacionMin: Number(row.programacionMin),
      corridaMaquinaMin: Number(row.corridaMaquinaMin),
      cambioPiezaMin: Number(row.cambioPiezaMin),
      retrabajoMin: Number(row.retrabajoMin),
      motivoParo: row.motivoParo as string,
      tiempoMuertoMin: Number(row.tiempoMuertoMin),
      tiempoTotalMin: Number(row.tiempoTotalMin),
      tiempoIdealMin: Number(row.tiempoIdealMin),
      diferenciaMin: Number(row.diferenciaMin),
      eficiencia: Number(row.eficiencia),
      piezasHoraReal: Number(row.piezasHoraReal),
      piezasHoraIdeal: Number(row.piezasHoraIdeal),
      porcentajeScrap: Number(row.porcentajeScrap),
      observaciones: row.observaciones as string,
      fotoObservaciones: (row.fotoObservaciones as string) || '',
    }))

    return NextResponse.json(records)
  } catch (error) {
    console.error('Error fetching bitácora:', error)
    return NextResponse.json({ error: 'Error al obtener registros' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const client = getTursoClient()
    const body = await request.json()

    const id = crypto.randomUUID()
    const fecha = body.fecha || new Date().toISOString()

    const piezasBuenas = body.piezasProducidas - body.piezasRechazadas - body.piezasRetrabajadas
    const piezasPendientes = body.piezasAProducir - body.piezasProducidas
    const tiempoTotal = body.setupMin + body.programacionMin + body.corridaMaquinaMin + body.cambioPiezaMin + body.retrabajoMin + (body.tiempoMuertoMin || 0)
    const tiempoIdeal = tiempoTotal - (body.tiempoMuertoMin || 0)
    const diferencia = tiempoTotal - tiempoIdeal
    const eficiencia = tiempoTotal > 0 ? tiempoIdeal / tiempoTotal : 0
    const piezasHoraReal = tiempoTotal > 0 ? (body.piezasProducidas / tiempoTotal) * 60 : 0
    const piezasHoraIdeal = tiempoIdeal > 0 ? (body.piezasAProducir / tiempoIdeal) * 60 : 0
    const porcentajeScrap = body.piezasProducidas > 0 ? body.piezasRechazadas / body.piezasProducidas : 0

    const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
    const dateObj = new Date(fecha)
    const dia = dias[dateObj.getDay()]

    await client.execute({
      sql: `INSERT INTO Bitacora (id, fecha, dia, operador, maquina, piezaPrograma, pedidoVenta, actividad, fotoMaquina,
        piezasAProducir, piezasProducidas, piezasRechazadas, piezasRetrabajadas, piezasBuenas, piezasPendientes,
        setupMin, programacionMin, corridaMaquinaMin, cambioPiezaMin, retrabajoMin, motivoParo, tiempoMuertoMin,
        tiempoTotalMin, tiempoIdealMin, diferenciaMin, eficiencia, piezasHoraReal, piezasHoraIdeal, porcentajeScrap,
        observaciones, fotoObservaciones)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [id, fecha, dia, body.operador, body.maquina, body.piezaPrograma, body.pedidoVenta, body.actividad, body.fotoMaquina || 'N/A',
        body.piezasAProducir, body.piezasProducidas, body.piezasRechazadas, body.piezasRetrabajadas, piezasBuenas, piezasPendientes,
        body.setupMin, body.programacionMin, body.corridaMaquinaMin, body.cambioPiezaMin, body.retrabajoMin, body.motivoParo, body.tiempoMuertoMin || 0,
        tiempoTotal, tiempoIdeal, diferencia, eficiencia, piezasHoraReal, piezasHoraIdeal, porcentajeScrap, body.observaciones || '',
        body.fotoObservaciones || '']
    })

    return NextResponse.json({ success: true, id })
  } catch (error) {
    console.error('Error creating record:', error)
    return NextResponse.json({ error: 'Error al crear registro' }, { status: 500 })
  }
}

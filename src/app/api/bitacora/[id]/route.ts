import { NextResponse } from 'next/server'
import { getTursoClient } from '@/lib/turso'

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const client = getTursoClient()
    const { id } = await params
    const body = await request.json()

    // Calculate derived fields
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
    const dateObj = new Date(body.fecha)
    const dia = dias[dateObj.getDay()]

    await client.execute({
      sql: `UPDATE Bitacora SET fecha=?, dia=?, operador=?, maquina=?, piezaPrograma=?, pedidoVenta=?, actividad=?, fotoMaquina=?,
        piezasAProducir=?, piezasProducidas=?, piezasRechazadas=?, piezasRetrabajadas=?, piezasBuenas=?, piezasPendientes=?,
        setupMin=?, programacionMin=?, corridaMaquinaMin=?, cambioPiezaMin=?, retrabajoMin=?, motivoParo=?, tiempoMuertoMin=?,
        tiempoTotalMin=?, tiempoIdealMin=?, diferenciaMin=?, eficiencia=?, piezasHoraReal=?, piezasHoraIdeal=?, porcentajeScrap=?,
        observaciones=?, fotoObservaciones=?, updatedAt=datetime('now') WHERE id=?`,
      args: [body.fecha, dia, body.operador, body.maquina, body.piezaPrograma, body.pedidoVenta, body.actividad, body.fotoMaquina || 'N/A',
        body.piezasAProducir, body.piezasProducidas, body.piezasRechazadas, body.piezasRetrabajadas, piezasBuenas, piezasPendientes,
        body.setupMin, body.programacionMin, body.corridaMaquinaMin, body.cambioPiezaMin, body.retrabajoMin, body.motivoParo, body.tiempoMuertoMin || 0,
        tiempoTotal, tiempoIdeal, diferencia, eficiencia, piezasHoraReal, piezasHoraIdeal, porcentajeScrap, body.observaciones || '',
        body.fotoObservaciones || '', id]
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating record:', error)
    return NextResponse.json({ error: 'Error al actualizar registro' }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const client = getTursoClient()
    const { id } = await params

    await client.execute({ sql: 'DELETE FROM Bitacora WHERE id=?', args: [id] })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting record:', error)
    return NextResponse.json({ error: 'Error al eliminar registro' }, { status: 500 })
  }
}

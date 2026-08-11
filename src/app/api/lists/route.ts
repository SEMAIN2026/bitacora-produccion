import { NextResponse } from 'next/server'
import { getTursoClient } from '@/lib/turso'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const client = getTursoClient()

    const [operadores, maquinas, piezas, pvs, actividades, motivos] = await Promise.all([
      client.execute('SELECT nombre FROM Operador ORDER BY nombre'),
      client.execute('SELECT nombre FROM Maquina ORDER BY nombre'),
      client.execute('SELECT nombre FROM Pieza ORDER BY nombre'),
      client.execute('SELECT codigo FROM PedidoVenta ORDER BY codigo'),
      client.execute('SELECT nombre FROM Actividad ORDER BY nombre'),
      client.execute('SELECT nombre FROM MotivoParo ORDER BY nombre'),
    ])

    return NextResponse.json({
      operadores: operadores.rows.map(r => r.nombre as string),
      maquinas: maquinas.rows.map(r => r.nombre as string),
      piezas: piezas.rows.map(r => r.nombre as string),
      pedidosVenta: pvs.rows.map(r => r.codigo as string),
      actividades: actividades.rows.map(r => r.nombre as string),
      motivosParo: motivos.rows.map(r => r.nombre as string),
    })
  } catch (error) {
    console.error('Error fetching lists:', error)
    return NextResponse.json({ error: 'Error al obtener listas' }, { status: 500 })
  }
}

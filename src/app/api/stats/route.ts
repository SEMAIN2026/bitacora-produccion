import { NextResponse } from 'next/server'
import { getTursoClient } from '@/lib/turso'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const client = getTursoClient()
    const result = await client.execute('SELECT * FROM Bitacora')

    const rows = result.rows

    if (rows.length === 0) {
      return NextResponse.json({
        totalRegistros: 0,
        eficienciaPromedio: 0,
        totalPiezasProducidas: 0,
        totalPiezasRechazadas: 0,
        scrapPromedio: 0,
        tiempoMuertoTotal: 0,
        piezasPendientesTotal: 0,
        byMaquina: [],
        byOperador: [],
        byDia: [],
        eficienciaTrend: [],
      })
    }

    const totalRegistros = rows.length
    const eficienciaPromedio = rows.reduce((s, r) => s + Number(r.eficiencia), 0) / totalRegistros
    const totalPiezasProducidas = rows.reduce((s, r) => s + Number(r.piezasProducidas), 0)
    const totalPiezasRechazadas = rows.reduce((s, r) => s + Number(r.piezasRechazadas), 0)
    const scrapPromedio = rows.reduce((s, r) => s + Number(r.porcentajeScrap), 0) / totalRegistros
    const tiempoMuertoTotal = rows.reduce((s, r) => s + Number(r.tiempoMuertoMin), 0)
    const piezasPendientesTotal = rows.reduce((s, r) => s + Number(r.piezasPendientes), 0)

    // Group by machine
    const maquinaMap = new Map<string, { name: string; eficiencia: number; count: number; piezas: number }>()
    for (const r of rows) {
      const m = r.maquina as string
      if (!maquinaMap.has(m)) maquinaMap.set(m, { name: m, eficiencia: 0, count: 0, piezas: 0 })
      const entry = maquinaMap.get(m)!
      entry.eficiencia += Number(r.eficiencia)
      entry.count++
      entry.piezas += Number(r.piezasProducidas)
    }
    const byMaquina = Array.from(maquinaMap.values()).map(m => ({
      name: m.name,
      eficiencia: m.count > 0 ? m.eficiencia / m.count : 0,
      piezas: m.piezas,
    }))

    // Group by operator
    const operadorMap = new Map<string, { name: string; eficiencia: number; count: number; piezas: number }>()
    for (const r of rows) {
      const o = r.operador as string
      if (!operadorMap.has(o)) operadorMap.set(o, { name: o, eficiencia: 0, count: 0, piezas: 0 })
      const entry = operadorMap.get(o)!
      entry.eficiencia += Number(r.eficiencia)
      entry.count++
      entry.piezas += Number(r.piezasProducidas)
    }
    const byOperador = Array.from(operadorMap.values()).map(o => ({
      name: o.name,
      eficiencia: o.count > 0 ? o.eficiencia / o.count : 0,
      piezas: o.piezas,
    }))

    // Group by day
    const diaMap = new Map<string, { dia: string; eficiencia: number; count: number; scrap: number }>()
    for (const r of rows) {
      const d = r.dia as string
      if (!diaMap.has(d)) diaMap.set(d, { dia: d, eficiencia: 0, count: 0, scrap: 0 })
      const entry = diaMap.get(d)!
      entry.eficiencia += Number(r.eficiencia)
      entry.scrap += Number(r.porcentajeScrap)
      entry.count++
    }
    const byDia = Array.from(diaMap.values()).map(d => ({
      dia: d.dia,
      eficiencia: d.count > 0 ? d.eficiencia / d.count : 0,
      scrap: d.count > 0 ? d.scrap / d.count : 0,
    }))

    // Efficiency trend by date
    const dateMap = new Map<string, { fecha: string; eficiencia: number; count: number }>()
    for (const r of rows) {
      const f = (r.fecha as string).split('T')[0]
      if (!dateMap.has(f)) dateMap.set(f, { fecha: f, eficiencia: 0, count: 0 })
      const entry = dateMap.get(f)!
      entry.eficiencia += Number(r.eficiencia)
      entry.count++
    }
    const eficienciaTrend = Array.from(dateMap.values())
      .sort((a, b) => a.fecha.localeCompare(b.fecha))
      .map(d => ({ fecha: d.fecha, eficiencia: d.count > 0 ? d.eficiencia / d.count : 0 }))

    return NextResponse.json({
      totalRegistros,
      eficienciaPromedio,
      totalPiezasProducidas,
      totalPiezasRechazadas,
      scrapPromedio,
      tiempoMuertoTotal,
      piezasPendientesTotal,
      byMaquina,
      byOperador,
      byDia,
      eficienciaTrend,
    })
  } catch (error) {
    console.error('Error fetching stats:', error)
    return NextResponse.json({ error: 'Error al obtener estadísticas' }, { status: 500 })
  }
}

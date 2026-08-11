'use client'

import { useEffect, useState, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/hooks/use-toast'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts'
import {
  TrendingUp, TrendingDown, Clock, AlertTriangle, Package, Users,
  Wrench, Timer, FileText, Plus, Filter, Search, Activity,
  CheckCircle2, XCircle, RefreshCw
} from 'lucide-react'

// Types
interface BitacoraRecord {
  id: string; fecha: string; dia: string; operador: string; maquina: string;
  piezaPrograma: string; pedidoVenta: string; actividad: string; fotoMaquina: string;
  piezasAProducir: number; piezasProducidas: number; piezasRechazadas: number;
  piezasRetrabajadas: number; piezasBuenas: number; piezasPendientes: number;
  setupMin: number; programacionMin: number; corridaMaquinaMin: number;
  cambioPiezaMin: number; retrabajoMin: number; motivoParo: string;
  tiempoMuertoMin: number; tiempoTotalMin: number; tiempoIdealMin: number;
  diferenciaMin: number; eficiencia: number; piezasHoraReal: number;
  piezasHoraIdeal: number; porcentajeScrap: number; observaciones: string;
}

interface Stats {
  totalRegistros: number; eficienciaPromedio: number; totalPiezasProducidas: number;
  totalPiezasRechazadas: number; scrapPromedio: number; tiempoMuertoTotal: number;
  piezasPendientesTotal: number; byMaquina: { name: string; eficiencia: number; piezas: number }[];
  byOperador: { name: string; eficiencia: number; piezas: number }[];
  byDia: { dia: string; eficiencia: number; scrap: number }[];
  eficienciaTrend: { fecha: string; eficiencia: number }[];
}

interface Lists {
  operadores: string[]; maquinas: string[]; piezas: string[];
  pedidosVenta: string[]; actividades: string[]; motivosParo: string[];
}

const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899']

export default function Home() {
  const [records, setRecords] = useState<BitacoraRecord[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [lists, setLists] = useState<Lists | null>(null)
  const [loading, setLoading] = useState(true)
  const [filterOperador, setFilterOperador] = useState('all')
  const [filterMaquina, setFilterMaquina] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Form state
  const [form, setForm] = useState({
    fecha: new Date().toISOString().split('T')[0],
    operador: '', maquina: '', piezaPrograma: '', pedidoVenta: '', actividad: '',
    piezasAProducir: 0, piezasProducidas: 0, piezasRechazadas: 0, piezasRetrabajadas: 0,
    setupMin: 0, programacionMin: 0, corridaMaquinaMin: 0, cambioPiezaMin: 0, retrabajoMin: 0,
    motivoParo: 'Sin Inconveniente', tiempoMuertoMin: 0, observaciones: '',
  })

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [recRes, statsRes, listsRes] = await Promise.all([
        fetch('/api/bitacora'), fetch('/api/stats'), fetch('/api/lists')
      ])
      if (recRes.ok) setRecords(await recRes.json())
      if (statsRes.ok) setStats(await statsRes.json())
      if (listsRes.ok) setLists(await listsRes.json())
    } catch (e) {
      console.error(e)
      toast({ title: 'Error', description: 'No se pudieron cargar los datos', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const res = await fetch('/api/bitacora', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, fecha: new Date(form.fecha).toISOString() }),
      })
      if (res.ok) {
        toast({ title: 'Registro guardado', description: 'El registro se guardó exitosamente en la bitácora' })
        setDialogOpen(false)
        setForm({
          fecha: new Date().toISOString().split('T')[0], operador: '', maquina: '',
          piezaPrograma: '', pedidoVenta: '', actividad: '',
          piezasAProducir: 0, piezasProducidas: 0, piezasRechazadas: 0, piezasRetrabajadas: 0,
          setupMin: 0, programacionMin: 0, corridaMaquinaMin: 0, cambioPiezaMin: 0, retrabajoMin: 0,
          motivoParo: 'Sin Inconveniente', tiempoMuertoMin: 0, observaciones: '',
        })
        fetchData()
      } else {
        toast({ title: 'Error', description: 'No se pudo guardar el registro', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error', description: 'Error de conexión', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  // Filter records
  const filteredRecords = records.filter(r => {
    if (filterOperador !== 'all' && r.operador !== filterOperador) return false
    if (filterMaquina !== 'all' && r.maquina !== filterMaquina) return false
    if (searchTerm && !Object.values(r).some(v => String(v).toLowerCase().includes(searchTerm.toLowerCase()))) return false
    return true
  })

  const getEficienciaColor = (ef: number) => ef >= 0.9 ? 'text-emerald-600' : ef >= 0.75 ? 'text-amber-600' : 'text-red-600'
  const getEficienciaBg = (ef: number) => ef >= 0.9 ? 'bg-emerald-50 border-emerald-200' : ef >= 0.75 ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'
  const getScrapColor = (sc: number) => sc <= 0.01 ? 'text-emerald-600' : sc <= 0.03 ? 'text-amber-600' : 'text-red-600'

  if (loading && !stats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Cargando datos de producción...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                <Activity className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Bitácora de Tiempos y Producción</h1>
                <p className="text-xs text-slate-500">Sistema de Monitoreo Manufacturing</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={fetchData} className="gap-1">
                <RefreshCw className="h-4 w-4" /> Actualizar
              </Button>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Nuevo Registro
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Registrar en Bitácora</DialogTitle>
                    <DialogDescription>Complete los datos del registro de producción</DialogDescription>
                  </DialogHeader>
                  <div className="grid grid-cols-2 gap-4 py-4">
                    <div className="space-y-2">
                      <Label>Fecha</Label>
                      <Input type="date" value={form.fecha} onChange={e => setForm({...form, fecha: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Operador</Label>
                      <Select value={form.operador} onValueChange={v => setForm({...form, operador: v})}>
                        <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                        <SelectContent>{lists?.operadores.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Máquina</Label>
                      <Select value={form.maquina} onValueChange={v => setForm({...form, maquina: v})}>
                        <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                        <SelectContent>{lists?.maquinas.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Pieza / Programa</Label>
                      <Select value={form.piezaPrograma} onValueChange={v => setForm({...form, piezaPrograma: v})}>
                        <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                        <SelectContent>{lists?.piezas.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Pedido de Venta</Label>
                      <Select value={form.pedidoVenta} onValueChange={v => setForm({...form, pedidoVenta: v})}>
                        <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                        <SelectContent>{lists?.pedidosVenta.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Actividad</Label>
                      <Select value={form.actividad} onValueChange={v => setForm({...form, actividad: v})}>
                        <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                        <SelectContent>{lists?.actividades.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Piezas a Producir</Label>
                      <Input type="number" value={form.piezasAProducir || ''} onChange={e => setForm({...form, piezasAProducir: Number(e.target.value)})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Piezas Producidas</Label>
                      <Input type="number" value={form.piezasProducidas || ''} onChange={e => setForm({...form, piezasProducidas: Number(e.target.value)})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Piezas Rechazadas (Scrap)</Label>
                      <Input type="number" value={form.piezasRechazadas || ''} onChange={e => setForm({...form, piezasRechazadas: Number(e.target.value)})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Piezas Retrabajadas</Label>
                      <Input type="number" value={form.piezasRetrabajadas || ''} onChange={e => setForm({...form, piezasRetrabajadas: Number(e.target.value)})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Setup (min)</Label>
                      <Input type="number" value={form.setupMin || ''} onChange={e => setForm({...form, setupMin: Number(e.target.value)})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Programación (min)</Label>
                      <Input type="number" value={form.programacionMin || ''} onChange={e => setForm({...form, programacionMin: Number(e.target.value)})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Corrida en Máquina (min)</Label>
                      <Input type="number" value={form.corridaMaquinaMin || ''} onChange={e => setForm({...form, corridaMaquinaMin: Number(e.target.value)})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Cambio de Pieza (min)</Label>
                      <Input type="number" value={form.cambioPiezaMin || ''} onChange={e => setForm({...form, cambioPiezaMin: Number(e.target.value)})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Retrabajo (min)</Label>
                      <Input type="number" value={form.retrabajoMin || ''} onChange={e => setForm({...form, retrabajoMin: Number(e.target.value)})} />
                    </div>
                    <div className="space-y-2">
                      <Label>Motivo de Paro</Label>
                      <Select value={form.motivoParo} onValueChange={v => setForm({...form, motivoParo: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{lists?.motivosParo.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Tiempo Muerto (min)</Label>
                      <Input type="number" value={form.tiempoMuertoMin || ''} onChange={e => setForm({...form, tiempoMuertoMin: Number(e.target.value)})} />
                    </div>
                    <div className="col-span-2 space-y-2">
                      <Label>Observaciones</Label>
                      <Textarea value={form.observaciones} onChange={e => setForm({...form, observaciones: e.target.value})} placeholder="Observaciones adicionales..." />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
                    <Button onClick={handleSubmit} disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700">
                      {submitting ? 'Guardando...' : 'Guardar Registro'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-emerald-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Eficiencia Promedio</p>
                  <p className={`text-2xl font-bold ${getEficienciaColor(stats?.eficienciaPromedio || 0)}`}>
                    {((stats?.eficienciaPromedio || 0) * 100).toFixed(1)}%
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-emerald-500 opacity-60" />
              </div>
              <Progress value={(stats?.eficienciaPromedio || 0) * 100} className="mt-2 h-1.5" />
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-teal-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Piezas Producidas</p>
                  <p className="text-2xl font-bold text-teal-600">{stats?.totalPiezasProducidas || 0}</p>
                </div>
                <Package className="h-8 w-8 text-teal-500 opacity-60" />
              </div>
              <p className="text-xs text-muted-foreground mt-2">{stats?.piezasPendientesTotal || 0} pendientes</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-amber-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">% Scrap Promedio</p>
                  <p className={`text-2xl font-bold ${getScrapColor(stats?.scrapPromedio || 0)}`}>
                    {((stats?.scrapPromedio || 0) * 100).toFixed(2)}%
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-amber-500 opacity-60" />
              </div>
              <p className="text-xs text-muted-foreground mt-2">{stats?.totalPiezasRechazadas || 0} piezas rechazadas</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-red-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Tiempo Muerto</p>
                  <p className="text-2xl font-bold text-red-600">{stats?.tiempoMuertoTotal || 0} min</p>
                </div>
                <Clock className="h-8 w-8 text-red-500 opacity-60" />
              </div>
              <p className="text-xs text-muted-foreground mt-2">{stats?.totalRegistros || 0} registros totales</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <Tabs defaultValue="graficas" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="graficas" className="gap-1"><Activity className="h-4 w-4" /> Gráficas</TabsTrigger>
            <TabsTrigger value="bitacora" className="gap-1"><FileText className="h-4 w-4" /> Bitácora</TabsTrigger>
            <TabsTrigger value="detalles" className="gap-1"><Wrench className="h-4 w-4" /> Detalles</TabsTrigger>
          </TabsList>

          <TabsContent value="graficas" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Efficiency by Machine */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Eficiencia por Máquina</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={stats?.byMaquina || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} />
                      <YAxis tick={{ fontSize: 10 }} domain={[0, 1]} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                      <Tooltip formatter={(v: number) => `${(v * 100).toFixed(1)}%`} />
                      <Bar dataKey="eficiencia" name="Eficiencia" radius={[4, 4, 0, 0]}>
                        {(stats?.byMaquina || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Production by Operator */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Producción por Operador</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={stats?.byOperador || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="piezas" name="Piezas" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Efficiency Trend */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Tendencia de Eficiencia</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={stats?.eficienciaTrend || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="fecha" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} domain={[0, 1]} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                      <Tooltip formatter={(v: number) => `${(v * 100).toFixed(1)}%`} />
                      <Area type="monotone" dataKey="eficiencia" name="Eficiencia" stroke="#10b981" fill="#10b98133" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Scrap by Day Pie Chart */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Distribución de Eficiencia por Día</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={stats?.byDia?.map(d => ({ name: d.dia, value: d.eficiencia })) || []}
                        cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${(value * 100).toFixed(0)}%`}
                      >
                        {(stats?.byDia || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => `${(v * 100).toFixed(1)}%`} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="bitacora" className="space-y-4">
            {/* Filters */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row gap-3 items-end">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">Buscar</Label>
                    <div className="relative">
                      <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="Buscar en registros..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-8" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Operador</Label>
                    <Select value={filterOperador} onValueChange={setFilterOperador}>
                      <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        {lists?.operadores.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Máquina</Label>
                    <Select value={filterMaquina} onValueChange={setFilterMaquina}>
                      <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas</SelectItem>
                        {lists?.maquinas.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Data Table */}
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="text-xs">Fecha</TableHead>
                        <TableHead className="text-xs">Operador</TableHead>
                        <TableHead className="text-xs">Máquina</TableHead>
                        <TableHead className="text-xs">Pieza</TableHead>
                        <TableHead className="text-xs text-center">Producidas</TableHead>
                        <TableHead className="text-xs text-center">Buenas</TableHead>
                        <TableHead className="text-xs text-center">Scrap</TableHead>
                        <TableHead className="text-xs text-center">Eficiencia</TableHead>
                        <TableHead className="text-xs text-center">Pzs/Hora</TableHead>
                        <TableHead className="text-xs">Motivo Paro</TableHead>
                        <TableHead className="text-xs text-center">T. Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRecords.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                            No se encontraron registros
                          </TableCell>
                        </TableRow>
                      ) : filteredRecords.map(r => (
                        <TableRow key={r.id} className="hover:bg-slate-50/50">
                          <TableCell className="text-xs whitespace-nowrap">
                            {new Date(r.fecha).toLocaleDateString('es-MX')}
                          </TableCell>
                          <TableCell className="text-xs font-medium">{r.operador}</TableCell>
                          <TableCell className="text-xs">{r.maquina}</TableCell>
                          <TableCell className="text-xs max-w-32 truncate">{r.piezaPrograma}</TableCell>
                          <TableCell className="text-xs text-center">{r.piezasProducidas}</TableCell>
                          <TableCell className="text-xs text-center text-emerald-600 font-medium">{r.piezasBuenas}</TableCell>
                          <TableCell className="text-xs text-center">
                            {r.piezasRechazadas > 0 ? (
                              <Badge variant="destructive" className="text-[10px] px-1">{r.piezasRechazadas}</Badge>
                            ) : <span className="text-emerald-500">0</span>}
                          </TableCell>
                          <TableCell className="text-xs text-center">
                            <Badge variant="outline" className={`${getEficienciaBg(r.eficiencia)} text-[10px]`}>
                              {(r.eficiencia * 100).toFixed(1)}%
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-center">{r.piezasHoraReal.toFixed(1)}</TableCell>
                          <TableCell className="text-xs max-w-32 truncate">
                            {r.motivoParo === 'Sin Inconveniente' ? (
                              <Badge variant="outline" className="text-[10px] border-emerald-300 text-emerald-600">
                                <CheckCircle2 className="h-3 w-3 mr-1" /> OK
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] border-amber-300 text-amber-600">
                                <AlertTriangle className="h-3 w-3 mr-1" /> {r.motivoParo}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-center font-medium">{r.tiempoTotalMin} min</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="detalles" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Operator Performance */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Users className="h-4 w-4" /> Rendimiento por Operador
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(stats?.byOperador || []).sort((a, b) => b.eficiencia - a.eficiencia).map((op, i) => (
                    <div key={op.name} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{op.name}</span>
                        <span className={getEficienciaColor(op.eficiencia)}>{(op.eficiencia * 100).toFixed(1)}%</span>
                      </div>
                      <Progress value={op.eficiencia * 100} className="h-2" />
                      <p className="text-xs text-muted-foreground">{op.piezas} piezas producidas</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Machine Performance */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Wrench className="h-4 w-4" /> Rendimiento por Máquina
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(stats?.byMaquina || []).sort((a, b) => b.eficiencia - a.eficiencia).map((m, i) => (
                    <div key={m.name} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{m.name}</span>
                        <span className={getEficienciaColor(m.eficiencia)}>{(m.eficiencia * 100).toFixed(1)}%</span>
                      </div>
                      <Progress value={m.eficiencia * 100} className="h-2" />
                      <p className="text-xs text-muted-foreground">{m.piezas} piezas producidas</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Stop Reasons Summary */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Timer className="h-4 w-4" /> Resumen de Tiempos y Paros
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {filteredRecords.reduce((acc, r) => {
                      if (!acc[r.motivoParo]) acc[r.motivoParo] = { count: 0, tiempo: 0 }
                      acc[r.motivoParo].count++
                      acc[r.motivoParo].tiempo += r.tiempoMuertoMin
                      return acc
                    }, {} as Record<string, { count: number; tiempo: number }>) &&
                      Object.entries(filteredRecords.reduce((acc, r) => {
                        if (!acc[r.motivoParo]) acc[r.motivoParo] = { count: 0, tiempo: 0 }
                        acc[r.motivoParo].count++
                        acc[r.motivoParo].tiempo += r.tiempoMuertoMin
                        return acc
                      }, {} as Record<string, { count: number; tiempo: number }>)).map(([motivo, data]) => (
                        <div key={motivo} className="text-center p-3 rounded-lg bg-slate-50 border">
                          <p className="text-xs font-medium text-slate-700">{motivo}</p>
                          <p className="text-lg font-bold text-slate-900">{data.count}</p>
                          <p className="text-xs text-muted-foreground">{data.tiempo} min muerto</p>
                        </div>
                      ))
                    }
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white/80 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
          <p className="text-xs text-center text-muted-foreground">
            Bitácora de Tiempos y Producción &copy; {new Date().getFullYear()} — Sistema de Monitoreo Manufacturing
          </p>
        </div>
      </footer>
    </div>
  )
}

'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/hooks/use-toast'
import { AutocompleteField } from '@/components/autocomplete-field'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts'
import {
  TrendingUp, TrendingDown, Clock, AlertTriangle, Package, Users,
  Wrench, Timer, FileText, Plus, Filter, Search, Activity,
  CheckCircle2, XCircle, RefreshCw, Pencil, Trash2, Camera, ImagePlus, X, Eye,
  Calendar, Hash, PackageCheck, PackageX, RotateCcw, Settings, TimerReset,
  AlertOctagon, ClockAlert, TrendingUp as TrendUp, Gauge, Layers, Info
} from 'lucide-react'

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
  fotoObservaciones: string;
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

const emptyForm = {
  fecha: new Date().toISOString().split('T')[0],
  operador: '', maquina: '', piezaPrograma: '', pedidoVenta: '', actividad: '',
  piezasAProducir: 0, piezasProducidas: 0, piezasRechazadas: 0, piezasRetrabajadas: 0,
  setupMin: 0, programacionMin: 0, corridaMaquinaMin: 0, cambioPiezaMin: 0, retrabajoMin: 0,
  motivoParo: 'Sin Inconveniente', tiempoMuertoMin: 0, observaciones: '',
  fotoObservaciones: '',
}

export default function Home() {
  const [records, setRecords] = useState<BitacoraRecord[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [lists, setLists] = useState<Lists | null>(null)
  const [loading, setLoading] = useState(true)
  const [filterOperador, setFilterOperador] = useState('')
  const [filterMaquina, setFilterMaquina] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [photoViewerOpen, setPhotoViewerOpen] = useState(false)
  const [viewingPhoto, setViewingPhoto] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [detailRecord, setDetailRecord] = useState<BitacoraRecord | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)

  // Collect all unique values from records for autocomplete
  const allOperadores = [...new Set(records.map(r => r.operador).filter(Boolean))]
  const allMaquinas = [...new Set(records.map(r => r.maquina).filter(Boolean))]
  const allPiezas = [...new Set(records.map(r => r.piezaPrograma).filter(Boolean))]
  const allPVs = [...new Set(records.map(r => r.pedidoVenta).filter(Boolean))]
  const allActividades = [...new Set(records.map(r => r.actividad).filter(Boolean))]
  const allMotivos = [...new Set(records.map(r => r.motivoParo).filter(Boolean))]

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

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = e.target.files?.[0]
      if (!file) return
      if (file.size > 2 * 1024 * 1024) {
        toast({ title: 'Archivo muy grande', description: 'Máximo 2MB por foto', variant: 'destructive' })
        return
      }
      const reader = new FileReader()
      reader.onloadend = () => {
        try {
          const base64 = reader.result as string
          if (base64) setForm(prev => ({ ...prev, fotoObservaciones: base64 }))
        } catch { /* ignore reader errors */ }
      }
      reader.onerror = () => { toast({ title: 'Error', description: 'No se pudo leer la imagen', variant: 'destructive' }) }
      reader.readAsDataURL(file)
      // Reset input so the same file can be selected again
      e.target.value = ''
    } catch { /* ignore */ }
  }

  const openDetail = (record: BitacoraRecord) => {
    setDetailRecord(record)
    setDetailOpen(true)
  }

  const handleSubmit = async () => {
    if (!form.operador || !form.maquina || !form.piezaPrograma || !form.pedidoVenta || !form.actividad) {
      toast({ title: 'Campos requeridos', description: 'Complete al menos: Operador, Máquina, Pieza, PV y Actividad', variant: 'destructive' })
      return
    }
    setSubmitting(true)
    try {
      // Ensure all numeric fields are proper numbers and fotoObservaciones is string
      const safeForm = {
        ...form,
        piezasAProducir: Number(form.piezasAProducir) || 0,
        piezasProducidas: Number(form.piezasProducidas) || 0,
        piezasRechazadas: Number(form.piezasRechazadas) || 0,
        piezasRetrabajadas: Number(form.piezasRetrabajadas) || 0,
        setupMin: Number(form.setupMin) || 0,
        programacionMin: Number(form.programacionMin) || 0,
        corridaMaquinaMin: Number(form.corridaMaquinaMin) || 0,
        cambioPiezaMin: Number(form.cambioPiezaMin) || 0,
        retrabajoMin: Number(form.retrabajoMin) || 0,
        tiempoMuertoMin: Number(form.tiempoMuertoMin) || 0,
        fotoObservaciones: form.fotoObservaciones || '',
      }
      const body = { ...safeForm, fecha: form.fecha ? new Date(form.fecha + 'T12:00:00').toISOString() : new Date().toISOString() }
      let res: Response

      if (editingId) {
        res = await fetch(`/api/bitacora/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
      } else {
        res = await fetch('/api/bitacora', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
      }

      if (res.ok) {
        toast({ title: editingId ? 'Registro actualizado' : 'Registro guardado', description: editingId ? 'Se actualizó exitosamente' : 'Se guardó exitosamente en la bitácora' })
        setDialogOpen(false)
        setEditingId(null)
        setForm(emptyForm)
        fetchData()
      } else {
        toast({ title: 'Error', description: 'No se pudo guardar', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error', description: 'Error de conexión', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (record: BitacoraRecord) => {
    setEditingId(record.id)
    setForm({
      fecha: new Date(record.fecha).toISOString().split('T')[0],
      operador: record.operador, maquina: record.maquina, piezaPrograma: record.piezaPrograma,
      pedidoVenta: record.pedidoVenta, actividad: record.actividad,
      piezasAProducir: record.piezasAProducir, piezasProducidas: record.piezasProducidas,
      piezasRechazadas: record.piezasRechazadas, piezasRetrabajadas: record.piezasRetrabajadas,
      setupMin: record.setupMin, programacionMin: record.programacionMin,
      corridaMaquinaMin: record.corridaMaquinaMin, cambioPiezaMin: record.cambioPiezaMin,
      retrabajoMin: record.retrabajoMin, motivoParo: record.motivoParo,
      tiempoMuertoMin: record.tiempoMuertoMin, observaciones: record.observaciones,
      fotoObservaciones: record.fotoObservaciones || '',
    })
    setDialogOpen(true)
  }

  const handleDelete = async () => {
    if (!deletingId) return
    try {
      const res = await fetch(`/api/bitacora/${deletingId}`, { method: 'DELETE' })
      if (res.ok) {
        toast({ title: 'Registro eliminado', description: 'Se eliminó correctamente' })
        fetchData()
      } else {
        toast({ title: 'Error', description: 'No se pudo eliminar', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error', description: 'Error de conexión', variant: 'destructive' })
    } finally {
      setDeleteDialogOpen(false)
      setDeletingId(null)
    }
  }

  const openNewRecord = () => {
    setEditingId(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const filteredRecords = records.filter(r => {
    if (filterOperador && !r.operador.toLowerCase().includes(filterOperador.toLowerCase())) return false
    if (filterMaquina && !r.maquina.toLowerCase().includes(filterMaquina.toLowerCase())) return false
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
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                <Activity className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div>
                <h1 className="text-sm sm:text-xl font-bold text-slate-900 leading-tight">Bitácora de Tiempos</h1>
                <p className="text-[10px] sm:text-xs text-slate-500 hidden sm:block">Sistema de Monitoreo Manufacturing</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Button variant="outline" size="sm" onClick={fetchData} className="gap-1 h-8 text-xs sm:text-sm">
                <RefreshCw className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Actualizar</span>
              </Button>
              <Button size="sm" className="gap-1 bg-emerald-600 hover:bg-emerald-700 h-8 text-xs sm:text-sm" onClick={openNewRecord}>
                <Plus className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Nuevo </span>Registro
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) { setEditingId(null); setForm(emptyForm); } }}>
        <DialogContent className="max-w-2xl w-[95vw] sm:w-auto max-h-[95vh] overflow-y-auto p-3 sm:p-6">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Editar Registro' : 'Registrar en Bitácora'}</DialogTitle>
            <DialogDescription>{editingId ? 'Modifique los datos del registro' : 'Complete los datos del registro de producción'}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 py-2 sm:py-4">
            <div className="space-y-2">
              <Label>Fecha</Label>
              <Input type="date" value={form.fecha} onChange={e => setForm({...form, fecha: e.target.value})} />
            </div>
            <AutocompleteField label="Operador" value={form.operador} onChange={v => setForm({...form, operador: v})} suggestions={[...allOperadores, ...(lists?.operadores || [])]} placeholder="Nombre del operador" />
            <AutocompleteField label="Máquina" value={form.maquina} onChange={v => setForm({...form, maquina: v})} suggestions={[...allMaquinas, ...(lists?.maquinas || [])]} placeholder="Nombre de la máquina" />
            <AutocompleteField label="Pieza / Programa" value={form.piezaPrograma} onChange={v => setForm({...form, piezaPrograma: v})} suggestions={[...allPiezas, ...(lists?.piezas || [])]} placeholder="Nombre de la pieza" />
            <AutocompleteField label="Pedido de Venta" value={form.pedidoVenta} onChange={v => setForm({...form, pedidoVenta: v})} suggestions={[...allPVs, ...(lists?.pedidosVenta || [])]} placeholder="Ej: PV-2026-001" />
            <AutocompleteField label="Actividad" value={form.actividad} onChange={v => setForm({...form, actividad: v})} suggestions={[...allActividades, ...(lists?.actividades || [])]} placeholder="Tipo de actividad" />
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
            <AutocompleteField label="Motivo de Paro" value={form.motivoParo} onChange={v => setForm({...form, motivoParo: v})} suggestions={[...allMotivos, ...(lists?.motivosParo || [])]} placeholder="Ej: Sin Inconveniente" />
            <div className="space-y-2">
              <Label>Tiempo Muerto (min)</Label>
              <Input type="number" value={form.tiempoMuertoMin || ''} onChange={e => setForm({...form, tiempoMuertoMin: Number(e.target.value)})} />
            </div>
            <div className="col-span-1 sm:col-span-2 space-y-2">
              <Label className="text-xs sm:text-sm">Observaciones</Label>
              <Textarea value={form.observaciones} onChange={e => setForm({...form, observaciones: e.target.value})} placeholder="Observaciones adicionales..." />
            </div>
            <div className="col-span-1 sm:col-span-2 space-y-2">
              <Label className="flex items-center gap-2 text-xs sm:text-sm"><Camera className="h-4 w-4" /> Foto <span className="hidden sm:inline">en Observaciones</span> <span className="text-muted-foreground font-normal">(opcional)</span></Label>
              <div className="flex items-center gap-3 flex-wrap">
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoUpload} />
                <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => fileInputRef.current?.click()}>
                  <ImagePlus className="h-4 w-4" /> Seleccionar Foto
                </Button>
                <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => cameraInputRef.current?.click()}>
                  <Camera className="h-4 w-4" /> Abrir Cámara
                </Button>
                {form.fotoObservaciones && (
                  <div className="relative group">
                    <img src={form.fotoObservaciones} alt="Preview" className="h-16 w-16 object-cover rounded border" />
                    <button
                      className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full h-5 w-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => setForm({...form, fotoObservaciones: ''})}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
                {form.fotoObservaciones && <span className="text-xs text-emerald-600">✓ Foto adjuntada</span>}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); setEditingId(null); setForm(emptyForm); }}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700">
              {submitting ? 'Guardando...' : editingId ? 'Actualizar Registro' : 'Guardar Registro'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="h-5 w-5" /> Confirmar Eliminación
            </DialogTitle>
            <DialogDescription>
              ¿Está seguro de eliminar este registro? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleDelete} className="bg-red-600 hover:bg-red-700 gap-1">
              <Trash2 className="h-4 w-4" /> Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Photo Viewer Dialog */}
      <Dialog open={photoViewerOpen} onOpenChange={setPhotoViewerOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Foto de Observaciones</DialogTitle>
          </DialogHeader>
          {viewingPhoto && (
            <div className="flex justify-center">
              <img src={viewingPhoto} alt="Foto observaciones" className="max-h-[60vh] object-contain rounded-lg border" />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Detail Modal */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl w-[95vw] sm:w-auto max-h-[95vh] overflow-y-auto p-3 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm sm:text-base">
              <Info className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600" /> Detalle de Partida
            </DialogTitle>
            <DialogDescription>
              Información completa del registro de producción
            </DialogDescription>
          </DialogHeader>
          {detailRecord && (() => {
            const r = detailRecord
            return (
              <div className="space-y-4 py-2">
                {/* Header info */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50">
                    <Calendar className="h-4 w-4 text-slate-500" />
                    <div>
                      <p className="text-[10px] text-muted-foreground">Fecha</p>
                      <p className="text-sm font-medium">{new Date(r.fecha).toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50">
                    <Users className="h-4 w-4 text-slate-500" />
                    <div>
                      <p className="text-[10px] text-muted-foreground">Operador</p>
                      <p className="text-sm font-medium">{r.operador}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50">
                    <Wrench className="h-4 w-4 text-slate-500" />
                    <div>
                      <p className="text-[10px] text-muted-foreground">Máquina</p>
                      <p className="text-sm font-medium">{r.maquina}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50">
                    <Layers className="h-4 w-4 text-slate-500" />
                    <div>
                      <p className="text-[10px] text-muted-foreground">Pieza / Programa</p>
                      <p className="text-sm font-medium">{r.piezaPrograma}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50">
                    <Hash className="h-4 w-4 text-slate-500" />
                    <div>
                      <p className="text-[10px] text-muted-foreground">Pedido de Venta</p>
                      <p className="text-sm font-medium">{r.pedidoVenta}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50">
                    <Settings className="h-4 w-4 text-slate-500" />
                    <div>
                      <p className="text-[10px] text-muted-foreground">Actividad</p>
                      <p className="text-sm font-medium">{r.actividad}</p>
                    </div>
                  </div>
                </div>

                {/* Production quantities */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1"><Package className="h-3 w-3" /> Piezas</h4>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center p-2 rounded-lg bg-blue-50 border border-blue-100">
                      <p className="text-[10px] text-blue-600">A Producir</p>
                      <p className="text-lg font-bold text-blue-700">{r.piezasAProducir}</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
                      <p className="text-[10px] text-emerald-600">Producidas</p>
                      <p className="text-lg font-bold text-emerald-700">{r.piezasProducidas}</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
                      <p className="text-[10px] text-emerald-600">Buenas</p>
                      <p className="text-lg font-bold text-emerald-700">{r.piezasBuenas}</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-red-50 border border-red-100">
                      <p className="text-[10px] text-red-600">Rechazadas</p>
                      <p className="text-lg font-bold text-red-700">{r.piezasRechazadas}</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-amber-50 border border-amber-100">
                      <p className="text-[10px] text-amber-600">Retrabajadas</p>
                      <p className="text-lg font-bold text-amber-700">{r.piezasRetrabajadas}</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-violet-50 border border-violet-100">
                      <p className="text-[10px] text-violet-600">Pendientes</p>
                      <p className="text-lg font-bold text-violet-700">{r.piezasPendientes}</p>
                    </div>
                  </div>
                </div>

                {/* Time breakdown */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1"><Timer className="h-3 w-3" /> Tiempos</h4>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center p-2 rounded-lg bg-slate-50 border">
                      <p className="text-[10px] text-slate-500">Setup</p>
                      <p className="text-sm font-bold">{r.setupMin} min</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-slate-50 border">
                      <p className="text-[10px] text-slate-500">Programación</p>
                      <p className="text-sm font-bold">{r.programacionMin} min</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-slate-50 border">
                      <p className="text-[10px] text-slate-500">Corrida Máquina</p>
                      <p className="text-sm font-bold">{r.corridaMaquinaMin} min</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-slate-50 border">
                      <p className="text-[10px] text-slate-500">Cambio Pieza</p>
                      <p className="text-sm font-bold">{r.cambioPiezaMin} min</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-slate-50 border">
                      <p className="text-[10px] text-slate-500">Retrabajo</p>
                      <p className="text-sm font-bold">{r.retrabajoMin} min</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-red-50 border border-red-100">
                      <p className="text-[10px] text-red-500">Tiempo Muerto</p>
                      <p className="text-sm font-bold text-red-700">{r.tiempoMuertoMin} min</p>
                    </div>
                  </div>
                </div>

                {/* Efficiency metrics */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1"><Gauge className="h-3 w-3" /> Eficiencia y Métricas</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className={`p-3 rounded-lg border ${getEficienciaBg(r.eficiencia)}`}>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">Eficiencia</p>
                        <p className={`text-xl font-bold ${getEficienciaColor(r.eficiencia)}`}>
                          {(r.eficiencia * 100).toFixed(1)}%
                        </p>
                      </div>
                      <Progress value={r.eficiencia * 100} className="mt-1 h-2" />
                    </div>
                    <div className={`p-3 rounded-lg border ${r.porcentajeScrap <= 0.01 ? 'bg-emerald-50 border-emerald-200' : r.porcentajeScrap <= 0.03 ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'}`}>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">% Scrap</p>
                        <p className={`text-xl font-bold ${getScrapColor(r.porcentajeScrap)}`}>
                          {(r.porcentajeScrap * 100).toFixed(2)}%
                        </p>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border">
                      <p className="text-xs text-muted-foreground">Pzas/Hora Real</p>
                      <p className="text-lg font-bold">{r.piezasHoraReal.toFixed(1)}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border">
                      <p className="text-xs text-muted-foreground">Pzas/Hora Ideal</p>
                      <p className="text-lg font-bold">{r.piezasHoraIdeal.toFixed(1)}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border">
                      <p className="text-xs text-muted-foreground">Tiempo Total</p>
                      <p className="text-lg font-bold">{r.tiempoTotalMin} min</p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border">
                      <p className="text-xs text-muted-foreground">Tiempo Ideal</p>
                      <p className="text-lg font-bold">{r.tiempoIdealMin} min</p>
                    </div>
                  </div>
                </div>

                {/* Motivo de paro */}
                <div className="flex items-center gap-2 p-3 rounded-lg border">
                  {r.motivoParo === 'Sin Inconveniente' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : (
                    <AlertOctagon className="h-5 w-5 text-amber-500" />
                  )}
                  <div>
                    <p className="text-[10px] text-muted-foreground">Motivo de Paro</p>
                    <p className="text-sm font-medium">{r.motivoParo}</p>
                  </div>
                  {r.tiempoMuertoMin > 0 && (
                    <span className="ml-auto text-xs text-red-500 font-medium">{r.tiempoMuertoMin} min muerto</span>
                  )}
                </div>

                {/* Observations */}
                {r.observaciones && (
                  <div className="p-3 rounded-lg bg-slate-50 border">
                    <p className="text-xs text-muted-foreground mb-1">Observaciones</p>
                    <p className="text-sm whitespace-pre-wrap">{r.observaciones}</p>
                  </div>
                )}

                {/* Photo */}
                {r.fotoObservaciones && (
                  <div className="p-3 rounded-lg bg-slate-50 border">
                    <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                      <Camera className="h-3 w-3" /> Foto de Observaciones
                    </p>
                    <div className="flex justify-center">
                      <img
                        src={r.fotoObservaciones}
                        alt="Foto observaciones"
                        className="max-h-[40vh] object-contain rounded-lg border cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => { setViewingPhoto(r.fotoObservaciones); setPhotoViewerOpen(true); }}
                      />
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex gap-2 pt-2">
                  <Button variant="outline" className="flex-1 gap-1" onClick={() => { setDetailOpen(false); handleEdit(r); }}>
                    <Pencil className="h-4 w-4" /> Editar
                  </Button>
                  <Button variant="outline" className="flex-1 gap-1 text-red-600 hover:bg-red-50" onClick={() => { setDetailOpen(false); setDeletingId(r.id); setDeleteDialogOpen(true); }}>
                    <Trash2 className="h-4 w-4" /> Eliminar
                  </Button>
                </div>
              </div>
            )
          })()}
        </DialogContent>
      </Dialog>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-3 sm:py-6 space-y-4 sm:space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
          <Card className="border-l-4 border-l-emerald-500">
            <CardContent className="p-2 sm:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground font-medium">Eficiencia Promedio</p>
                  <p className={`text-lg sm:text-2xl font-bold ${getEficienciaColor(stats?.eficienciaPromedio || 0)}`}>
                    {((stats?.eficienciaPromedio || 0) * 100).toFixed(1)}%
                  </p>
                </div>
                <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-500 opacity-60" />
              </div>
              <Progress value={(stats?.eficienciaPromedio || 0) * 100} className="mt-1 sm:mt-2 h-1 sm:h-1.5" />
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-teal-500">
            <CardContent className="p-2 sm:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground font-medium">Piezas Producidas</p>
                  <p className="text-lg sm:text-2xl font-bold text-teal-600">{stats?.totalPiezasProducidas || 0}</p>
                </div>
                <Package className="h-6 w-6 sm:h-8 sm:w-8 text-teal-500 opacity-60" />
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground mt-1 sm:mt-2">{stats?.piezasPendientesTotal || 0} pendientes</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-amber-500">
            <CardContent className="p-2 sm:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground font-medium">% Scrap Promedio</p>
                  <p className={`text-lg sm:text-2xl font-bold ${getScrapColor(stats?.scrapPromedio || 0)}`}>
                    {((stats?.scrapPromedio || 0) * 100).toFixed(2)}%
                  </p>
                </div>
                <AlertTriangle className="h-6 w-6 sm:h-8 sm:w-8 text-amber-500 opacity-60" />
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground mt-1 sm:mt-2">{stats?.totalPiezasRechazadas || 0} rechazadas</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-red-500">
            <CardContent className="p-2 sm:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground font-medium">Tiempo Muerto</p>
                  <p className="text-lg sm:text-2xl font-bold text-red-600">{stats?.tiempoMuertoTotal || 0}<span className="text-xs sm:text-sm"> min</span></p>
                </div>
                <Clock className="h-6 w-6 sm:h-8 sm:w-8 text-red-500 opacity-60" />
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground mt-1 sm:mt-2">{stats?.totalRegistros || 0} registros</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <Tabs defaultValue="bitacora" className="space-y-3 sm:space-y-4">
          <TabsList className="grid w-full grid-cols-3 h-9 sm:h-10">
            <TabsTrigger value="graficas" className="gap-1 text-[11px] sm:text-sm"><Activity className="h-3 w-3 sm:h-4 sm:w-4" /> <span className="hidden sm:inline">Gráficas</span><span className="sm:hidden">Graf.</span></TabsTrigger>
            <TabsTrigger value="bitacora" className="gap-1 text-[11px] sm:text-sm"><FileText className="h-3 w-3 sm:h-4 sm:w-4" /> Bitácora</TabsTrigger>
            <TabsTrigger value="detalles" className="gap-1 text-[11px] sm:text-sm"><Wrench className="h-3 w-3 sm:h-4 sm:w-4" /> <span className="hidden sm:inline">Detalles</span><span className="sm:hidden">Det.</span></TabsTrigger>
          </TabsList>

          <TabsContent value="graficas" className="space-y-3 sm:space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
              <Card>
                <CardHeader className="pb-2 p-3 sm:p-6"><CardTitle className="text-xs sm:text-sm">Eficiencia por Máquina</CardTitle></CardHeader>
                <CardContent className="p-2 sm:p-6">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={stats?.byMaquina || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 9 }} domain={[0, 1]} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                      <Tooltip formatter={(v: number) => `${(v * 100).toFixed(1)}%`} />
                      <Bar dataKey="eficiencia" name="Eficiencia" radius={[4, 4, 0, 0]}>
                        {(stats?.byMaquina || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2 p-3 sm:p-6"><CardTitle className="text-xs sm:text-sm">Producción por Operador</CardTitle></CardHeader>
                <CardContent className="p-2 sm:p-6">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={stats?.byOperador || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 9 }} />
                      <Tooltip />
                      <Bar dataKey="piezas" name="Piezas" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2 p-3 sm:p-6"><CardTitle className="text-xs sm:text-sm">Tendencia de Eficiencia</CardTitle></CardHeader>
                <CardContent className="p-2 sm:p-6">
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={stats?.eficienciaTrend || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="fecha" tick={{ fontSize: 9 }} />
                      <YAxis tick={{ fontSize: 9 }} domain={[0, 1]} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                      <Tooltip formatter={(v: number) => `${(v * 100).toFixed(1)}%`} />
                      <Area type="monotone" dataKey="eficiencia" name="Eficiencia" stroke="#10b981" fill="#10b98133" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2 p-3 sm:p-6"><CardTitle className="text-xs sm:text-sm">Distribución de Eficiencia por Día</CardTitle></CardHeader>
                <CardContent className="p-2 sm:p-6">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={stats?.byDia?.map(d => ({ name: d.dia, value: d.eficiencia })) || []} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, value }) => `${name}: ${(value * 100).toFixed(0)}%`}>
                        {(stats?.byDia || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => `${(v * 100).toFixed(1)}%`} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="bitacora" className="space-y-3 sm:space-y-4">
            {/* Filters */}
            <Card>
              <CardContent className="p-2 sm:p-4">
                <div className="flex flex-col gap-2 sm:gap-3">
                  <div className="flex-1 space-y-1">
                    <Label className="text-[10px] sm:text-xs">Buscar</Label>
                    <div className="relative">
                      <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                      <Input placeholder="Buscar en registros..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-8 h-8 text-sm" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[10px] sm:text-xs">Operador</Label>
                      <Input placeholder="Filtrar operador..." value={filterOperador} onChange={e => setFilterOperador(e.target.value)} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] sm:text-xs">Máquina</Label>
                      <Input placeholder="Filtrar máquina..." value={filterMaquina} onChange={e => setFilterMaquina(e.target.value)} className="h-8 text-sm" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Data Table - Desktop / Cards - Mobile */}
            <Card>
              <CardContent className="p-0">
                {/* Mobile: Card view */}
                <div className="sm:hidden">
                  {filteredRecords.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground text-sm">No se encontraron registros</div>
                  ) : filteredRecords.map(r => (
                    <div key={r.id} className="border-b last:border-b-0 p-3 active:bg-emerald-50/50 cursor-pointer" onClick={() => openDetail(r)}>
                      <div className="flex items-start justify-between mb-1">
                        <div>
                          <p className="text-xs font-bold text-slate-700">{r.operador}</p>
                          <p className="text-[10px] text-muted-foreground">{r.maquina} • {r.piezaPrograma}</p>
                        </div>
                        <Badge variant="outline" className={`${getEficienciaBg(r.eficiencia)} text-[9px] px-1.5 py-0`}>
                          {(r.eficiencia * 100).toFixed(0)}%
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-1">
                        <span>{new Date(r.fecha).toLocaleDateString('es-MX')}</span>
                        <span>•</span>
                        <span className="text-emerald-600 font-medium">{r.piezasBuenas} buenas</span>
                        {r.piezasRechazadas > 0 && <span className="text-red-500 font-medium">{r.piezasRechazadas} scrap</span>}
                        <span>•</span>
                        <span>{r.tiempoTotalMin}min</span>
                        {r.fotoObservaciones && <Eye className="h-3 w-3 text-emerald-500 ml-auto" />}
                      </div>
                      <div className="flex items-center gap-1 mt-2" onClick={e => e.stopPropagation()}>
                        <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] hover:text-emerald-600" onClick={() => handleEdit(r)}>
                          <Pencil className="h-3 w-3 mr-1" /> Editar
                        </Button>
                        <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] hover:text-red-600" onClick={() => { setDeletingId(r.id); setDeleteDialogOpen(true); }}>
                          <Trash2 className="h-3 w-3 mr-1" /> Eliminar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                {/* Desktop: Table view */}
                <div className="hidden sm:block overflow-x-auto">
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
                        <TableHead className="text-xs text-center">Foto</TableHead>
                        <TableHead className="text-xs text-center">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRecords.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={13} className="text-center py-8 text-muted-foreground">
                            No se encontraron registros
                          </TableCell>
                        </TableRow>
                      ) : filteredRecords.map(r => (
                        <TableRow key={r.id} className="hover:bg-emerald-50/40 cursor-pointer" onClick={() => openDetail(r)}>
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
                          <TableCell className="text-xs text-center">
                            {r.fotoObservaciones ? (
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={(e) => { e.stopPropagation(); setViewingPhoto(r.fotoObservaciones); setPhotoViewerOpen(true); }}>
                                <Eye className="h-4 w-4 text-emerald-600" />
                              </Button>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-center">
                            <div className="flex items-center justify-center gap-1" onClick={e => e.stopPropagation()}>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:text-emerald-600" onClick={() => handleEdit(r)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:text-red-600" onClick={() => { setDeletingId(r.id); setDeleteDialogOpen(true); }}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="detalles" className="space-y-3 sm:space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2"><Users className="h-4 w-4" /> Rendimiento por Operador</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(stats?.byOperador || []).sort((a, b) => b.eficiencia - a.eficiencia).map(op => (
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
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2"><Wrench className="h-4 w-4" /> Rendimiento por Máquina</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(stats?.byMaquina || []).sort((a, b) => b.eficiencia - a.eficiencia).map(m => (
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
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2"><Timer className="h-4 w-4" /> Resumen de Tiempos y Paros</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {Object.entries(filteredRecords.reduce((acc, r) => {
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
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white/80 mt-auto">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 sm:py-3">
          <p className="text-[10px] sm:text-xs text-center text-muted-foreground">
            Bitácora de Tiempos y Producción &copy; {new Date().getFullYear()} — Manufacturing
          </p>
        </div>
      </footer>
    </div>
  )
}

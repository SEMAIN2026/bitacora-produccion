'use client'

import { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertTriangle, Plus, Replace, Search, ChevronDown, X } from 'lucide-react'

interface AutocompleteFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  suggestions: string[]
  placeholder?: string
}

function similarity(a: string, b: string): number {
  if (!a || !b) return 0
  const lowerA = a.toLowerCase().trim()
  const lowerB = b.toLowerCase().trim()
  if (lowerA === lowerB) return 1

  const matrix: number[][] = []
  for (let i = 0; i <= lowerA.length; i++) matrix[i] = [i]
  for (let j = 0; j <= lowerB.length; j++) matrix[0][j] = j
  for (let i = 1; i <= lowerA.length; i++) {
    for (let j = 1; j <= lowerB.length; j++) {
      const cost = lowerA[i - 1] === lowerB[j - 1] ? 0 : 1
      matrix[i][j] = Math.min(matrix[i - 1][j] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j - 1] + cost)
    }
  }
  const maxLen = Math.max(lowerA.length, lowerB.length)
  return maxLen === 0 ? 1 : 1 - matrix[lowerA.length][lowerB.length] / maxLen
}

export function AutocompleteField({ label, value, onChange, suggestions, placeholder }: AutocompleteFieldProps) {
  const [showDropdown, setShowDropdown] = useState(false)
  const [similarModal, setSimilarModal] = useState(false)
  const [similarItems, setSimilarItems] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Unique sorted suggestions
  const uniqueSuggestions = [...new Set(suggestions.map(s => s.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))

  // Filter suggestions based on current input - show ALL when empty, filtered when typing
  const filteredList = value.trim() === ''
    ? uniqueSuggestions
    : uniqueSuggestions.filter(s => s.toLowerCase().includes(value.toLowerCase().trim()))

  const exactMatch = value.trim() !== '' && uniqueSuggestions.some(s => s.toLowerCase().trim() === value.toLowerCase().trim())

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (showDropdown && dropdownRef.current && !dropdownRef.current.contains(e.target as Node) && inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showDropdown])

  const handleBlur = () => {
    if (!value || value.trim() === '' || exactMatch) return

    const lowerVal = value.toLowerCase().trim()
    const similars = uniqueSuggestions
      .filter(s => {
        const lowerS = s.toLowerCase().trim()
        return lowerS !== lowerVal && similarity(lowerVal, lowerS) >= 0.55
      })
      .sort((a, b) => similarity(value, b) - similarity(value, a))
      .slice(0, 5)

    if (similars.length > 0) {
      setSimilarItems(similars)
      setSimilarModal(true)
    }
  }

  const handleReplace = (item: string) => {
    onChange(item)
    setSimilarModal(false)
    setShowDropdown(false)
  }

  const handleAddNew = () => {
    setSimilarModal(false)
  }

  const handleSelect = (s: string) => {
    onChange(s)
    setShowDropdown(false)
    // Keep focus so user can continue editing if needed
  }

  return (
    <div className="space-y-1 relative">
      <Label className="text-xs sm:text-sm">{label}</Label>
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          ref={inputRef}
          value={value}
          onChange={e => { onChange(e.target.value); if (!showDropdown) setShowDropdown(true) }}
          onBlur={handleBlur}
          onFocus={() => setShowDropdown(true)}
          placeholder={placeholder}
          className={`pl-8 pr-8 text-sm ${exactMatch ? 'border-emerald-400 focus-visible:ring-emerald-400' : value && !exactMatch ? 'border-amber-300 focus-visible:ring-amber-400' : ''}`}
        />
        {value && (
          <button
            type="button"
            className="absolute right-8 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground hover:text-foreground"
            onMouseDown={e => { e.preventDefault(); onChange(''); setShowDropdown(true); inputRef.current?.focus() }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          onMouseDown={e => { e.preventDefault(); setShowDropdown(!showDropdown); if (!showDropdown) inputRef.current?.focus() }}
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {exactMatch && (
        <p className="text-[10px] text-emerald-600 flex items-center gap-1">
          ✓ Registrado anteriormente
        </p>
      )}
      {value && !exactMatch && (
        <p className="text-[10px] text-amber-600 flex items-center gap-1">
          ⚠ Nuevo valor (no registrado)
        </p>
      )}

      {/* Dropdown list - shows ALL previous values, filtered by search */}
      {showDropdown && (
        <div ref={dropdownRef} className="absolute z-50 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-52 overflow-hidden">
          {filteredList.length === 0 ? (
            <div className="px-3 py-3 text-sm text-muted-foreground text-center">
              {value ? 'No se encontraron coincidencias' : 'No hay registros anteriores'}
            </div>
          ) : (
            <ScrollArea className="max-h-52">
              <div className="py-1">
                {filteredList.map(s => (
                  <button
                    key={s}
                    type="button"
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-emerald-50 hover:text-emerald-700 transition-colors border-b border-slate-100 last:border-b-0 ${s === value ? 'bg-emerald-50 text-emerald-700 font-medium' : ''}`}
                    onMouseDown={e => {
                      e.preventDefault()
                      handleSelect(s)
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}
          {value && !exactMatch && (
            <div className="border-t border-slate-200">
              <button
                type="button"
                className="w-full text-left px-3 py-2 text-sm text-amber-600 hover:bg-amber-50 font-medium"
                onMouseDown={e => {
                  e.preventDefault()
                  handleSelect(value)
                  setShowDropdown(false)
                }}
              >
                + Agregar &quot;{value}&quot; como nuevo
              </button>
            </div>
          )}
        </div>
      )}

      {/* Similar items modal */}
      <Dialog open={similarModal} onOpenChange={setSimilarModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" /> Posible duplicado detectado
            </DialogTitle>
            <DialogDescription>
              El valor <strong>&quot;{value}&quot;</strong> es similar a los siguientes registros existentes. ¿Desea usar uno existente o agregar uno nuevo?
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-60">
            <div className="space-y-2 py-2">
              {similarItems.map(item => (
                <div key={item} className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50">
                  <div>
                    <p className="text-sm font-medium">{item}</p>
                    <p className="text-xs text-muted-foreground">Similitud: {(similarity(value, item) * 100).toFixed(0)}%</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1 text-emerald-600 border-emerald-300 hover:bg-emerald-50"
                    onClick={() => handleReplace(item)}
                  >
                    <Replace className="h-3 w-3" /> Usar este
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button
              className="gap-1 bg-amber-600 hover:bg-amber-700"
              onClick={handleAddNew}
            >
              <Plus className="h-4 w-4" /> Agregar &quot;{value}&quot; como nuevo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

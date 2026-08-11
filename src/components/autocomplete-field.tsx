'use client'

import { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertTriangle, Plus, Replace } from 'lucide-react'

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

function computeSuggestions(value: string, suggestions: string[]) {
  if (!value || value.trim() === '') {
    return { filteredSuggestions: [] as string[], exactMatch: false }
  }
  const lowerVal = value.toLowerCase().trim()
  const exact = suggestions.some(s => s.toLowerCase().trim() === lowerVal)
  const startsWith = suggestions.filter(s => s.toLowerCase().startsWith(lowerVal) && s.toLowerCase() !== lowerVal)
  const contains = suggestions.filter(s => !s.toLowerCase().startsWith(lowerVal) && s.toLowerCase().includes(lowerVal) && s.toLowerCase() !== lowerVal)
  return { filteredSuggestions: [...startsWith, ...contains].slice(0, 8), exactMatch: exact }
}

export function AutocompleteField({ label, value, onChange, suggestions, placeholder }: AutocompleteFieldProps) {
  const [showDropdown, setShowDropdown] = useState(false)
  const [similarModal, setSimilarModal] = useState(false)
  const [similarItems, setSimilarItems] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const { filteredSuggestions, exactMatch } = computeSuggestions(value, suggestions)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node) && inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleBlur = () => {
    if (!value || value.trim() === '' || exactMatch) return

    const lowerVal = value.toLowerCase().trim()
    const similars = suggestions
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

  return (
    <div className="space-y-2 relative">
      <Label>{label}</Label>
      <Input
        ref={inputRef}
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={handleBlur}
        onFocus={() => {
          if (value && filteredSuggestions.length > 0) setShowDropdown(true)
        }}
        placeholder={placeholder}
        className={exactMatch ? 'border-emerald-300 focus-visible:ring-emerald-400' : value && !exactMatch ? 'border-amber-300 focus-visible:ring-amber-400' : ''}
      />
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

      {/* Autocomplete dropdown */}
      {showDropdown && filteredSuggestions.length > 0 && (
        <div ref={dropdownRef} className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-48 overflow-y-auto">
          {filteredSuggestions.map(s => (
            <button
              key={s}
              className="w-full text-left px-3 py-2 text-sm hover:bg-emerald-50 hover:text-emerald-700 transition-colors border-b last:border-b-0"
              onMouseDown={e => {
                e.preventDefault()
                onChange(s)
                setShowDropdown(false)
              }}
            >
              {s}
            </button>
          ))}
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

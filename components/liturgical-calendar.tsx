"use client"
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, BookOpen, ExternalLink } from "lucide-react"
import { useState, useEffect } from "react"
import { apiClient, type CalendarioSemanaResponse, type TiempoLiturgico } from "@/lib/api-client"

// Colores para los tiempos litúrgicos
const seasonColors: Record<TiempoLiturgico, string> = {
  'Adviento': 'bg-purple-100 text-purple-700 border-purple-300',
  'Navidad': 'bg-yellow-100 text-yellow-700 border-yellow-300',
  'Cuaresma': 'bg-purple-100 text-purple-800 border-purple-400',
  'Triduo Pascual': 'bg-red-100 text-red-700 border-red-300',
  'Pascua': 'bg-yellow-50 text-yellow-700 border-yellow-400',
  'Tiempo Ordinario': 'bg-green-100 text-green-700 border-green-300',
}

// Fechas locales (sin hora) para no correr el día por la zona horaria
function toISODate(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

function fromISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// La semana mostrada es la del próximo domingo (domingo a sábado)
function proximoDomingo(base: Date): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7))
  return d
}

function formatearDia(fecha: string): string {
  const texto = fromISODate(fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export default function LiturgicalCalendar() {
  const [domingo, setDomingo] = useState(() => proximoDomingo(new Date()))
  const [semana, setSemana] = useState<CalendarioSemanaResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelado = false
    setLoading(true)
    setError(null)
    apiClient
      .calendarioSemana(toISODate(domingo))
      .then((data) => {
        if (!cancelado) setSemana(data)
      })
      .catch((e) => {
        console.error('Error cargando el calendario litúrgico:', e)
        if (!cancelado) setError('No se pudo cargar el calendario litúrgico')
      })
      .finally(() => {
        if (!cancelado) setLoading(false)
      })
    return () => {
      cancelado = true
    }
  }, [domingo])

  const navigateWeek = (direction: 'prev' | 'next') => {
    const d = new Date(domingo)
    d.setDate(d.getDate() + (direction === 'next' ? 7 : -7))
    setDomingo(d)
  }

  const goToToday = () => {
    setDomingo(proximoDomingo(new Date()))
  }

  const finSemana = new Date(domingo)
  finSemana.setDate(domingo.getDate() + 6)

  return (
    <div className="bg-white rounded-lg shadow-sm border p-4 lg:p-6 w-full h-full">
      <h3 className="title-playfair-small mb-6 text-center text-slate-700">
        Contemplaciones según el Calendario Litúrgico
      </h3>

      {/* Navegación por semanas */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          onClick={() => navigateWeek('prev')}
          className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-800 transition-colors"
          title="Semana anterior"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center flex-1">
          <p className="text-sm font-semibold text-slate-700 mb-1">
            {domingo.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}
            {' - '}
            {finSemana.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <button
            onClick={goToToday}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            Ir a hoy
          </button>
        </div>

        <button
          onClick={() => navigateWeek('next')}
          className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-800 transition-colors"
          title="Semana siguiente"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {error ? (
        <div className="text-center py-12">
          <CalendarIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-sm text-gray-600 mb-2 font-medium">{error}</p>
          <button
            onClick={() => setDomingo(new Date(domingo))}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            Reintentar
          </button>
        </div>
      ) : loading || !semana ? (
        <div className="text-center py-12">
          <CalendarIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-sm text-gray-600">Cargando información litúrgica...</p>
        </div>
      ) : (
        <div>
          {/* Tiempo litúrgico y ciclo */}
          <div className="mb-6 flex items-center justify-center gap-2">
            <div className={`px-3 py-1 rounded-md border ${seasonColors[semana.tiempo_liturgico] ?? seasonColors['Tiempo Ordinario']}`}>
              <span className="text-xs font-semibold">{semana.tiempo_liturgico}</span>
            </div>
            <div className="px-3 py-1 rounded-md border bg-slate-100 text-slate-700 border-slate-300">
              <span className="text-xs font-semibold">Ciclo {semana.ciclo}</span>
            </div>
          </div>

          {/* Contemplaciones de la semana */}
          <div className="border-t pt-6">
            {semana.contemplaciones.length > 0 ? (
              <div>
                <h4 className="text-base font-semibold text-slate-700 mb-4 flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  Contemplaciones de la semana ({semana.contemplaciones.length})
                </h4>
                <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                  {semana.contemplaciones.map((cont) => (
                    <div
                      key={cont.id}
                      className="p-4 bg-slate-50 rounded-lg border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all"
                    >
                      <h5 className="text-sm font-semibold text-slate-800 mb-2">
                        {cont.titulo ?? `Contemplación ${cont.id}`}
                      </h5>
                      <p className="text-xs text-slate-500 mb-2 font-medium">{formatearDia(cont.fecha)}</p>
                      {cont.resumen && (
                        <p className="text-xs text-slate-600 mb-3 line-clamp-3">{cont.resumen}</p>
                      )}
                      <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
                        {cont.lecturas && (
                          <span className="text-xs text-slate-500 italic flex items-center gap-1">
                            <BookOpen className="w-3 h-3" />
                            {Array.isArray(cont.lecturas) ? cont.lecturas.join('; ') : cont.lecturas}
                          </span>
                        )}
                        {cont.link && (
                          <a
                            href={cont.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-semibold whitespace-nowrap"
                          >
                            Leer contemplación
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-sm text-gray-600 mb-2 font-medium">
                  No hay contemplaciones para esta semana
                </p>
                <p className="text-xs text-gray-500">
                  Navega a otra semana para ver más contenido
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

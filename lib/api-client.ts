export interface ChatResponse {
  thread_id: string
  assistant_message: string
  citations: Citation[]
}

export interface Citation {
  file_id: string
  file_name: string
  quote: string
  text: string
  download_link: string
}

export interface SearchResponse {
  success: boolean
  total: number
  carpeta_buscada?: string
  archivos: DriveFile[]
}

export interface DriveFile {
  id: string
  name: string
  view_link: string
  download_link: string
  mime_type: string
  size: string
  modified_time: string
}

export interface HealthResponse {
  status: string
  openai_enabled: boolean
  drive_enabled: boolean
  assistant_id: string
  references_loaded: number
}

export interface ContemplacionCalendario {
  id: number
  titulo?: string
  resumen?: string
  lecturas?: string[] | string
  link?: string
  ciclo?: string
  tiempo_liturgico?: string
  dominical?: boolean
  fuente?: string
  celebracion_clave?: string
  fecha: string // día del calendario (AAAA-MM-DD) al que corresponde
  fecha_original?: string // fecha en que se escribió la contemplación
}

export type TiempoLiturgico =
  | 'Adviento'
  | 'Navidad'
  | 'Cuaresma'
  | 'Triduo Pascual'
  | 'Pascua'
  | 'Tiempo Ordinario'

export interface CalendarioSemanaResponse {
  desde: string // domingo (AAAA-MM-DD)
  hasta: string // sábado (AAAA-MM-DD)
  tiempo_liturgico: TiempoLiturgico
  ciclo: 'A' | 'B' | 'C'
  dias: { fecha: string; lectura?: string; fiesta?: string; contemplaciones: number[] }[]
  contemplaciones: ContemplacionCalendario[]
  datos_disponibles: { desde: string | null; hasta: string | null }
}

class DiegoFaresAPI {
  private baseURL: string
  private currentThreadId: string | null = null

  constructor(baseURL = process.env.NEXT_PUBLIC_API_BASE_URL!) {
    this.baseURL = baseURL
  }

  async chat(message: string): Promise<ChatResponse> {
    const response = await fetch(`${this.baseURL}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        thread_id: this.currentThreadId
      })
    })

    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${await response.text()}`)
    }

    const result = await response.json()
    this.currentThreadId = result.thread_id // Save for next messages
    return result
  }

  async searchDrive(query: string, carpeta?: string): Promise<SearchResponse> {
    const body: { query: string; carpeta?: string } = { query }
    if (carpeta) body.carpeta = carpeta

    const response = await fetch(`${this.baseURL}/search-drive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })

    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${await response.text()}`)
    }

    return await response.json()
  }

  async health(): Promise<HealthResponse> {
    const response = await fetch(`${this.baseURL}/health`)
    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${await response.text()}`)
    }
    return await response.json()
  }

  /** Contemplaciones de la semana (domingo a sábado) que contiene `fecha` (AAAA-MM-DD). */
  async calendarioSemana(fecha: string): Promise<CalendarioSemanaResponse> {
    const response = await fetch(`${this.baseURL}/calendario/semana?fecha=${encodeURIComponent(fecha)}`)
    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${await response.text()}`)
    }
    return await response.json()
  }

  newConversation() {
    this.currentThreadId = null
  }

  getCurrentThreadId() {
    return this.currentThreadId
  }
}

// Export singleton instance
export const apiClient = new DiegoFaresAPI()
'use client'

import { useState, useEffect } from 'react'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

interface Element {
  id: number
  elementType: string
  positionX: number
  positionY: number
  width: number
  height: number
  content: string
  description: string
  orderIndex: number
  excluded: boolean
}

interface Page {
  id: number
  pageNumber: number
  imagePath: string
  elements: Element[]
}

interface FileData {
  id: number
  originalName: string
  fileType: string
  totalPages: number
  processed: boolean
  pages: Page[]
}

interface FileDetailsProps {
  fileId: number
}

export default function FileDetails({ fileId }: FileDetailsProps) {
  const [file, setFile] = useState<FileData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFileDetails()
  }, [fileId])

  const fetchFileDetails = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`${API_URL}/api/files/${fileId}`)
      setFile(response.data)
    } catch (error) {
      console.error('Error fetching file details:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleElementExclusion = async (elementId: number, currentlyExcluded: boolean) => {
    try {
      const endpoint = currentlyExcluded ? 'include' : 'exclude'
      await axios.put(`${API_URL}/api/elements/${elementId}/${endpoint}`)
      fetchFileDetails()
    } catch (error) {
      console.error('Error toggling element:', error)
      alert('Error actualizando elemento')
    }
  }

  const deleteElement = async (elementId: number) => {
    if (!confirm('¿Eliminar este elemento permanentemente?')) return

    try {
      await axios.delete(`${API_URL}/api/elements/${elementId}`)
      fetchFileDetails()
    } catch (error) {
      console.error('Error deleting element:', error)
      alert('Error eliminando elemento')
    }
  }

  const getElementIcon = (type: string) => {
    const icons: { [key: string]: JSX.Element } = {
      paragraph: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
        </svg>
      ),
      heading: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
        </svg>
      ),
      image: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      table: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      ),
      list: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
        </svg>
      )
    }
    return icons[type] || icons.paragraph
  }

  const getElementTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      paragraph: 'Párrafo',
      heading: 'Encabezado',
      image: 'Imagen',
      table: 'Tabla',
      list: 'Lista',
      other: 'Otro'
    }
    return labels[type] || type
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8 text-gray-500">Cargando detalles...</div>
      </div>
    )
  }

  if (!file) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8 text-gray-500">Archivo no encontrado</div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="border-b p-6">
        <h2 className="text-2xl font-bold text-gray-900">{file.originalName}</h2>
        <p className="text-sm text-gray-500 mt-1">
          {file.fileType.toUpperCase()} • {file.totalPages} página(s)
          {!file.processed && ' • Procesando...'}
        </p>
      </div>

      {/* Content */}
      <div className="p-6">
        {!file.processed ? (
          <div className="text-center py-12 text-gray-500">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p>Procesando archivo con OpenAI...</p>
            <p className="text-sm mt-2">Esto puede tomar varios minutos</p>
          </div>
        ) : file.pages.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No hay elementos detectados en este archivo
          </div>
        ) : (
          <div className="space-y-8">
            {file.pages.map((page) => (
              <div key={page.id} className="border rounded-lg p-4">
                <h3 className="text-lg font-semibold mb-4 text-gray-900">
                  Página {page.pageNumber}
                  <span className="text-sm font-normal text-gray-500 ml-2">
                    ({page.elements.filter(e => !e.excluded).length} elementos)
                  </span>
                </h3>

                {page.elements.length === 0 ? (
                  <p className="text-gray-500 text-sm">No hay elementos en esta página</p>
                ) : (
                  <div className="space-y-3">
                    {page.elements.map((element) => (
                      <div
                        key={element.id}
                        className={`border rounded-lg p-4 transition-opacity ${
                          element.excluded ? 'opacity-50 bg-gray-50' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="text-blue-600">
                              {getElementIcon(element.elementType)}
                            </div>
                            <span className="font-semibold text-gray-900">
                              {getElementTypeLabel(element.elementType)}
                            </span>
                            {element.excluded && (
                              <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">
                                Excluido
                              </span>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => toggleElementExclusion(element.id, element.excluded)}
                              className={`px-3 py-1 text-xs rounded transition-colors ${
                                element.excluded
                                  ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                  : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                              }`}
                            >
                              {element.excluded ? 'Incluir' : 'Excluir'}
                            </button>
                            <button
                              onClick={() => deleteElement(element.id)}
                              className="px-3 py-1 text-xs bg-red-100 text-red-800 hover:bg-red-200 rounded transition-colors"
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>

                        {element.description && (
                          <p className="text-sm text-gray-600 mb-2 italic">
                            {element.description}
                          </p>
                        )}

                        {element.content && (
                          <div className="bg-gray-50 rounded p-3 text-sm text-gray-800 whitespace-pre-wrap">
                            {element.content}
                          </div>
                        )}

                        <div className="mt-2 text-xs text-gray-400">
                          Posición: ({element.positionX}, {element.positionY}) •
                          Tamaño: {element.width}x{element.height}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

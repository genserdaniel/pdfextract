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
  thumbnailPath: string | null
}

interface Page {
  id: number
  pageNumber: number
  elements: Element[]
}

interface ElementsPanelProps {
  fileId: number | null
}

export default function ElementsPanel({ fileId }: ElementsPanelProps) {
  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (fileId) {
      fetchElements()
      // Auto-refresh cada 5 segundos para ver nuevos elementos mientras se procesa
      const interval = setInterval(() => {
        fetchElements()
      }, 5000)
      return () => clearInterval(interval)
    } else {
      setPages([])
    }
  }, [fileId])

  const fetchElements = async () => {
    if (!fileId) return

    if (pages.length === 0) {
      setLoading(true)
    }

    try {
      const response = await axios.get(`${API_URL}/api/files/${fileId}`)
      setPages(response.data.pages || [])
    } catch (error) {
      console.error('Error fetching elements:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!fileId) {
    return (
      <div className="p-4 text-center text-gray-500 text-sm">
        <p>Selecciona un documento para ver sus elementos</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="p-4 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
        <p className="text-xs text-gray-500 mt-2">Cargando elementos...</p>
      </div>
    )
  }

  const allElements = pages.flatMap(page =>
    page.elements
      .filter(el => !el.excluded)
      .map(el => ({ ...el, pageNumber: page.pageNumber }))
  )

  if (allElements.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500 text-sm">
        <p>No hay elementos detectados</p>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-3">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">
        Elementos Detectados ({allElements.length})
      </h3>

      <div className="space-y-3">
        {allElements.map((element: any) => (
          <div
            key={element.id}
            className="bg-white border border-gray-200 rounded-lg p-3 hover:border-blue-300 transition-colors"
          >
            <div className="flex gap-3">
              {/* Thumbnail a la izquierda */}
              <div className="flex-shrink-0 w-20">
                {element.thumbnailPath ? (
                  <img
                    src={`${API_URL}${element.thumbnailPath}`}
                    alt={`${element.elementType}`}
                    className="w-full h-auto rounded border border-gray-300"
                    onError={(e) => {
                      console.error('Error loading thumbnail:', element.thumbnailPath)
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                ) : (
                  <div className="w-full h-16 bg-gray-100 rounded border border-gray-300 flex items-center justify-center">
                    <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Info a la derecha */}
              <div className="flex-1 min-w-0">
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-sm text-gray-900 capitalize">
                      {element.elementType}
                    </span>
                    <span className="text-gray-500 text-[10px] whitespace-nowrap">
                      Pág. {element.pageNumber}
                    </span>
                  </div>

                  <div className="text-[11px] text-gray-600 space-y-0.5">
                    <div>
                      <span className="font-medium">Pos:</span> ({element.positionX}, {element.positionY})
                    </div>
                    <div>
                      <span className="font-medium">Tamaño:</span> {element.width}×{element.height}px
                    </div>
                  </div>

                  {element.content && element.elementType !== 'image' && (
                    <div className="text-gray-500 text-[10px] mt-1 line-clamp-2">
                      {element.content.substring(0, 50)}...
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

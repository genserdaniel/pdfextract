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
  imagePath: string
  elements: Element[]
}

interface FileData {
  id: number
  originalName: string
  fileType: string
  totalPages: number
  processed: boolean
  processingStatus: string
  pages: Page[]
}

interface DocumentationViewProps {
  fileId: number
  selectedPageId?: number | null
  selectedElement?: number | null
}

export default function DocumentationView({ fileId, selectedPageId, selectedElement }: DocumentationViewProps) {
  const [file, setFile] = useState<FileData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFileDetails()
    // Auto-refresh mientras está procesando
    const interval = setInterval(() => {
      if (file?.processingStatus === 'processing') {
        fetchFileDetails()
      }
    }, 3000)
    return () => clearInterval(interval)
  }, [fileId, file?.processingStatus])

  // Auto-scroll to selected element
  useEffect(() => {
    if (selectedElement) {
      const elementDiv = document.getElementById(`element-${selectedElement}`)
      if (elementDiv) {
        elementDiv.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }
  }, [selectedElement])

  const fetchFileDetails = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/files/${fileId}`)
      setFile(response.data)
      setLoading(false)
    } catch (error) {
      console.error('Error fetching file details:', error)
      setLoading(false)
    }
  }

  const renderElement = (element: Element) => {
    const isHighlighted = selectedElement === element.id
    const highlightClass = isHighlighted ? 'bg-blue-100 border-l-4 border-blue-500 pl-4 -ml-4 py-2 rounded-r transition-all' : ''

    // Mostrar información del layout detection
    return (
      <div key={element.id} className={`my-4 p-4 border rounded ${highlightClass}`} id={`element-${element.id}`}>
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
              #{element.orderIndex}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-semibold text-gray-900 capitalize">
                {element.elementType}
              </span>
              <span className="text-xs text-gray-500">
                ({element.positionX}, {element.positionY}) • {element.width}×{element.height}px
              </span>
            </div>
            {element.description && element.description.trim().length > 0 && (
              <div className="text-sm text-gray-700 whitespace-pre-wrap">
                {element.description}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
        <p className="mt-4 text-gray-600">Cargando documento...</p>
      </div>
    )
  }

  if (!file) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Archivo no encontrado</p>
      </div>
    )
  }

  return (
    <article className="prose prose-lg max-w-none">
      {/* Document Header */}
      <div className="not-prose mb-8 pb-6 border-b-2 border-gray-200">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          {file.originalName.replace(/\.(pdf|png|jpg|jpeg)$/i, '')}
        </h1>
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            {file.fileType.toUpperCase()}
          </span>
          <span className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            {file.totalPages} {file.totalPages === 1 ? 'página' : 'páginas'}
          </span>
          {!file.processed && (
            <span className="flex items-center gap-1 text-blue-600">
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Procesando...
            </span>
          )}
        </div>
      </div>

      {/* Processing State */}
      {!file.processed && (
        <div className="not-prose mb-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <svg className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h3 className="text-lg font-semibold text-blue-900 mb-1">
                Documento en procesamiento
              </h3>
              <p className="text-blue-800 text-sm">
                Estamos analizando el contenido con inteligencia artificial.
                Las páginas aparecerán aquí conforme se vayan procesando.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Pages Content */}
      {file.pages && file.pages.length > 0 ? (
        <div className="space-y-12">
          {file.pages
            .filter(page => !selectedPageId || page.id === selectedPageId)
            .map((page) => (
            <section key={page.id} id={`page-${page.pageNumber}`} className="scroll-mt-20">
              {/* Page Header */}
              {file.totalPages > 1 && (
                <div className="not-prose flex items-center gap-3 mb-6 pb-3 border-b border-gray-300">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                    Página {page.pageNumber}
                  </span>
                </div>
              )}

              {/* Page Elements */}
              {page.elements && page.elements.length > 0 ? (
                <div className="space-y-2">
                  {page.elements
                    .sort((a, b) => a.orderIndex - b.orderIndex)
                    .map(element => renderElement(element))}
                </div>
              ) : (
                <div className="not-prose text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
                  <svg className="w-12 h-12 mx-auto text-gray-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                  </svg>
                  <p className="text-sm">
                    {page.pageNumber > 1 ? 'Página procesándose...' : 'No se detectaron elementos en esta página'}
                  </p>
                </div>
              )}
            </section>
          ))}
        </div>
      ) : (
        <div className="not-prose text-center py-20">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3 mx-auto"></div>
          </div>
          <p className="text-gray-500 mt-6">Esperando que el procesamiento comience...</p>
        </div>
      )}
    </article>
  )
}

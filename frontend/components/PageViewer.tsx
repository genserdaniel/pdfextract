'use client'

import { useState, useEffect, useRef } from 'react'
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
  orderIndex: number
  excluded: boolean
}

interface Page {
  id: number
  pageNumber: number
  imagePath: string
  width: number
  height: number
  elements: Element[]
}

interface PageViewerProps {
  fileId: number | null
  pageId: number | null
  selectedElement?: number | null
  onElementSelect?: (elementId: number | null) => void
}

export default function PageViewer({ fileId, pageId, selectedElement, onElementSelect }: PageViewerProps) {
  const [page, setPage] = useState<Page | null>(null)
  const [loading, setLoading] = useState(false)
  const [imageScale, setImageScale] = useState({ scaleX: 1, scaleY: 1 })
  const imageRef = useRef<HTMLImageElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (fileId && pageId) {
      fetchPageData()
    } else {
      setPage(null)
    }
  }, [fileId, pageId])

  const fetchPageData = async () => {
    if (!fileId || !pageId) return

    setLoading(true)
    try {
      const response = await axios.get(`${API_URL}/api/files/${fileId}`)
      const fileData = response.data
      const pageData = fileData.pages?.find((p: Page) => p.id === pageId)

      if (pageData) {
        setPage(pageData)
      }
    } catch (error) {
      console.error('Error fetching page data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Calculate scale when image loads
  const handleImageLoad = () => {
    if (imageRef.current && page) {
      const renderedWidth = imageRef.current.width
      const renderedHeight = imageRef.current.height
      const originalWidth = page.width || renderedWidth
      const originalHeight = page.height || renderedHeight

      setImageScale({
        scaleX: renderedWidth / originalWidth,
        scaleY: renderedHeight / originalHeight
      })
    }
  }

  // Scroll to element when selected
  const handleElementClick = (elementId: number, element: Element) => {
    const isCurrentlyHighlighted = selectedElement === elementId
    const newValue = isCurrentlyHighlighted ? null : elementId
    if (onElementSelect) {
      onElementSelect(newValue)
    }

    if (!isCurrentlyHighlighted && imageRef.current && containerRef.current) {
      // Calculate scaled position
      const scaledY = element.positionY * imageScale.scaleY
      const scaledHeight = element.height * imageScale.scaleY

      // Get container and image positions
      const containerRect = containerRef.current.getBoundingClientRect()
      const imageRect = imageRef.current.getBoundingClientRect()

      // Calculate scroll position to center the element
      const elementTopRelativeToContainer = imageRect.top - containerRect.top + scaledY
      const scrollTarget = elementTopRelativeToContainer - (containerRect.height / 2) + (scaledHeight / 2)

      // Smooth scroll
      containerRef.current.scrollTo({
        top: containerRef.current.scrollTop + scrollTarget,
        behavior: 'smooth'
      })
    }
  }

  if (!fileId || !pageId) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <svg
            className="mx-auto h-16 w-16 text-gray-300"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="mt-2 text-sm text-gray-500">Selecciona una página para visualizar</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando página...</p>
        </div>
      </div>
    )
  }

  if (!page) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <p className="text-gray-600">Página no encontrada</p>
      </div>
    )
  }

  const allElements = page.elements || []

  return (
    <div ref={containerRef} className="h-full bg-gray-100 overflow-auto p-6">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-4">
          <div className="relative inline-block">
            {/* Page Image */}
            <img
              ref={imageRef}
              src={`${API_URL}${page.imagePath}`}
              alt={`Página ${page.pageNumber}`}
              className="w-full h-auto"
              onLoad={handleImageLoad}
            />

            {/* All Element Overlays */}
            {allElements.map((element) => {
              const scaledX = element.positionX * imageScale.scaleX
              const scaledY = element.positionY * imageScale.scaleY
              const scaledWidth = element.width * imageScale.scaleX
              const scaledHeight = element.height * imageScale.scaleY
              const isHighlighted = selectedElement === element.id

              return (
                <div
                  key={element.id}
                  onClick={() => handleElementClick(element.id, element)}
                  style={{
                    position: 'absolute',
                    left: `${scaledX}px`,
                    top: `${scaledY}px`,
                    width: `${scaledWidth}px`,
                    height: `${scaledHeight}px`,
                    border: isHighlighted ? '3px solid #3b82f6' : '2px solid #60a5fa',
                    backgroundColor: isHighlighted ? 'rgba(59, 130, 246, 0.2)' : 'rgba(96, 165, 250, 0.1)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    pointerEvents: 'auto',
                    boxShadow: isHighlighted ? '0 0 0 3px rgba(59, 130, 246, 0.3)' : 'none'
                  }}
                >
                  {/* Element Label */}
                  {isHighlighted && (
                    <>
                      <div
                        className="absolute -top-7 left-0 px-2 py-1 rounded text-xs font-semibold whitespace-nowrap"
                        style={{
                          backgroundColor: '#3b82f6',
                          color: 'white',
                          zIndex: 10,
                          boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                        }}
                      >
                        {element.elementType} #{element.orderIndex}
                      </div>

                      {/* Corner Position Indicator */}
                      <div
                        className="absolute -bottom-7 right-0 px-2 py-1 rounded text-[10px] font-mono bg-gray-800 text-white whitespace-nowrap"
                        style={{ zIndex: 10, boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}
                      >
                        ({element.positionX}, {element.positionY}) • {element.width}×{element.height}px
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>

          {/* Elements Legend */}
          <div className="mt-6 border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              Elementos Detectados ({allElements.length})
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {allElements
                .sort((a, b) => a.orderIndex - b.orderIndex)
                .map((element) => {
                  const isHighlighted = selectedElement === element.id

                  return (
                    <div
                      key={element.id}
                      onClick={() => handleElementClick(element.id, element)}
                      className={`flex items-center gap-2 p-2 rounded border cursor-pointer transition-all ${
                        isHighlighted
                          ? 'border-blue-500 bg-blue-50 shadow-md scale-105'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }`}
                    >
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0 transition-all"
                        style={{
                          backgroundColor: isHighlighted ? '#3b82f6' : '#60a5fa',
                          boxShadow: isHighlighted ? '0 0 0 3px rgba(59, 130, 246, 0.3)' : 'none'
                        }}
                      ></div>
                      <div className="flex-1 min-w-0">
                        <div className={`text-xs font-medium capitalize truncate ${
                          isHighlighted ? 'text-blue-900' : 'text-gray-900'
                        }`}>
                          {element.elementType}
                        </div>
                        <div className={`text-[10px] ${
                          isHighlighted ? 'text-blue-700' : 'text-gray-500'
                        }`}>
                          #{element.orderIndex} • ({element.positionX}, {element.positionY})
                        </div>
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

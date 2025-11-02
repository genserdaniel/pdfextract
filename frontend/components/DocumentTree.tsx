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
  thumbnailPath: string | null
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
  processingStatus: string
  thumbnailPath: string
  pages: Page[]
}

interface Progress {
  stage: string
  progress: number
  currentPage: number
  totalPages: number
  message: string
}

interface DocumentTreeProps {
  refreshTrigger: number
  selectedFileId: number | null
  selectedPageId: number | null
  onFileSelect: (fileId: number) => void
  onPageSelect: (fileId: number, pageId: number) => void
}

export default function DocumentTree({ refreshTrigger, selectedFileId, selectedPageId, onFileSelect, onPageSelect }: DocumentTreeProps) {
  const [files, setFiles] = useState<FileData[]>([])
  const [expandedFiles, setExpandedFiles] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)
  const [fileProgress, setFileProgress] = useState<Record<number, Progress>>({})

  useEffect(() => {
    fetchFiles()
  }, [refreshTrigger])

  // Auto-expandir el archivo seleccionado
  useEffect(() => {
    if (selectedFileId && !expandedFiles.has(selectedFileId)) {
      setExpandedFiles(new Set([...expandedFiles, selectedFileId]))
    }
  }, [selectedFileId])

  useEffect(() => {
    // Auto-refresh cada 5 segundos
    const interval = setInterval(() => {
      fetchFiles()
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchFiles = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/files`)

      // Eliminar duplicados basándose en el ID
      const uniqueFiles = response.data.reduce((acc: FileData[], file: FileData) => {
        if (!acc.find(f => f.id === file.id)) {
          acc.push(file)
        }
        return acc
      }, [])

      // Preservar las páginas ya cargadas para archivos expandidos
      setFiles(prevFiles => {
        return uniqueFiles.map(newFile => {
          const existingFile = prevFiles.find(f => f.id === newFile.id)

          // Auto-expandir cuando un archivo termina de procesarse
          if (existingFile && !existingFile.processed && newFile.processed) {
            setExpandedFiles(prev => new Set([...prev, newFile.id]))
            // Cargar las páginas inmediatamente
            toggleFile(newFile.id)
          }

          // Si el archivo ya existe y tiene páginas cargadas, preservarlas
          if (existingFile && existingFile.pages && existingFile.pages.length > 0) {
            return { ...newFile, pages: existingFile.pages }
          }
          return newFile
        })
      })

      setLoading(false)

      // Fetch progress for files that are processing
      uniqueFiles.forEach(async (file) => {
        if (!file.processed) {
          try {
            const progressRes = await axios.get(`${API_URL}/api/progress/${file.id}`)
            setFileProgress(prev => ({ ...prev, [file.id]: progressRes.data }))
          } catch (error) {
            console.error(`Error fetching progress for file ${file.id}:`, error)
          }
        }
      })
    } catch (error) {
      console.error('Error fetching files:', error)
      setLoading(false)
    }
  }

  const toggleFile = async (fileId: number) => {
    const newExpanded = new Set(expandedFiles)
    if (newExpanded.has(fileId)) {
      newExpanded.delete(fileId)
    } else {
      newExpanded.add(fileId)
      // Fetch full file details with pages when expanding
      try {
        const response = await axios.get(`${API_URL}/api/files/${fileId}`)
        const fileData = response.data

        // Update the file in the list with full page data
        setFiles(prevFiles =>
          prevFiles.map(f =>
            f.id === fileId ? { ...f, pages: fileData.pages || [] } : f
          )
        )
      } catch (error) {
        console.error(`Error fetching file ${fileId} details:`, error)
      }
    }
    setExpandedFiles(newExpanded)
  }

  const deleteFile = async (fileId: number, fileName: string) => {
    if (!confirm(`¿Estás seguro de eliminar "${fileName}"?`)) {
      return
    }

    try {
      await axios.delete(`${API_URL}/api/files/${fileId}`)
      // Refrescar la lista
      fetchFiles()
      // Si el archivo eliminado estaba seleccionado, deseleccionarlo
      if (selectedFileId === fileId) {
        onFileSelect(0)
      }
    } catch (error) {
      console.error('Error deleting file:', error)
      alert('Error al eliminar el archivo')
    }
  }

  const moveFile = async (fileId: number, direction: 'up' | 'down') => {
    const currentIndex = files.findIndex(f => f.id === fileId)
    if (currentIndex === -1) return

    if (direction === 'up' && currentIndex === 0) return
    if (direction === 'down' && currentIndex === files.length - 1) return

    const newFiles = [...files]
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1

    // Swap
    ;[newFiles[currentIndex], newFiles[targetIndex]] = [newFiles[targetIndex], newFiles[currentIndex]]

    // Update local state immediately for responsiveness
    setFiles(newFiles)

    // Send new order to server
    try {
      const fileIds = newFiles.map(f => f.id)
      await axios.put(`${API_URL}/api/files/reorder`, { fileIds })
    } catch (error) {
      console.error('Error reordering files:', error)
      // Revert on error
      fetchFiles()
    }
  }

  if (loading) {
    return (
      <div className="p-4 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
        <p className="text-xs text-gray-500 mt-2">Cargando...</p>
      </div>
    )
  }

  return (
    <div className="p-4">
      <h2 className="text-sm font-semibold text-gray-700 mb-3">Documentos</h2>

      <div className="space-y-1">
        {files.map((file, fileIndex) => {
          const isExpanded = expandedFiles.has(file.id)
          const isSelected = selectedFileId === file.id
          const progress = fileProgress[file.id]

          return (
            <div key={`file-${file.id}-${fileIndex}`} className="space-y-1">
              {/* File Level */}
              <div
                className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
                  isSelected ? 'bg-blue-50 border-l-4 border-blue-500' : 'hover:bg-gray-50'
                }`}
              >
                <button
                  onClick={() => toggleFile(file.id)}
                  className="flex-shrink-0 w-5 h-5 flex items-center justify-center hover:bg-gray-200 rounded"
                >
                  <svg
                    className={`w-4 h-4 text-gray-600 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                <div
                  onClick={() => onFileSelect(file.id)}
                  className="flex-1 flex items-center gap-2 min-w-0"
                >
                  <svg className="w-5 h-5 flex-shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">
                      {file.originalName.replace(/\.(pdf|png|jpg|jpeg)$/i, '')}
                    </div>
                    <div className="text-xs text-gray-500">
                      {file.totalPages} página{file.totalPages !== 1 ? 's' : ''}
                    </div>
                    {/* Progress Bar */}
                    {!file.processed && progress && (
                      <div className="mt-2">
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div
                            className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                            style={{ width: `${progress.progress}%` }}
                          ></div>
                        </div>
                        <div className="text-[10px] text-blue-600 mt-0.5">
                          {progress.message || `${progress.currentPage}/${progress.totalPages} páginas`}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Move Up/Down Buttons */}
                <div className="flex gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      moveFile(file.id, 'up')
                    }}
                    disabled={fileIndex === 0}
                    className="flex-shrink-0 p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Mover arriba"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      moveFile(file.id, 'down')
                    }}
                    disabled={fileIndex === files.length - 1}
                    className="flex-shrink-0 p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Mover abajo"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                </div>

                {/* Delete Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteFile(file.id, file.originalName)
                  }}
                  className="flex-shrink-0 p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                  title="Eliminar documento"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>

              {/* Pages */}
              {isExpanded && file.pages && file.pages.length > 0 && (
                <div className="ml-7 space-y-1">
                  {file.pages.map((page, pageIndex) => {
                    const isPageSelected = selectedPageId === page.id
                    const pageElements = page.elements?.filter(el => !el.excluded) || []

                    return (
                      <div
                        key={`page-${file.id}-${page.id}-${pageIndex}`}
                        onClick={() => onPageSelect(file.id, page.id)}
                        className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
                          isPageSelected ? 'bg-blue-50 border-l-2 border-blue-500' : 'hover:bg-gray-50'
                        }`}
                      >
                        {/* Page Thumbnail */}
                        <div className="flex-shrink-0 w-12 h-16 bg-gray-100 rounded border border-gray-300 overflow-hidden">
                          <img
                            src={`${API_URL}${page.imagePath}`}
                            alt={`Página ${page.pageNumber}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        </div>

                        {/* Page Info */}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900">
                            Página {page.pageNumber}
                          </div>
                          <div className="text-xs text-gray-500">
                            {pageElements.length} elemento{pageElements.length !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

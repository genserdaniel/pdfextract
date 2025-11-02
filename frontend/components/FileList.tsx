'use client'

import { useState, useEffect } from 'react'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

interface Progress {
  stage: string
  progress: number
  currentPage: number
  totalPages: number
  message: string
}

interface File {
  id: number
  filename: string
  originalName: string
  fileType: string
  thumbnailPath: string | null
  totalPages: number
  processed: boolean
  processingStatus: string
  createdAt: string
  progress?: Progress
}

interface FileListProps {
  refreshTrigger: number
  onFileSelect: (fileId: number) => void
  selectedFileId: number | null
}

export default function FileList({ refreshTrigger, onFileSelect, selectedFileId }: FileListProps) {
  const [files, setFiles] = useState<File[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFiles()
    // Refrescar cada 5 segundos para ver progreso
    const interval = setInterval(fetchFiles, 5000)
    return () => clearInterval(interval)
  }, [refreshTrigger])

  const fetchFiles = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/files`)
      setFiles(response.data)
    } catch (error) {
      console.error('Error fetching files:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (fileId: number, e: React.MouseEvent) => {
    e.stopPropagation()

    if (!confirm('¿Estás seguro de eliminar este archivo?')) return

    try {
      await axios.delete(`${API_URL}/api/files/${fileId}`)
      fetchFiles()
      if (selectedFileId === fileId) {
        onFileSelect(0)
      }
    } catch (error) {
      console.error('Error deleting file:', error)
      alert('Error eliminando archivo')
    }
  }

  const getStatusBadge = (status: string) => {
    const badges: { [key: string]: { text: string; class: string } } = {
      pending: { text: 'Pendiente', class: 'bg-yellow-100 text-yellow-800' },
      processing: { text: 'Procesando', class: 'bg-blue-100 text-blue-800' },
      completed: { text: 'Completado', class: 'bg-green-100 text-green-800' },
      error: { text: 'Error', class: 'bg-red-100 text-red-800' }
    }
    const badge = badges[status] || badges.pending
    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded ${badge.class}`}>
        {badge.text}
      </span>
    )
  }

  if (loading) {
    return (
      <div>
        <h2 className="text-lg font-semibold mb-4 text-gray-700">Documentos</h2>
        <div className="text-center py-8 text-gray-500 text-sm">Cargando...</div>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4 text-gray-700">
        Documentos
        {files.length > 0 && <span className="ml-2 text-sm font-normal text-gray-500">({files.length})</span>}
      </h2>

      {files.length === 0 ? (
        <div className="text-center py-12">
          <svg className="w-16 h-16 mx-auto text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          <p className="text-gray-500 text-sm">
            Sin documentos aún
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {files.map((file, index) => (
            <div
              key={`${file.id}-${file.createdAt}-${index}`}
              onClick={() => onFileSelect(file.id)}
              className={`rounded-lg p-3 cursor-pointer transition-all ${
                selectedFileId === file.id
                  ? 'bg-blue-100 border-l-4 border-blue-600'
                  : 'hover:bg-gray-100 border-l-4 border-transparent'
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Thumbnail */}
                <div className="flex-shrink-0 w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                  {file.thumbnailPath ? (
                    <img
                      src={`${API_URL}${file.thumbnailPath.replace('backend', '')}`}
                      alt={file.originalName}
                      className="w-full h-full object-cover rounded"
                    />
                  ) : (
                    <svg
                      className="w-6 h-6 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {file.originalName}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {file.fileType.toUpperCase()} • {file.totalPages} página(s)
                  </p>
                  <div className="mt-2">
                    {getStatusBadge(file.processingStatus)}
                  </div>

                  {/* Progress Bar */}
                  {file.processingStatus === 'processing' && file.progress && (
                    <div className="mt-2">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${file.progress.progress}%` }}
                        />
                      </div>
                      {file.progress.message && (
                        <p className="text-xs text-gray-600 mt-1">
                          {file.progress.message}
                        </p>
                      )}
                      {file.progress.currentPage > 0 && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          Página {file.progress.currentPage} de {file.progress.totalPages}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Delete Button */}
                <button
                  onClick={(e) => handleDelete(file.id, e)}
                  className="flex-shrink-0 text-gray-400 hover:text-red-600 transition-colors"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

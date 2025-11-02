'use client'

import { useState, useEffect } from 'react'
import FileUpload from '@/components/FileUpload'
import DocumentTree from '@/components/DocumentTree'
import DocumentationView from '@/components/DocumentationView'
import PageViewer from '@/components/PageViewer'
import ExportButton from '@/components/ExportButton'

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<number | null>(null)
  const [selectedPage, setSelectedPage] = useState<number | null>(null)
  const [selectedElement, setSelectedElement] = useState<number | null>(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)

  const handleFileUploaded = (fileId?: number) => {
    setRefreshTrigger(prev => prev + 1)
    setUploadDialogOpen(false)

    // Auto-seleccionar el archivo recién subido
    if (fileId) {
      setTimeout(() => {
        setSelectedFile(fileId)
      }, 500)
    }
  }

  const handleFileSelect = (fileId: number) => {
    setSelectedFile(fileId)
    setSelectedPage(null) // Reset page selection when changing files
  }

  const handlePageSelect = (fileId: number, pageId: number) => {
    setSelectedFile(fileId)
    setSelectedPage(pageId)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Fixed Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Documentación Generada
                </h1>
                <p className="text-sm text-gray-500">Sistema de análisis de documentos con IA</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setUploadDialogOpen(!uploadDialogOpen)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Subir Archivo
              </button>
              <ExportButton />
            </div>
          </div>
        </div>

        {/* Upload Dialog */}
        {uploadDialogOpen && (
          <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
            <FileUpload onFileUploaded={handleFileUploaded} />
          </div>
        )}
      </header>

      {/* Main Layout - 3 Columns */}
      <div className="flex-1 flex overflow-hidden">
        {/* Column A: Document Tree Navigation with Page Thumbnails */}
        <aside className="w-80 bg-white border-r border-gray-200 overflow-y-auto flex-shrink-0">
          <DocumentTree
            refreshTrigger={refreshTrigger}
            selectedFileId={selectedFile}
            selectedPageId={selectedPage}
            onFileSelect={handleFileSelect}
            onPageSelect={handlePageSelect}
          />
        </aside>

        {/* Column B: Page Viewer with Element Overlays */}
        <section className="w-[45%] border-r border-gray-200 overflow-y-auto flex-shrink-0">
          {selectedPage ? (
            <PageViewer
              fileId={selectedFile}
              pageId={selectedPage}
              selectedElement={selectedElement}
              onElementSelect={setSelectedElement}
            />
          ) : (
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
                <h3 className="mt-4 text-lg font-semibold text-gray-900">
                  Vista de Página
                </h3>
                <p className="mt-2 text-sm text-gray-600 max-w-sm mx-auto">
                  Selecciona una página del árbol de navegación para ver la imagen con los elementos detectados
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Column C: Clean Text Content */}
        <main className="flex-1 overflow-y-auto bg-gray-50">
          <div className="max-w-3xl mx-auto px-8 py-8">
            {selectedFile ? (
              <DocumentationView
                fileId={selectedFile}
                selectedPageId={selectedPage}
                selectedElement={selectedElement}
                key={selectedFile}
              />
            ) : (
              <div className="text-center py-20">
                <svg
                  className="mx-auto h-24 w-24 text-gray-300"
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
                <h3 className="mt-4 text-xl font-semibold text-gray-900">
                  Bienvenido a tu Documentación
                </h3>
                <p className="mt-2 text-gray-600 max-w-md mx-auto">
                  Sube archivos PDF o imágenes para generar automáticamente un sitio de documentación con IA.
                  Los archivos aparecerán en el árbol de navegación.
                </p>
                <button
                  onClick={() => setUploadDialogOpen(true)}
                  className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  Subir Primer Documento
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

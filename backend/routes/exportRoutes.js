const express = require('express');
const router = express.Router();
const path = require('path');
const exportService = require('../services/exportService');

/**
 * POST /api/export
 * Exporta todos los archivos a un documento Word
 */
router.post('/', async (req, res) => {
  try {
    const result = await exportService.exportToDocx();

    res.json({
      message: 'Informe generado exitosamente',
      filename: result.filename,
      totalFiles: result.totalFiles,
      downloadUrl: `/api/export/download/${result.filename}`
    });
  } catch (error) {
    console.error('Error exportando:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/export/download/:filename
 * Descarga un archivo exportado
 */
router.get('/download/:filename', async (req, res) => {
  try {
    const filename = req.params.filename;
    const filepath = path.join(__dirname, '../uploads/exports', filename);

    res.download(filepath, filename, (error) => {
      if (error) {
        console.error('Error descargando archivo:', error);
        if (!res.headersSent) {
          res.status(404).json({ error: 'Archivo no encontrado' });
        }
      }
    });
  } catch (error) {
    console.error('Error en descarga:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

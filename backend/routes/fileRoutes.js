const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { File, Page, Element, Progress } = require('../models');
const pdfService = require('../services/pdfService');
const openaiService = require('../services/openaiService');
const exportService = require('../services/exportService');

// Configurar multer para subida de archivos
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    await fs.mkdir(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|png|jpg|jpeg/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos PDF o imágenes (PNG, JPG)'));
    }
  }
});

/**
 * POST /api/files/upload
 * Sube uno o múltiples archivos
 */
router.post('/upload', upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No se subieron archivos' });
    }

    const uploadedFiles = [];

    for (const file of req.files) {
      const fileType = file.mimetype === 'application/pdf' ? 'pdf' : 'image';

      // Crear registro en DB
      const dbFile = await File.create({
        filename: file.filename,
        originalName: file.originalname,
        fileType: fileType,
        filePath: file.path,
        processingStatus: 'pending'
      });

      uploadedFiles.push(dbFile);

      // Procesar archivo en segundo plano
      processFileAsync(dbFile.id, file.path, fileType);
    }

    res.json({
      message: 'Archivos subidos exitosamente',
      files: uploadedFiles
    });
  } catch (error) {
    console.error('Error en upload:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Actualiza el progreso de un archivo
 */
async function updateProgress(fileId, stage, progress, currentPage, totalPages, message) {
  try {
    await Progress.upsert({
      fileId,
      stage,
      progress: Math.min(100, Math.max(0, progress)),
      currentPage: currentPage || 0,
      totalPages: totalPages || 0,
      message: message || ''
    });
  } catch (error) {
    console.error('Error actualizando progreso:', error);
  }
}

/**
 * Procesa un archivo de forma asíncrona
 */
async function processFileAsync(fileId, filePath, fileType) {
  try {
    // Actualizar estado
    await File.update(
      { processingStatus: 'processing' },
      { where: { id: fileId } }
    );

    // Crear registro de progreso inicial
    await updateProgress(fileId, 'converting', 5, 0, 0, 'Convirtiendo archivo...');

    let result;

    if (fileType === 'pdf') {
      result = await pdfService.convertPdfToImages(filePath, path.dirname(filePath));
    } else {
      result = await pdfService.processImage(filePath);
    }

    await updateProgress(fileId, 'converting', 15, 0, result.pageCount, 'Generando thumbnail...');

    // Generar thumbnail (usar la primera imagen)
    if (result.images.length > 0) {
      const thumbnailPath = path.join(
        __dirname,
        '../thumbnails',
        `thumb-${path.basename(filePath)}.png`
      );
      await pdfService.generateThumbnail(result.images[0].path, thumbnailPath);

      await File.update(
        { thumbnailPath },
        { where: { id: fileId } }
      );
    }

    // Actualizar total de páginas
    await File.update(
      { totalPages: result.pageCount },
      { where: { id: fileId } }
    );

    await updateProgress(fileId, 'detecting', 20, 0, result.pageCount, 'Iniciando análisis...');

    // Crear registros de páginas
    for (let i = 0; i < result.images.length; i++) {
      const image = result.images[i];
      const pageProgress = 20 + ((i / result.images.length) * 80);

      await updateProgress(
        fileId,
        'detecting',
        pageProgress,
        i + 1,
        result.pageCount,
        `Procesando página ${i + 1} de ${result.pageCount}...`
      );

      const page = await Page.create({
        fileId: fileId,
        pageNumber: image.pageNumber,
        imagePath: image.path,
        width: image.width,
        height: image.height
      });

      // Procesar página con OpenAI
      try {
        const elements = await openaiService.processPage(image.path, (progressData) => {
          // Callback de progreso de OpenAI
          const subProgress = pageProgress + ((progressData.progress / 100) * (80 / result.images.length));
          updateProgress(
            fileId,
            progressData.stage === 'detecting' ? 'detecting' : 'extracting',
            subProgress,
            i + 1,
            result.pageCount,
            `Página ${i + 1}: ${progressData.stage === 'detecting' ? 'Detectando elementos' : 'Extrayendo contenido'}...`
          );
        }, fileId, image.pageNumber);

        // Guardar elementos en DB
        for (const element of elements) {
          await Element.create({
            pageId: page.id,
            ...element
          });
        }

        await Page.update(
          { analyzed: true },
          { where: { id: page.id } }
        );
      } catch (error) {
        console.error(`Error procesando página ${image.pageNumber}:`, error);
      }
    }

    // Marcar como completado
    await File.update(
      { processed: true, processingStatus: 'completed' },
      { where: { id: fileId } }
    );

    await updateProgress(fileId, 'complete', 100, result.pageCount, result.pageCount, 'Procesamiento completado');

    console.log(`✅ Archivo ${fileId} procesado exitosamente`);
  } catch (error) {
    console.error(`Error procesando archivo ${fileId}:`, error);
    await File.update(
      {
        processingStatus: 'error',
        errorMessage: error.message
      },
      { where: { id: fileId } }
    );
    await updateProgress(fileId, 'error', 0, 0, 0, `Error: ${error.message}`);
  }
}

/**
 * GET /api/files
 * Lista todos los archivos
 */
router.get('/', async (req, res) => {
  try {
    const files = await File.findAll({
      order: [['displayOrder', 'ASC'], ['createdAt', 'DESC']],
      attributes: [
        'id',
        'filename',
        'originalName',
        'fileType',
        'thumbnailPath',
        'totalPages',
        'processed',
        'processingStatus',
        'displayOrder',
        'createdAt'
      ],
      include: [{
        model: Progress,
        as: 'progress',
        required: false
      }]
    });

    res.json(files);
  } catch (error) {
    console.error('Error obteniendo archivos:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/files/:id
 * Obtiene detalle de un archivo con sus elementos
 */
router.get('/:id', async (req, res) => {
  try {
    const file = await File.findByPk(req.params.id, {
      include: [{
        model: Page,
        as: 'pages',
        include: [{
          model: Element,
          as: 'elements',
          order: [['orderIndex', 'ASC']]
        }],
        order: [['pageNumber', 'ASC']]
      }]
    });

    if (!file) {
      return res.status(404).json({ error: 'Archivo no encontrado' });
    }

    // Convert absolute paths to relative paths for web access
    const fileData = file.toJSON();
    if (fileData.pages) {
      fileData.pages = fileData.pages.map(page => ({
        ...page,
        imagePath: page.imagePath?.replace(/^.*\/uploads\//, '/uploads/')
      }));
    }

    res.json(fileData);
  } catch (error) {
    console.error('Error obteniendo archivo:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/files/:id
 * Elimina un archivo
 */
router.delete('/:id', async (req, res) => {
  try {
    const file = await File.findByPk(req.params.id);

    if (!file) {
      return res.status(404).json({ error: 'Archivo no encontrado' });
    }

    // Eliminar archivos físicos
    try {
      await fs.unlink(file.filePath);
      if (file.thumbnailPath) {
        await fs.unlink(file.thumbnailPath);
      }
    } catch (error) {
      console.error('Error eliminando archivos físicos:', error);
    }

    // Eliminar de DB (cascada eliminará páginas y elementos)
    await file.destroy();

    res.json({ message: 'Archivo eliminado exitosamente' });
  } catch (error) {
    console.error('Error eliminando archivo:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/files/reorder
 * Actualiza el orden de visualización de los archivos
 */
router.put('/reorder', async (req, res) => {
  try {
    const { fileIds } = req.body; // Array de IDs en el nuevo orden

    if (!Array.isArray(fileIds)) {
      return res.status(400).json({ error: 'Se requiere un array de IDs' });
    }

    // Actualizar el displayOrder de cada archivo
    const updates = fileIds.map((fileId, index) =>
      File.update(
        { displayOrder: index },
        { where: { id: fileId } }
      )
    );

    await Promise.all(updates);

    res.json({ message: 'Orden actualizado exitosamente' });
  } catch (error) {
    console.error('Error reordenando archivos:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

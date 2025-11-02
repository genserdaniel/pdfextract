const express = require('express');
const router = express.Router();
const { Progress } = require('../models');

/**
 * GET /api/progress/:fileId
 * Obtiene el progreso de un archivo específico
 */
router.get('/:fileId', async (req, res) => {
  try {
    const progress = await Progress.findOne({
      where: { fileId: req.params.fileId }
    });

    if (!progress) {
      return res.json({
        stage: 'pending',
        progress: 0,
        message: 'Esperando procesamiento'
      });
    }

    res.json(progress);
  } catch (error) {
    console.error('Error obteniendo progreso:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

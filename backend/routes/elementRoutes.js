const express = require('express');
const router = express.Router();
const { Element } = require('../models');

/**
 * PUT /api/elements/:id/exclude
 * Marca un elemento como excluido
 */
router.put('/:id/exclude', async (req, res) => {
  try {
    const element = await Element.findByPk(req.params.id);

    if (!element) {
      return res.status(404).json({ error: 'Elemento no encontrado' });
    }

    element.excluded = true;
    await element.save();

    res.json({
      message: 'Elemento excluido exitosamente',
      element
    });
  } catch (error) {
    console.error('Error excluyendo elemento:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/elements/:id/include
 * Marca un elemento como incluido (revertir exclusión)
 */
router.put('/:id/include', async (req, res) => {
  try {
    const element = await Element.findByPk(req.params.id);

    if (!element) {
      return res.status(404).json({ error: 'Elemento no encontrado' });
    }

    element.excluded = false;
    await element.save();

    res.json({
      message: 'Elemento incluido exitosamente',
      element
    });
  } catch (error) {
    console.error('Error incluyendo elemento:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/elements/:id
 * Elimina un elemento permanentemente
 */
router.delete('/:id', async (req, res) => {
  try {
    const element = await Element.findByPk(req.params.id);

    if (!element) {
      return res.status(404).json({ error: 'Elemento no encontrado' });
    }

    await element.destroy();

    res.json({ message: 'Elemento eliminado exitosamente' });
  } catch (error) {
    console.error('Error eliminando elemento:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

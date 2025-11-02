const fs = require('fs').promises;
const path = require('path');
const { PDFDocument } = require('pdf-lib');
const sharp = require('sharp');
const { exec } = require('child_process');
const { promisify } = require('util');
const execPromise = promisify(exec);

class PDFService {
  constructor() {
    this.uploadsDir = path.join(__dirname, '../uploads');
    this.thumbnailsDir = path.join(__dirname, '../thumbnails');
  }

  /**
   * Convierte un PDF a imágenes (una por página)
   */
  async convertPdfToImages(pdfPath, outputDir) {
    try {
      const pdfBuffer = await fs.readFile(pdfPath);
      const pdfDoc = await PDFDocument.load(pdfBuffer);
      const pageCount = pdfDoc.getPageCount();

      const images = [];
      const baseName = path.basename(pdfPath, '.pdf');

      // Usar pdf-poppler para convertir páginas a imágenes
      // Nota: Requiere tener poppler-utils instalado en el sistema
      const pagesDir = path.join(outputDir, baseName);
      await fs.mkdir(pagesDir, { recursive: true });

      try {
        // Intentar usar pdftoppm (de poppler-utils)
        const outputPrefix = path.join(pagesDir, 'page');
        await execPromise(`pdftoppm -png -r 150 "${pdfPath}" "${outputPrefix}"`);

        // Leer los archivos generados
        const files = await fs.readdir(pagesDir);
        const pngFiles = files.filter(f => f.endsWith('.png')).sort();

        for (let i = 0; i < pngFiles.length; i++) {
          const imagePath = path.join(pagesDir, pngFiles[i]);
          const metadata = await sharp(imagePath).metadata();

          images.push({
            pageNumber: i + 1,
            path: imagePath,
            width: metadata.width,
            height: metadata.height
          });
        }
      } catch (error) {
        console.error('Error usando pdftoppm, intentando método alternativo:', error.message);
        // Si pdftoppm no está disponible, usar un método alternativo más simple
        // Por ahora, creamos una imagen placeholder para cada página
        for (let i = 0; i < pageCount; i++) {
          const imagePath = path.join(pagesDir, `page-${i + 1}.png`);
          // Crear una imagen placeholder
          await sharp({
            create: {
              width: 612,
              height: 792,
              channels: 4,
              background: { r: 255, g: 255, b: 255, alpha: 1 }
            }
          })
          .png()
          .toFile(imagePath);

          images.push({
            pageNumber: i + 1,
            path: imagePath,
            width: 612,
            height: 792
          });
        }
      }

      return {
        pageCount,
        images
      };
    } catch (error) {
      console.error('Error convirtiendo PDF a imágenes:', error);
      throw error;
    }
  }

  /**
   * Genera un thumbnail para un archivo
   */
  async generateThumbnail(imagePath, outputPath, width = 200) {
    try {
      await sharp(imagePath)
        .resize(width, null, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .png()
        .toFile(outputPath);

      return outputPath;
    } catch (error) {
      console.error('Error generando thumbnail:', error);
      throw error;
    }
  }

  /**
   * Procesa una imagen directamente (no PDF)
   */
  async processImage(imagePath) {
    try {
      const metadata = await sharp(imagePath).metadata();

      return {
        pageCount: 1,
        images: [{
          pageNumber: 1,
          path: imagePath,
          width: metadata.width,
          height: metadata.height
        }]
      };
    } catch (error) {
      console.error('Error procesando imagen:', error);
      throw error;
    }
  }

  /**
   * Extrae una región específica de una imagen
   */
  async extractRegion(imagePath, x, y, width, height, outputPath) {
    try {
      await sharp(imagePath)
        .extract({ left: x, top: y, width, height })
        .toFile(outputPath);

      return outputPath;
    } catch (error) {
      console.error('Error extrayendo región:', error);
      throw error;
    }
  }

  /**
   * Convierte imagen a base64 para enviar a OpenAI
   */
  async imageToBase64(imagePath) {
    try {
      const buffer = await fs.readFile(imagePath);
      return buffer.toString('base64');
    } catch (error) {
      console.error('Error convirtiendo imagen a base64:', error);
      throw error;
    }
  }
}

module.exports = new PDFService();

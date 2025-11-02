const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, ImageRun } = require('docx');
const fs = require('fs').promises;
const path = require('path');
const { File, Page, Element } = require('../models');
const sharp = require('sharp');

class ExportService {
  /**
   * Exporta todos los archivos procesados a un documento Word
   */
  async exportToDocx() {
    try {
      // Obtener todos los archivos con sus páginas y elementos
      const files = await File.findAll({
        where: { processed: true },
        include: [{
          model: Page,
          as: 'pages',
          include: [{
            model: Element,
            as: 'elements',
            // No filtrar por excluded - incluir todos los elementos detectados
            required: false
          }]
        }],
        order: [
          ['displayOrder', 'ASC'],
          ['createdAt', 'ASC'],
          [{ model: Page, as: 'pages' }, 'pageNumber', 'ASC'],
          [{ model: Page, as: 'pages' }, { model: Element, as: 'elements' }, 'orderIndex', 'ASC']
        ]
      });

      if (files.length === 0) {
        throw new Error('No hay archivos procesados para exportar');
      }

      // Crear el documento
      const docSections = [];

      for (const file of files) {
        // Título del archivo
        docSections.push(
          new Paragraph({
            text: file.originalName,
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 400, after: 200 }
          })
        );

        docSections.push(
          new Paragraph({
            text: `Tipo: ${file.fileType.toUpperCase()} | Páginas: ${file.totalPages}`,
            spacing: { after: 200 }
          })
        );

        docSections.push(
          new Paragraph({
            text: '─'.repeat(80),
            spacing: { after: 200 }
          })
        );

        // Procesar cada página
        for (const page of file.pages) {
          if (page.elements && page.elements.length > 0) {
            docSections.push(
              new Paragraph({
                text: `Página ${page.pageNumber}`,
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 300, after: 150 }
              })
            );

            // Procesar elementos de la página
            for (const element of page.elements) {
              const paragraphs = await this.createElementParagraphs(element, page.imagePath);
              docSections.push(...paragraphs);
            }

            // Separador entre páginas
            docSections.push(
              new Paragraph({
                text: '',
                spacing: { after: 200 }
              })
            );
          }
        }

        // Separador entre archivos
        docSections.push(
          new Paragraph({
            text: '',
            spacing: { after: 400 }
          })
        );
      }

      // Crear el documento final
      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            new Paragraph({
              text: 'Informe de Extracción de Documentos',
              heading: HeadingLevel.TITLE,
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 }
            }),
            new Paragraph({
              text: `Generado el: ${new Date().toLocaleString('es-ES')}`,
              alignment: AlignmentType.CENTER,
              spacing: { after: 600 }
            }),
            ...docSections
          ]
        }]
      });

      // Generar el buffer del documento
      const buffer = await Packer.toBuffer(doc);

      // Guardar el archivo
      const exportDir = path.join(__dirname, '../uploads/exports');
      await fs.mkdir(exportDir, { recursive: true });

      const filename = `informe_${Date.now()}.docx`;
      const filepath = path.join(exportDir, filename);

      await fs.writeFile(filepath, buffer);

      return {
        filename,
        filepath,
        totalFiles: files.length
      };
    } catch (error) {
      console.error('Error exportando a DOCX:', error);
      throw error;
    }
  }

  /**
   * Extrae una región de imagen desde el path de la página
   */
  async extractImageRegion(imagePath, x, y, width, height) {
    try {
      const outputPath = path.join(
        path.dirname(imagePath),
        `extract_${Date.now()}_${Math.random().toString(36).substring(7)}.png`
      );

      await sharp(imagePath)
        .extract({
          left: Math.max(0, Math.floor(x)),
          top: Math.max(0, Math.floor(y)),
          width: Math.max(1, Math.floor(width)),
          height: Math.max(1, Math.floor(height))
        })
        .toFile(outputPath);

      return outputPath;
    } catch (error) {
      console.error('Error extrayendo región de imagen:', error);
      return null;
    }
  }

  /**
   * Crea párrafos para un elemento según su tipo
   * Ahora muestra información del layout detection
   */
  async createElementParagraphs(element, pageImagePath) {
    const paragraphs = [];

    const typeLabels = {
      paragraph: 'Párrafo',
      image: 'Imagen',
      table: 'Tabla',
      heading: 'Encabezado',
      list: 'Lista',
      logo: 'Logo',
      signature: 'Firma',
      seal: 'Sello',
      handwritten: 'Manuscrito',
      other: 'Otro'
    };

    // Título del elemento
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `${typeLabels[element.elementType] || element.elementType}`,
            bold: true,
            color: '0066CC',
            size: 24
          }),
          new TextRun({
            text: ` #${element.orderIndex}`,
            bold: true,
            color: '666666',
            size: 20
          })
        ],
        spacing: { before: 200, after: 100 }
      })
    );

    // Descripción del layout detection
    if (element.description && element.description.trim().length > 0) {
      const descriptionLines = element.description.split('\n');

      for (const line of descriptionLines) {
        if (line.trim()) {
          paragraphs.push(
            new Paragraph({
              text: line,
              spacing: { after: 50 }
            })
          );
        }
      }

      // Espacio después de la descripción
      paragraphs.push(
        new Paragraph({
          text: '',
          spacing: { after: 150 }
        })
      );
    }

    return paragraphs;
  }
}

module.exports = new ExportService();

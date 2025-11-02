const { openai, config } = require('../config/openai');
const pdfService = require('./pdfService');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;

class OpenAIService {
  /**
   * Analiza una imagen de página para detectar elementos y sus posiciones
   */
  async detectElements(imagePath) {
    try {
      // Get actual image dimensions
      const metadata = await sharp(imagePath).metadata();
      const imageWidth = metadata.width;
      const imageHeight = metadata.height;

      console.log(`📐 Imagen a procesar: ${imageWidth}x${imageHeight} píxeles`);

      const base64Image = await pdfService.imageToBase64(imagePath);

      const prompt = `Analiza esta imagen de documento e identifica los elementos con información útil.

TIPOS DE ELEMENTOS:
- "paragraph": Texto continuo (incluye títulos, subtítulos y contenido)
- "list": Listas
- "table": Tablas
- "logo": Logos o escudos
- "signature": Firmas manuscritas
- "seal": Sellos oficiales
- "image": Fotografías o ilustraciones
- "handwritten": Anotaciones manuscritas

AGRUPACIÓN:
- TODO el texto continuo → Agrúpalo como UN SOLO elemento "paragraph"
- Solo separa elementos de texto si hay un elemento visual entre ellos (logo, firma, sello, imagen)
- Logos, firmas y sellos → Detecta por separado

COORDENADAS:
- Dimensiones: ${imageWidth}x${imageHeight} píxeles
- Usa coordenadas desde esquina superior izquierda (0,0)
- Mide la posición exacta de cada elemento

DESCRIPCIÓN:
- Para "paragraph": Copia TEXTUALMENTE el contenido completo del párrafo, sin alterarlo ni resumirlo
- Para otros elementos: Describe qué información contiene

Responde ÚNICAMENTE con JSON válido:
{
  "image": {"width": ${imageWidth}, "height": ${imageHeight}},
  "elements": [
    {
      "type": "paragraph|list|table|logo|signature|seal|image|handwritten|other",
      "position": {"x": 0, "y": 0},
      "size": {"width": 0, "height": 0},
      "order": 1,
      "description": "para paragraph: texto textual completo; para otros: qué información contiene"
    }
  ]
}

No incluyas texto adicional, solo el JSON.`;

      const requestParams = {
        model: config.modelLayout,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/png;base64,${base64Image}`
                }
              }
            ]
          }
        ],
        temperature: config.temperature
      };

      // Usar max_completion_tokens para modelos nuevos, max_tokens para modelos antiguos
      if (config.useMaxCompletionTokens) {
        requestParams.max_completion_tokens = config.max_tokens;
      } else {
        requestParams.max_tokens = config.max_tokens;
      }

      const response = await openai.chat.completions.create(requestParams);

      const content = response.choices[0].message.content;

      console.log(`🤖 Respuesta de análisis (modelo: ${config.modelLayout}):`);
      console.log(content);
      console.log('─'.repeat(80));

      // Extraer JSON del contenido (por si viene con markdown)
      let jsonContent = content;
      const jsonMatch = content.match(/```json\n?(.*?)\n?```/s);
      if (jsonMatch) {
        jsonContent = jsonMatch[1];
      }

      const result = JSON.parse(jsonContent);
      return result.elements || [];
    } catch (error) {
      console.error('Error detectando elementos con OpenAI:', error.message);
      throw error;
    }
  }

  /**
   * Extrae el contenido/texto de un elemento específico
   */
  async extractElementContent(imagePath, element, elementPosition = null) {
    try {
      let base64Image;
      let regionInfo = '';

      // Si tenemos la posición del elemento, extraer solo esa región
      if (elementPosition && elementPosition.x !== undefined) {
        const x = Math.max(0, Math.floor(elementPosition.x));
        const y = Math.max(0, Math.floor(elementPosition.y));
        const width = Math.max(1, Math.floor(elementPosition.width));
        const height = Math.max(1, Math.floor(elementPosition.height));

        regionInfo = `${width}x${height}px en (${x}, ${y})`;

        // Extraer la región específica
        const regionBuffer = await sharp(imagePath)
          .extract({ left: x, top: y, width, height })
          .toBuffer();

        base64Image = regionBuffer.toString('base64');
      } else {
        // Fallback: usar la imagen completa
        const metadata = await sharp(imagePath).metadata();
        regionInfo = `${metadata.width}x${metadata.height}px (imagen completa)`;
        base64Image = await pdfService.imageToBase64(imagePath);
      }

      console.log(`  📏 Tamaño región a analizar: ${regionInfo}`);

      let prompt = '';

      switch (element.elementType) {
        case 'paragraph':
        case 'heading':
        case 'list':
        case 'handwritten':
          prompt = `Extrae TODO el texto visible de esta imagen.

Incluye:
- Todo el contenido textual exactamente como aparece
- Respeta los saltos de línea y la estructura
- Incluye números de lista, viñetas, etc.
- Si es texto manuscrito, haz tu mejor esfuerzo por transcribirlo

Responde ÚNICAMENTE con un JSON válido:
{
  "content": "texto extraído aquí",
  "description": "breve descripción del tipo de contenido",
  "hasValidContent": true o false (true si hay texto visible, false si la imagen está vacía o en blanco)
}`;
          break;

        case 'table':
          prompt = `Analiza esta tabla y extrae su contenido.

Responde ÚNICAMENTE con un JSON válido:
{
  "content": "representación en texto de la tabla con separadores | para columnas",
  "description": "descripción de qué contiene la tabla",
  "hasValidContent": true o false (true si hay una tabla visible, false si la imagen está vacía o en blanco)
}`;
          break;

        case 'logo':
          prompt = `Describe este logo o escudo institucional.

Responde ÚNICAMENTE con un JSON válido:
{
  "content": "",
  "description": "descripción detallada del logo (colores, símbolos, texto visible si hay)",
  "hasValidContent": true o false (true si hay un logo visible, false si la imagen está vacía o en blanco)
}`;
          break;

        case 'signature':
          prompt = `Describe esta firma manuscrita.

Responde ÚNICAMENTE con un JSON válido:
{
  "content": "",
  "description": "descripción de la firma (estilo, si es legible algún nombre, características)",
  "hasValidContent": true o false (true si hay una firma visible, false si la imagen está vacía o en blanco)
}`;
          break;

        case 'seal':
          prompt = `Describe este sello oficial.

Responde ÚNICAMENTE con un JSON válido:
{
  "content": "",
  "description": "descripción del sello (forma, texto visible, institución si es identificable)",
  "hasValidContent": true o false (true si hay un sello visible, false si la imagen está vacía o en blanco)
}`;
          break;

        case 'image':
          prompt = `Describe detalladamente esta imagen.

Responde ÚNICAMENTE con un JSON válido:
{
  "content": "",
  "description": "descripción detallada de lo que muestra la imagen",
  "hasValidContent": true o false (true si hay contenido visual, false si la imagen está vacía o en blanco)
}`;
          break;

        default:
          prompt = `Analiza este elemento y proporciona su contenido o descripción.

Responde ÚNICAMENTE con un JSON válido:
{
  "content": "contenido extraído si es texto",
  "description": "descripción del elemento"
}`;
      }

      const requestParams = {
        model: config.model,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/png;base64,${base64Image}`
                }
              }
            ]
          }
        ],
        temperature: config.temperature
      };

      // Usar max_completion_tokens para modelos nuevos, max_tokens para modelos antiguos
      if (config.useMaxCompletionTokens) {
        requestParams.max_completion_tokens = config.max_tokens;
      } else {
        requestParams.max_tokens = config.max_tokens;
      }

      const response = await openai.chat.completions.create(requestParams);

      const content = response.choices[0].message.content;

      console.log(`  🤖 Respuesta extracción (modelo: ${config.model}):`);
      console.log(`  ${content}`);
      console.log('  ' + '─'.repeat(78));

      // Extraer JSON del contenido
      let jsonContent = content;
      const jsonMatch = content.match(/```json\n?(.*?)\n?```/s);
      if (jsonMatch) {
        jsonContent = jsonMatch[1];
      }

      const result = JSON.parse(jsonContent);
      return result;
    } catch (error) {
      console.error('Error extrayendo contenido con OpenAI:', error.message);
      throw error;
    }
  }

  /**
   * Verifica si dos elementos se solapan
   */
  elementsOverlap(elem1, elem2) {
    const rect1 = {
      x1: elem1.positionX || elem1.position?.x || 0,
      y1: elem1.positionY || elem1.position?.y || 0,
      x2: (elem1.positionX || elem1.position?.x || 0) + (elem1.width || elem1.size?.width || 0),
      y2: (elem1.positionY || elem1.position?.y || 0) + (elem1.height || elem1.size?.height || 0)
    };

    const rect2 = {
      x1: elem2.positionX || elem2.position?.x || 0,
      y1: elem2.positionY || elem2.position?.y || 0,
      x2: (elem2.positionX || elem2.position?.x || 0) + (elem2.width || elem2.size?.width || 0),
      y2: (elem2.positionY || elem2.position?.y || 0) + (elem2.height || elem2.size?.height || 0)
    };

    // Verificar si hay solapamiento
    return !(rect1.x2 <= rect2.x1 ||
             rect2.x2 <= rect1.x1 ||
             rect1.y2 <= rect2.y1 ||
             rect2.y2 <= rect1.y1);
  }

  /**
   * Filtra elementos solapados, manteniendo el de mayor área
   */
  filterOverlappingElements(elements) {
    const filtered = [];

    for (let i = 0; i < elements.length; i++) {
      const elem = elements[i];
      let shouldAdd = true;

      // Verificar si se solapa con algún elemento ya filtrado
      for (let j = 0; j < filtered.length; j++) {
        if (this.elementsOverlap(elem, filtered[j])) {
          // Calcular áreas
          const elemArea = (elem.width || elem.size?.width || 0) * (elem.height || elem.size?.height || 0);
          const filteredArea = (filtered[j].width || filtered[j].size?.width || 0) * (filtered[j].height || filtered[j].size?.height || 0);

          if (elemArea > filteredArea) {
            // Reemplazar el elemento filtrado con el actual
            filtered[j] = elem;
          }
          shouldAdd = false;
          break;
        }
      }

      if (shouldAdd) {
        filtered.push(elem);
      }
    }

    console.log(`Elementos filtrados: ${elements.length} -> ${filtered.length} (eliminados ${elements.length - filtered.length} solapamientos)`);
    return filtered;
  }

  /**
   * Extrae un thumbnail de un elemento específico de la página
   */
  async extractElementThumbnail(imagePath, element, fileId, pageNumber, elementIndex) {
    try {
      const x = element.position?.x || element.positionX || 0;
      const y = element.position?.y || element.positionY || 0;
      const width = element.size?.width || element.width || 100;
      const height = element.size?.height || element.height || 100;

      // Asegurar que las coordenadas sean válidas
      const safeX = Math.max(0, Math.floor(x));
      const safeY = Math.max(0, Math.floor(y));
      const safeWidth = Math.max(1, Math.floor(width));
      const safeHeight = Math.max(1, Math.floor(height));

      // Crear nombre de archivo único
      const thumbnailFileName = `file${fileId}_page${pageNumber}_elem${elementIndex}.png`;
      const thumbnailPath = path.join(__dirname, '../thumbnails/elements', thumbnailFileName);

      // Extraer región y guardar como thumbnail
      await sharp(imagePath)
        .extract({
          left: safeX,
          top: safeY,
          width: safeWidth,
          height: safeHeight
        })
        .resize(200, null, { // Redimensionar a max 200px de ancho manteniendo aspect ratio
          fit: 'inside',
          withoutEnlargement: true
        })
        .toFile(thumbnailPath);

      return `/thumbnails/elements/${thumbnailFileName}`;
    } catch (error) {
      console.error('Error extracting element thumbnail:', error.message);
      return null;
    }
  }

  /**
   * Procesa una página completa: detecta elementos y extrae su contenido
   */
  async processPage(imagePath, progressCallback, fileId = null, pageNumber = null) {
    try {
      console.log(`Procesando página: ${imagePath}`);

      // Paso 1: Detectar elementos
      console.log('Detectando elementos...');
      if (progressCallback) progressCallback({ stage: 'detecting', progress: 10 });

      const elements = await this.detectElements(imagePath);
      console.log(`Detectados ${elements.length} elementos`);

      // PROCESO DE ANÁLISIS COMENTADO - Solo usar layout detection
      /*
      // Paso 2: Extraer contenido de cada elemento
      console.log('Extrayendo contenido de elementos...');
      if (progressCallback) progressCallback({ stage: 'extracting', progress: 30 });

      const processedElements = [];

      for (let i = 0; i < elements.length; i++) {
        const element = elements[i];
        console.log(`Procesando elemento ${i + 1}/${elements.length}: ${element.type}`);

        // Actualizar progreso
        const progress = 30 + ((i + 1) / elements.length) * 60;
        if (progressCallback) progressCallback({ stage: 'extracting', progress, current: i + 1, total: elements.length });

        // Extraer thumbnail del elemento si tenemos fileId y pageNumber
        let thumbnailPath = null;
        if (fileId && pageNumber) {
          thumbnailPath = await this.extractElementThumbnail(imagePath, element, fileId, pageNumber, i);
        }

        try {
          // Pasar la posición del elemento para extraer solo esa región
          const elementPosition = {
            x: element.position?.x || 0,
            y: element.position?.y || 0,
            width: element.size?.width || 0,
            height: element.size?.height || 0
          };

          const content = await this.extractElementContent(imagePath, {
            elementType: element.type
          }, elementPosition);

          // Incluir descripción para elementos visuales (no textuales)
          const visualElements = ['image', 'logo', 'signature', 'seal'];
          const shouldIncludeDescription = visualElements.includes(element.type);

          // VALIDACIÓN CRÍTICA: Descartar elementos sin contenido real
          const hasContent = (content.content && content.content.trim().length > 0);
          const hasDescription = shouldIncludeDescription && (content.description && content.description.trim().length > 0);

          // TODOS los elementos deben validar hasValidContent
          const hasValidContent = (content.hasValidContent === true);

          // Solo agregar el elemento si tiene contenido válido
          if ((hasContent || hasDescription) && hasValidContent) {
            processedElements.push({
              elementType: element.type,
              positionX: element.position?.x || 0,
              positionY: element.position?.y || 0,
              width: element.size?.width || 0,
              height: element.size?.height || 0,
              content: content.content || '',
              description: shouldIncludeDescription ? (content.description || element.description || '') : '',
              orderIndex: element.order || i + 1,
              thumbnailPath: thumbnailPath
            });
          } else {
            console.log(`⚠️  Elemento ${i + 1} (${element.type}) descartado: sin contenido válido`);
            console.log(`   - content recibido: "${content.content}"`);
            console.log(`   - description recibido: "${content.description}"`);
            console.log(`   - isVisual: ${shouldIncludeDescription}`);
            console.log(`   - hasValidContent: ${content.hasValidContent}`);
          }
        } catch (error) {
          console.error(`Error procesando elemento ${i + 1}:`, error.message);
          // Continuar con el siguiente elemento
          const visualElements = ['image', 'logo', 'signature', 'seal'];
          const isVisual = visualElements.includes(element.type);

          processedElements.push({
            elementType: element.type,
            positionX: element.position?.x || 0,
            positionY: element.position?.y || 0,
            width: element.size?.width || 0,
            height: element.size?.height || 0,
            content: '',
            description: isVisual ? (element.description || 'Error al procesar') : '',
            orderIndex: element.order || i + 1,
            thumbnailPath: thumbnailPath
          });
        }
      }
      */

      // Convertir elementos detectados directamente sin análisis adicional
      const processedElements = elements.map((element, i) => ({
        elementType: element.type,
        positionX: element.position?.x || 0,
        positionY: element.position?.y || 0,
        width: element.size?.width || 0,
        height: element.size?.height || 0,
        content: '',
        description: element.description || '',
        orderIndex: element.order || i + 1,
        thumbnailPath: null
      }));

      if (progressCallback) progressCallback({ stage: 'complete', progress: 100 });
      return processedElements;
    } catch (error) {
      console.error('Error procesando página con OpenAI:', error);
      throw error;
    }
  }
}

module.exports = new OpenAIService();

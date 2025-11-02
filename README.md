# PDF Extract - Sistema de Análisis de Documentos con OpenAI

Sistema completo para extraer, analizar y exportar información de PDFs e imágenes utilizando OpenAI GPT-4o-mini.

## Características

- 📄 **Carga de archivos**: PDFs e imágenes (PNG, JPG)
- 🤖 **Análisis con OpenAI**: Detección automática de elementos (párrafos, imágenes, tablas, etc.)
- 💾 **Base de datos MySQL**: Almacenamiento estructurado de toda la información
- 🎨 **Interfaz moderna**: Frontend con Next.js y Tailwind CSS
- 📝 **Exportación a Word**: Genera documentos .docx editables con toda la información
- 🗑️ **Gestión de elementos**: Excluir o eliminar elementos antes de exportar

## Arquitectura

```
pdfextract/
├── backend/              # API Express + Servicios
│   ├── config/          # Configuración DB y OpenAI
│   ├── models/          # Modelos Sequelize (File, Page, Element)
│   ├── routes/          # Endpoints REST API
│   ├── services/        # Lógica de negocio
│   ├── uploads/         # Archivos subidos
│   └── thumbnails/      # Miniaturas generadas
├── frontend/            # Aplicación Next.js
│   ├── app/            # Páginas Next.js
│   └── components/     # Componentes React
└── .env                # Variables de entorno
```

## Requisitos Previos

1. **Node.js** (v18 o superior)
2. **MySQL** (v8 o superior)
3. **poppler-utils** (para conversión de PDF a imagen)
   - macOS: `brew install poppler`
   - Ubuntu: `sudo apt-get install poppler-utils`
   - Windows: Descargar desde http://blog.alivate.com.au/poppler-windows/

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/genserdaniel/pdfextract.git
cd pdfextract
```

### 2. Configurar variables de entorno

El archivo `.env` ya está configurado con las credenciales de OpenAI. **Actualiza las credenciales de MySQL**:

```env
# MySQL Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_aqui
DB_NAME=pdfextract
DB_PORT=3306
```

### 3. Instalar dependencias

```bash
# Instalar dependencias del backend
npm install

# Instalar dependencias del frontend
cd frontend
npm install
cd ..
```

### 4. Iniciar MySQL

Asegúrate de que MySQL esté corriendo. La base de datos `pdfextract` se creará automáticamente al iniciar el backend.

## Uso

### Opción 1: Iniciar Backend y Frontend por separado

**Terminal 1 - Backend:**
```bash
npm run dev
```

El backend estará disponible en: http://localhost:3001

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

El frontend estará disponible en: http://localhost:3000

### Opción 2: Iniciar ambos simultáneamente

```bash
npm run dev:all
```

## Flujo de Trabajo

1. **Subir archivos**
   - Arrastra PDFs o imágenes al área de carga
   - O haz clic para seleccionar archivos
   - Soporta múltiples archivos simultáneamente

2. **Procesamiento automático**
   - El sistema convierte cada página del PDF a imagen
   - Genera thumbnail para vista previa
   - OpenAI analiza cada página para detectar elementos
   - OpenAI extrae el contenido de cada elemento detectado
   - Todo se guarda en la base de datos MySQL

3. **Revisar resultados**
   - Selecciona un archivo del menú lateral
   - Revisa los elementos detectados por página
   - Cada elemento muestra: tipo, contenido, descripción y posición

4. **Gestionar elementos**
   - **Excluir**: Marca elementos para no incluirlos en la exportación
   - **Incluir**: Revierte la exclusión
   - **Eliminar**: Borra el elemento permanentemente

5. **Exportar informe**
   - Haz clic en "Exportar Informe"
   - Se genera un documento Word (.docx) con:
     - Todos los archivos procesados
     - Elementos organizados por archivo y página
     - Contenido editable
     - Información de posiciones y metadatos

## API Endpoints

### Files
- `POST /api/files/upload` - Subir archivos
- `GET /api/files` - Listar todos los archivos
- `GET /api/files/:id` - Obtener detalle de archivo
- `DELETE /api/files/:id` - Eliminar archivo

### Elements
- `PUT /api/elements/:id/exclude` - Excluir elemento
- `PUT /api/elements/:id/include` - Incluir elemento
- `DELETE /api/elements/:id` - Eliminar elemento

### Export
- `POST /api/export` - Generar documento Word
- `GET /api/export/download/:filename` - Descargar documento

## Estructura de Base de Datos

### Tabla: `files`
- Información de archivos subidos
- Thumbnail, tipo, estado de procesamiento

### Tabla: `pages`
- Páginas extraídas de cada archivo
- Ruta de imagen, dimensiones

### Tabla: `elements`
- Elementos detectados en cada página
- Tipo, posición, contenido, descripción
- Flag de exclusión

## Configuración de OpenAI

El proyecto está configurado para usar:
- **Modelo**: gpt-4o-mini
- **Temperature**: 1
- **Max Tokens**: 16000

Puedes ajustar estos parámetros en el archivo `.env`.

## Procesamiento de PDFs

El sistema utiliza `poppler-utils` (pdftoppm) para convertir PDFs a imágenes de alta calidad:
- Resolución: 150 DPI
- Formato: PNG
- Una imagen por página

Si `pdftoppm` no está disponible, el sistema crea imágenes placeholder automáticamente.

## Solución de Problemas

### Error: "pdftoppm: command not found"
Instala poppler-utils según tu sistema operativo (ver Requisitos Previos).

### Error de conexión a MySQL
Verifica que:
- MySQL esté corriendo
- Las credenciales en `.env` sean correctas
- El usuario tenga permisos para crear bases de datos

### Error de OpenAI
Verifica que la API key sea válida y tenga créditos disponibles.

### Puerto en uso
Si los puertos 3000 o 3001 están ocupados:
- Backend: Cambia `PORT` en `.env`
- Frontend: Cambia el puerto en `frontend/package.json`: `"dev": "next dev -p 3002"`

## Tecnologías Utilizadas

### Backend
- Node.js + Express
- Sequelize (ORM)
- MySQL
- OpenAI API
- Sharp (procesamiento de imágenes)
- pdf-lib + poppler-utils (PDFs)
- docx (generación de Word)

### Frontend
- Next.js 15
- React 18
- TypeScript
- Tailwind CSS
- Axios

## Desarrollo

### Añadir nuevos tipos de elementos

1. Actualiza el enum en [backend/models/Element.js](backend/models/Element.js:16)
2. Añade la lógica de detección en [backend/services/openaiService.js](backend/services/openaiService.js:1)
3. Actualiza los iconos en [frontend/components/FileDetails.tsx](frontend/components/FileDetails.tsx:1)

### Personalizar el documento exportado

Modifica [backend/services/exportService.js](backend/services/exportService.js:1) para cambiar:
- Formato del documento
- Estilos de los elementos
- Estructura de secciones

## Licencia

ISC

## Autor

Daniel Mayor Elias

## Contribuciones

Las contribuciones son bienvenidas. Por favor:
1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

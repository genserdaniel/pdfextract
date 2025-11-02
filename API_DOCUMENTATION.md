# API Documentation - PDF Extract

Base URL: `http://localhost:3001/api`

## Files Endpoints

### Upload Files
Sube uno o múltiples archivos (PDFs o imágenes) para procesamiento.

**Endpoint**: `POST /files/upload`

**Content-Type**: `multipart/form-data`

**Request Body**:
```
files: File[] (máximo 10 archivos)
```

**Accepted File Types**:
- `application/pdf`
- `image/png`
- `image/jpeg`
- `image/jpg`

**Response Success** (200):
```json
{
  "message": "Archivos subidos exitosamente",
  "files": [
    {
      "id": 1,
      "filename": "1698765432-documento.pdf",
      "originalName": "documento.pdf",
      "fileType": "pdf",
      "filePath": "/path/to/file",
      "processingStatus": "pending",
      "processed": false,
      "thumbnailPath": null,
      "totalPages": 0,
      "createdAt": "2024-10-31T19:30:00.000Z",
      "updatedAt": "2024-10-31T19:30:00.000Z"
    }
  ]
}
```

**Response Error** (400):
```json
{
  "error": "No se subieron archivos"
}
```

**Response Error** (500):
```json
{
  "error": "Error message"
}
```

**Example (cURL)**:
```bash
curl -X POST http://localhost:3001/api/files/upload \
  -F "files=@/path/to/document.pdf" \
  -F "files=@/path/to/image.png"
```

**Example (JavaScript)**:
```javascript
const formData = new FormData();
formData.append('files', file1);
formData.append('files', file2);

const response = await fetch('http://localhost:3001/api/files/upload', {
  method: 'POST',
  body: formData
});
```

**Notes**:
- El procesamiento es asíncrono. El archivo se marca como "pending" inmediatamente.
- El procesamiento real ocurre en segundo plano usando OpenAI.
- El estado cambia a "processing" → "completed" o "error".

---

### List All Files
Obtiene la lista de todos los archivos subidos.

**Endpoint**: `GET /files`

**Response Success** (200):
```json
[
  {
    "id": 1,
    "filename": "1698765432-documento.pdf",
    "originalName": "documento.pdf",
    "fileType": "pdf",
    "thumbnailPath": "/thumbnails/thumb-1698765432-documento.pdf.png",
    "totalPages": 5,
    "processed": true,
    "processingStatus": "completed",
    "createdAt": "2024-10-31T19:30:00.000Z"
  }
]
```

**Response Error** (500):
```json
{
  "error": "Error message"
}
```

**Example (cURL)**:
```bash
curl http://localhost:3001/api/files
```

**Example (JavaScript)**:
```javascript
const response = await fetch('http://localhost:3001/api/files');
const files = await response.json();
```

---

### Get File Details
Obtiene el detalle completo de un archivo, incluyendo páginas y elementos.

**Endpoint**: `GET /files/:id`

**URL Parameters**:
- `id` (integer): ID del archivo

**Response Success** (200):
```json
{
  "id": 1,
  "filename": "1698765432-documento.pdf",
  "originalName": "documento.pdf",
  "fileType": "pdf",
  "filePath": "/path/to/file",
  "thumbnailPath": "/thumbnails/thumb-1698765432-documento.pdf.png",
  "totalPages": 2,
  "processed": true,
  "processingStatus": "completed",
  "createdAt": "2024-10-31T19:30:00.000Z",
  "updatedAt": "2024-10-31T19:35:00.000Z",
  "pages": [
    {
      "id": 1,
      "pageNumber": 1,
      "imagePath": "/uploads/documento/page-1.png",
      "width": 612,
      "height": 792,
      "analyzed": true,
      "elements": [
        {
          "id": 1,
          "elementType": "heading",
          "positionX": 72,
          "positionY": 100,
          "width": 468,
          "height": 48,
          "content": "Título del Documento",
          "description": "Encabezado principal",
          "orderIndex": 1,
          "excluded": false,
          "metadata": null
        },
        {
          "id": 2,
          "elementType": "paragraph",
          "positionX": 72,
          "positionY": 160,
          "width": 468,
          "height": 120,
          "content": "Este es el contenido del párrafo...",
          "description": "Párrafo de texto",
          "orderIndex": 2,
          "excluded": false,
          "metadata": null
        }
      ]
    }
  ]
}
```

**Response Error** (404):
```json
{
  "error": "Archivo no encontrado"
}
```

**Response Error** (500):
```json
{
  "error": "Error message"
}
```

**Example (cURL)**:
```bash
curl http://localhost:3001/api/files/1
```

---

### Delete File
Elimina un archivo y todos sus datos relacionados.

**Endpoint**: `DELETE /files/:id`

**URL Parameters**:
- `id` (integer): ID del archivo

**Response Success** (200):
```json
{
  "message": "Archivo eliminado exitosamente"
}
```

**Response Error** (404):
```json
{
  "error": "Archivo no encontrado"
}
```

**Response Error** (500):
```json
{
  "error": "Error message"
}
```

**Example (cURL)**:
```bash
curl -X DELETE http://localhost:3001/api/files/1
```

**Notes**:
- Elimina el archivo de la base de datos (CASCADE elimina páginas y elementos)
- Elimina los archivos físicos (PDF, imágenes, thumbnail)

---

## Elements Endpoints

### Exclude Element
Marca un elemento como excluido (no se incluirá en la exportación).

**Endpoint**: `PUT /elements/:id/exclude`

**URL Parameters**:
- `id` (integer): ID del elemento

**Response Success** (200):
```json
{
  "message": "Elemento excluido exitosamente",
  "element": {
    "id": 1,
    "excluded": true,
    ...
  }
}
```

**Response Error** (404):
```json
{
  "error": "Elemento no encontrado"
}
```

**Example (cURL)**:
```bash
curl -X PUT http://localhost:3001/api/elements/1/exclude
```

---

### Include Element
Revierte la exclusión de un elemento.

**Endpoint**: `PUT /elements/:id/include`

**URL Parameters**:
- `id` (integer): ID del elemento

**Response Success** (200):
```json
{
  "message": "Elemento incluido exitosamente",
  "element": {
    "id": 1,
    "excluded": false,
    ...
  }
}
```

**Response Error** (404):
```json
{
  "error": "Elemento no encontrado"
}
```

**Example (cURL)**:
```bash
curl -X PUT http://localhost:3001/api/elements/1/include
```

---

### Delete Element
Elimina permanentemente un elemento.

**Endpoint**: `DELETE /elements/:id`

**URL Parameters**:
- `id` (integer): ID del elemento

**Response Success** (200):
```json
{
  "message": "Elemento eliminado exitosamente"
}
```

**Response Error** (404):
```json
{
  "error": "Elemento no encontrado"
}
```

**Example (cURL)**:
```bash
curl -X DELETE http://localhost:3001/api/elements/1
```

---

## Export Endpoints

### Generate Document
Genera un documento Word (.docx) con todos los archivos procesados.

**Endpoint**: `POST /export`

**Response Success** (200):
```json
{
  "message": "Informe generado exitosamente",
  "filename": "informe_1698765432.docx",
  "totalFiles": 3,
  "downloadUrl": "/api/export/download/informe_1698765432.docx"
}
```

**Response Error** (500):
```json
{
  "error": "No hay archivos procesados para exportar"
}
```

**Example (cURL)**:
```bash
curl -X POST http://localhost:3001/api/export
```

**Example (JavaScript)**:
```javascript
const response = await fetch('http://localhost:3001/api/export', {
  method: 'POST'
});
const data = await response.json();

// Descargar el archivo
window.location.href = `http://localhost:3001${data.downloadUrl}`;
```

**Notes**:
- Solo incluye archivos con `processed = true`
- Excluye elementos marcados con `excluded = true`
- El documento incluye todos los archivos concatenados en un solo .docx

---

### Download Document
Descarga un documento Word generado previamente.

**Endpoint**: `GET /export/download/:filename`

**URL Parameters**:
- `filename` (string): Nombre del archivo generado

**Response Success** (200):
- Content-Type: `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- Content-Disposition: `attachment; filename="informe_1698765432.docx"`
- Binary file data

**Response Error** (404):
```json
{
  "error": "Archivo no encontrado"
}
```

**Example (cURL)**:
```bash
curl -O http://localhost:3001/api/export/download/informe_1698765432.docx
```

**Example (JavaScript)**:
```javascript
// Descarga automática
const link = document.createElement('a');
link.href = 'http://localhost:3001/api/export/download/informe_1698765432.docx';
link.download = 'informe_1698765432.docx';
document.body.appendChild(link);
link.click();
document.body.removeChild(link);
```

---

## Element Types

Los tipos de elementos que OpenAI puede detectar:

| Type | Label | Description |
|------|-------|-------------|
| `paragraph` | Párrafo | Bloque de texto normal |
| `heading` | Encabezado | Título o encabezado de sección |
| `image` | Imagen | Elemento visual (foto, diagrama, etc.) |
| `table` | Tabla | Tabla de datos |
| `list` | Lista | Lista con viñetas o numerada |
| `other` | Otro | Cualquier otro elemento |

---

## Processing Status

Estados de procesamiento de archivos:

| Status | Description |
|--------|-------------|
| `pending` | Archivo subido, esperando procesamiento |
| `processing` | Procesamiento en curso con OpenAI |
| `completed` | Procesamiento completado exitosamente |
| `error` | Error durante el procesamiento |

---

## Error Codes

| HTTP Status | Meaning |
|-------------|---------|
| 200 | Success |
| 400 | Bad Request (validación fallida) |
| 404 | Not Found (recurso no existe) |
| 500 | Internal Server Error |

---

## Rate Limiting

Actualmente no hay límite de rate, pero considera:
- OpenAI tiene límites de rate propios
- El procesamiento es costoso en tiempo y dinero
- Se recomienda implementar rate limiting en producción

---

## CORS

El backend está configurado para aceptar requests desde:
- `http://localhost:3000` (frontend local)

Para cambiar esto, edita `backend/server.js`:
```javascript
app.use(cors({
  origin: 'https://tu-dominio.com',
  credentials: true
}));
```

---

## Authentication

Actualmente no hay autenticación implementada. Para producción, se recomienda:
1. Implementar JWT o sesiones
2. Proteger todos los endpoints
3. Validar permisos por usuario

---

## Testing

Ejemplos de pruebas con diferentes herramientas:

### Postman Collection

Importa esta colección en Postman:

```json
{
  "info": {
    "name": "PDF Extract API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Upload File",
      "request": {
        "method": "POST",
        "header": [],
        "body": {
          "mode": "formdata",
          "formdata": [
            {
              "key": "files",
              "type": "file",
              "src": "/path/to/file.pdf"
            }
          ]
        },
        "url": {
          "raw": "http://localhost:3001/api/files/upload",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3001",
          "path": ["api", "files", "upload"]
        }
      }
    }
  ]
}
```

### HTTPie

```bash
# Upload file
http -f POST http://localhost:3001/api/files/upload files@/path/to/file.pdf

# List files
http GET http://localhost:3001/api/files

# Get file details
http GET http://localhost:3001/api/files/1

# Export
http POST http://localhost:3001/api/export
```

---

## WebSocket Support (Future)

Actualmente no implementado, pero se recomienda para:
- Notificaciones en tiempo real del progreso de procesamiento
- Actualización automática del estado de archivos

Ejemplo de implementación futura:
```javascript
// Cliente
const socket = io('http://localhost:3001');
socket.on('processing:progress', (data) => {
  console.log(`Archivo ${data.fileId}: ${data.progress}%`);
});
```

# Notas Importantes - PDF Extract

## ✅ Estado del Proyecto

El proyecto está **COMPLETO** y listo para usar. Todos los componentes han sido implementados:

### Backend ✅
- ✅ Servidor Express configurado
- ✅ Base de datos MySQL con Sequelize
- ✅ Modelos: File, Page, Element
- ✅ Servicio de procesamiento de PDFs
- ✅ Integración con OpenAI GPT-4o-mini
- ✅ Servicio de exportación a DOCX
- ✅ API REST completa

### Frontend ✅
- ✅ Aplicación Next.js con TypeScript
- ✅ Tailwind CSS para estilos
- ✅ Componente de carga de archivos (drag & drop)
- ✅ Lista de archivos con thumbnails
- ✅ Vista detallada de elementos
- ✅ Botón de exportación a Word

## 🔑 Configuración de OpenAI

### Modelo configurado
```
OPENAI_MODEL=gpt-4o-mini
```

**IMPORTANTE**: Verifica que este modelo esté disponible en tu cuenta de OpenAI. Si recibes un error de modelo no encontrado, puedes cambiarlo a:
- `gpt-4o-mini` (recomendado, más económico)
- `gpt-4-turbo`
- `gpt-4`
- `gpt-3.5-turbo` (más económico pero menos preciso)

Para cambiar el modelo, edita la línea `OPENAI_MODEL` en el archivo `.env`.

## 📝 Notas sobre el Procesamiento

### Tiempo de procesamiento
- **PDF de 1 página**: ~30-60 segundos
- **PDF de 10 páginas**: ~5-10 minutos
- **PDF de 50 páginas**: ~25-50 minutos

El procesamiento es intensivo porque:
1. Convierte cada página a imagen de alta calidad
2. Hace 2 llamadas a OpenAI por página:
   - Primera: Detectar elementos y posiciones
   - Segunda: Extraer contenido de cada elemento

### Optimizaciones futuras
Si necesitas procesar muchas páginas, considera:
- Procesar en lotes
- Implementar cola de trabajos (Bull, RabbitMQ)
- Cachear resultados
- Usar workers paralelos

## 🗄️ Base de Datos

### Creación automática
La base de datos `pdfextract` se crea automáticamente al iniciar el backend por primera vez.

### Estructura
```sql
-- Tabla files: Archivos subidos
CREATE TABLE files (
  id INT PRIMARY KEY AUTO_INCREMENT,
  filename VARCHAR(255),
  originalName VARCHAR(255),
  fileType ENUM('pdf', 'image'),
  filePath VARCHAR(255),
  thumbnailPath VARCHAR(255),
  totalPages INT,
  processed BOOLEAN,
  processingStatus ENUM('pending', 'processing', 'completed', 'error'),
  errorMessage TEXT,
  createdAt DATETIME,
  updatedAt DATETIME
);

-- Tabla pages: Páginas extraídas
CREATE TABLE pages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  fileId INT,
  pageNumber INT,
  imagePath VARCHAR(255),
  width INT,
  height INT,
  analyzed BOOLEAN,
  createdAt DATETIME,
  updatedAt DATETIME,
  FOREIGN KEY (fileId) REFERENCES files(id) ON DELETE CASCADE
);

-- Tabla elements: Elementos detectados
CREATE TABLE elements (
  id INT PRIMARY KEY AUTO_INCREMENT,
  pageId INT,
  elementType ENUM('paragraph', 'image', 'table', 'heading', 'list', 'other'),
  positionX INT,
  positionY INT,
  width INT,
  height INT,
  content TEXT,
  description TEXT,
  orderIndex INT,
  metadata JSON,
  excluded BOOLEAN,
  createdAt DATETIME,
  updatedAt DATETIME,
  FOREIGN KEY (pageId) REFERENCES pages(id) ON DELETE CASCADE
);
```

## 📦 Archivos Generados

### Ubicaciones
- **PDFs/Imágenes subidos**: `backend/uploads/`
- **Imágenes de páginas**: `backend/uploads/{filename}/`
- **Thumbnails**: `backend/thumbnails/`
- **Documentos exportados**: `backend/uploads/exports/`

### Limpieza
Los archivos se eliminan automáticamente cuando:
- Se elimina un archivo desde la interfaz
- Se reinicia la base de datos (pero los archivos físicos permanecen)

Para limpiar manualmente:
```bash
# Limpiar uploads
rm -rf backend/uploads/*
rm -rf backend/thumbnails/*

# Mantener los .gitkeep
touch backend/uploads/.gitkeep
touch backend/thumbnails/.gitkeep
```

## 🚨 Errores Comunes y Soluciones

### 1. "Connection refused" al conectar a MySQL
**Solución**:
```bash
# Verificar que MySQL esté corriendo
sudo service mysql status  # Linux
brew services list | grep mysql  # macOS

# Iniciar MySQL
sudo service mysql start  # Linux
brew services start mysql  # macOS
```

### 2. "Database does not exist"
**Solución**: El backend crea automáticamente la DB. Si falla:
```bash
mysql -u root -p
CREATE DATABASE pdfextract;
```

### 3. "pdftoppm: command not found"
**Solución**: El sistema funciona sin poppler, pero se recomienda instalarlo:
```bash
# macOS
brew install poppler

# Ubuntu/Debian
sudo apt-get install poppler-utils

# Windows
# Descargar desde: http://blog.alivate.com.au/poppler-windows/
```

### 4. Error de OpenAI: "Model not found"
**Solución**: Cambia el modelo en `.env`:
```
OPENAI_MODEL=gpt-3.5-turbo
```

### 5. Error de OpenAI: "Rate limit exceeded"
**Solución**:
- Espera unos minutos y reintenta
- Verifica tu plan en OpenAI
- Reduce el número de archivos procesados simultáneamente

### 6. "Port 3000 already in use"
**Solución**: Cambiar puerto del frontend:
```json
// frontend/package.json
"scripts": {
  "dev": "next dev -p 3002"
}
```

## 💡 Recomendaciones

### Para desarrollo
1. Usa `npm run dev:all` para iniciar todo de una vez
2. Revisa los logs en la terminal para ver el progreso
3. La primera carga puede ser lenta (compilación de Next.js)

### Para producción
1. Configura variables de entorno seguras
2. Usa un proceso manager (PM2, Forever)
3. Configura CORS apropiadamente
4. Implementa autenticación si es necesario
5. Usa HTTPS
6. Configura límites de carga de archivos

### Seguridad
⚠️ **IMPORTANTE**: La API key de OpenAI está incluida en `.env` para pruebas. En producción:
1. Usa variables de entorno del sistema
2. No commitees el archivo `.env` al repositorio
3. Usa servicios como AWS Secrets Manager o similar

## 📊 Costos Estimados de OpenAI

Con GPT-4o-mini:
- Detección de elementos: ~$0.15 per 1M tokens
- Extracción de contenido: ~$0.60 per 1M tokens

**Estimado por página PDF**:
- ~$0.001 - $0.005 USD por página
- Un PDF de 100 páginas: ~$0.10 - $0.50 USD

## 🔄 Actualizaciones Futuras Sugeridas

1. **Procesamiento en segundo plano**: Usar Bull Queue o similares
2. **Websockets**: Para notificaciones en tiempo real del progreso
3. **Autenticación**: Login y gestión de usuarios
4. **Almacenamiento en la nube**: S3, Google Cloud Storage
5. **OCR mejorado**: Integrar Tesseract para PDFs escaneados
6. **Exportación a más formatos**: Excel, CSV, JSON
7. **Búsqueda**: Búsqueda de texto en todos los documentos
8. **API pública**: Documentación con Swagger/OpenAPI

## 📞 Soporte

Si encuentras problemas:
1. Revisa los logs en la terminal
2. Consulta este archivo y README.md
3. Abre un issue en GitHub

## 🎉 ¡Disfruta del proyecto!

El sistema está completamente funcional y listo para procesar tus documentos.

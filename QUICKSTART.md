# Inicio Rápido - PDF Extract

## Pasos para ejecutar el proyecto

### 1. Verificar requisitos
```bash
# Node.js instalado
node --version  # Debería mostrar v18 o superior

# MySQL corriendo
mysql --version  # Debería mostrar MySQL 8.x o superior

# Poppler instalado (opcional pero recomendado)
pdftoppm -v
# Si no está instalado:
# macOS: brew install poppler
# Ubuntu: sudo apt-get install poppler-utils
```

### 2. Configurar base de datos MySQL
```bash
# Iniciar MySQL si no está corriendo
# macOS: brew services start mysql
# Ubuntu: sudo service mysql start
# Windows: Iniciar MySQL desde Servicios

# Si tu usuario root tiene password, actualiza DB_PASSWORD en .env
```

### 3. Instalar dependencias
```bash
# Backend (ya instaladas)
npm install

# Frontend
cd frontend
npm install
cd ..
```

### 4. Iniciar la aplicación

**Opción A - Todo junto (recomendado):**
```bash
npm run dev:all
```

**Opción B - Por separado:**

Terminal 1:
```bash
npm run dev
```

Terminal 2:
```bash
cd frontend
npm run dev
```

### 5. Abrir en el navegador

Frontend: http://localhost:3000
Backend API: http://localhost:3001

## Solución rápida de problemas

### Error de MySQL
```bash
# Verificar que MySQL esté corriendo
mysql -u root -p

# Si no puedes conectar, actualiza estas líneas en .env:
DB_USER=tu_usuario
DB_PASSWORD=tu_password
```

### Puerto ocupado
```bash
# Cambiar puerto del backend (en .env):
PORT=3002

# Cambiar puerto del frontend (en frontend/package.json):
"dev": "next dev -p 3001"
```

### pdftoppm no encontrado
El sistema funcionará con imágenes placeholder si no está instalado, pero se recomienda instalarlo:
```bash
# macOS
brew install poppler

# Ubuntu/Debian
sudo apt-get install poppler-utils
```

## Uso básico

1. Arrastra un PDF o imagen a la zona de carga
2. Espera a que se procese (puede tomar varios minutos)
3. Haz clic en el archivo en el menú lateral
4. Revisa los elementos detectados
5. Excluye elementos que no quieras en el informe
6. Haz clic en "Exportar Informe"
7. Se descargará un archivo .docx editable

## Estructura del proyecto

```
pdfextract/
├── backend/              # API Node.js + Express
│   ├── server.js        # Servidor principal
│   ├── config/          # Configuración
│   ├── models/          # Modelos DB
│   ├── routes/          # Rutas API
│   └── services/        # Lógica de negocio
├── frontend/            # Aplicación Next.js
│   ├── app/            # Páginas
│   └── components/     # Componentes React
└── .env                # Configuración
```

## API Key de OpenAI

El proyecto ya incluye una API key configurada. Si necesitas usar tu propia key:

1. Obtén una API key en https://platform.openai.com/api-keys
2. Actualiza OPENAI_API_KEY en el archivo .env

## Contacto

Para reportar problemas o preguntas:
- GitHub: https://github.com/genserdaniel/pdfextract

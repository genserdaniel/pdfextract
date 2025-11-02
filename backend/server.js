const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { sequelize, initDatabase, testConnection } = require('./config/database');
const { File, Page, Element } = require('./models');

// Importar rutas
const fileRoutes = require('./routes/fileRoutes');
const elementRoutes = require('./routes/elementRoutes');
const exportRoutes = require('./routes/exportRoutes');
const progressRoutes = require('./routes/progressRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/thumbnails', express.static(path.join(__dirname, 'thumbnails')));

// Rutas
app.use('/api/files', fileRoutes);
app.use('/api/elements', elementRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/progress', progressRoutes);

// Ruta raíz
app.get('/', (req, res) => {
  res.json({
    message: 'API de extracción de PDFs',
    version: '1.0.0',
    endpoints: {
      files: '/api/files',
      elements: '/api/elements',
      export: '/api/export'
    }
  });
});

// Manejo de errores
app.use((error, req, res, next) => {
  console.error('Error global:', error);
  res.status(500).json({
    error: error.message || 'Error interno del servidor'
  });
});

// Inicializar servidor
async function startServer() {
  try {
    console.log('🚀 Iniciando servidor...\n');

    // Inicializar base de datos
    console.log('📦 Configurando base de datos...');
    await initDatabase();

    // Probar conexión
    const connected = await testConnection();
    if (!connected) {
      throw new Error('No se pudo conectar a la base de datos');
    }

    // Sincronizar modelos
    console.log('🔄 Sincronizando modelos...');
    await sequelize.sync({ alter: false });
    console.log('✅ Modelos sincronizados\n');

    // Iniciar servidor
    app.listen(PORT, () => {
      console.log('═══════════════════════════════════════════════════');
      console.log(`✅ Servidor Express corriendo en http://localhost:${PORT}`);
      console.log('═══════════════════════════════════════════════════');
      console.log('\n📋 Endpoints disponibles:');
      console.log(`   - POST   http://localhost:${PORT}/api/files/upload`);
      console.log(`   - GET    http://localhost:${PORT}/api/files`);
      console.log(`   - GET    http://localhost:${PORT}/api/files/:id`);
      console.log(`   - DELETE http://localhost:${PORT}/api/files/:id`);
      console.log(`   - PUT    http://localhost:${PORT}/api/elements/:id/exclude`);
      console.log(`   - PUT    http://localhost:${PORT}/api/elements/:id/include`);
      console.log(`   - DELETE http://localhost:${PORT}/api/elements/:id`);
      console.log(`   - POST   http://localhost:${PORT}/api/export`);
      console.log(`   - GET    http://localhost:${PORT}/api/export/download/:filename`);
      console.log('\n🌐 Frontend esperado en:', process.env.FRONTEND_URL || 'http://localhost:3000');
      console.log('═══════════════════════════════════════════════════\n');
    });
  } catch (error) {
    console.error('❌ Error iniciando servidor:', error);
    process.exit(1);
  }
}

// Manejo de cierre
process.on('SIGINT', async () => {
  console.log('\n\n⏹️  Cerrando servidor...');
  await sequelize.close();
  console.log('✅ Conexión a DB cerrada');
  process.exit(0);
});

// Iniciar
startServer();

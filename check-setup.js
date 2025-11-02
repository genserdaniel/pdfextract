#!/usr/bin/env node

/**
 * Script de verificación del entorno
 * Verifica que todos los requisitos estén cumplidos antes de iniciar
 */

const { exec } = require('child_process');
const { promisify } = require('util');
const execPromise = promisify(exec);
const mysql = require('mysql2/promise');
require('dotenv').config();

console.log('\n🔍 Verificando Entorno de PDF Extract...\n');
console.log('═══════════════════════════════════════════════════════\n');

let hasErrors = false;

// 1. Verificar Node.js
async function checkNode() {
  try {
    const version = process.version;
    const majorVersion = parseInt(version.split('.')[0].substring(1));

    if (majorVersion >= 18) {
      console.log(`✅ Node.js: ${version} (OK)`);
    } else {
      console.log(`❌ Node.js: ${version} (Se requiere v18 o superior)`);
      hasErrors = true;
    }
  } catch (error) {
    console.log('❌ Error verificando Node.js:', error.message);
    hasErrors = true;
  }
}

// 2. Verificar MySQL
async function checkMySQL() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306
    });

    await connection.ping();
    console.log(`✅ MySQL: Conectado exitosamente (${process.env.DB_HOST}:${process.env.DB_PORT})`);

    await connection.end();
  } catch (error) {
    console.log('❌ MySQL: Error de conexión');
    console.log(`   Mensaje: ${error.message}`);
    console.log(`   Configuración actual:`);
    console.log(`   - Host: ${process.env.DB_HOST}`);
    console.log(`   - User: ${process.env.DB_USER}`);
    console.log(`   - Port: ${process.env.DB_PORT}`);
    console.log(`   - Password: ${process.env.DB_PASSWORD ? '***' : '(vacío)'}`);
    console.log('\n   💡 Verifica que MySQL esté corriendo:');
    console.log('      macOS: brew services start mysql');
    console.log('      Linux: sudo service mysql start\n');
    hasErrors = true;
  }
}

// 3. Verificar OpenAI API Key
async function checkOpenAI() {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    console.log('❌ OpenAI API Key: No configurada');
    console.log('   Configura OPENAI_API_KEY en .env');
    hasErrors = true;
  } else if (apiKey.startsWith('sk-')) {
    console.log(`✅ OpenAI API Key: Configurada (${apiKey.substring(0, 10)}...)`);
    console.log(`   Modelo: ${process.env.OPENAI_MODEL || 'gpt-4o-mini'}`);
  } else {
    console.log('⚠️  OpenAI API Key: Formato inválido (debe empezar con sk-)');
    hasErrors = true;
  }
}

// 4. Verificar poppler-utils (opcional)
async function checkPoppler() {
  try {
    await execPromise('pdftoppm -v');
    console.log('✅ poppler-utils: Instalado (conversión de PDF optimizada)');
  } catch (error) {
    console.log('⚠️  poppler-utils: No instalado (opcional)');
    console.log('   El sistema funcionará con imágenes placeholder');
    console.log('   Para instalar:');
    console.log('   - macOS: brew install poppler');
    console.log('   - Ubuntu: sudo apt-get install poppler-utils');
  }
}

// 5. Verificar puertos disponibles
async function checkPorts() {
  const backendPort = process.env.PORT || 3001;
  const frontendPort = 3000;

  try {
    await execPromise(`lsof -i :${backendPort}`);
    console.log(`⚠️  Puerto ${backendPort}: En uso (backend puede fallar)`);
    console.log(`   Cambia PORT en .env o detén el proceso en ese puerto`);
  } catch (error) {
    console.log(`✅ Puerto ${backendPort}: Disponible (backend)`);
  }

  try {
    await execPromise(`lsof -i :${frontendPort}`);
    console.log(`⚠️  Puerto ${frontendPort}: En uso (frontend puede fallar)`);
    console.log(`   Cambia el puerto en frontend/package.json`);
  } catch (error) {
    console.log(`✅ Puerto ${frontendPort}: Disponible (frontend)`);
  }
}

// 6. Verificar dependencias instaladas
async function checkDependencies() {
  const criticalDeps = [
    'express',
    'sequelize',
    'mysql2',
    'openai',
    'sharp',
    'pdf-lib',
    'docx',
    'multer'
  ];

  let allInstalled = true;

  for (const dep of criticalDeps) {
    try {
      require.resolve(dep);
    } catch (error) {
      console.log(`❌ Dependencia: ${dep} no instalada`);
      allInstalled = false;
      hasErrors = true;
    }
  }

  if (allInstalled) {
    console.log(`✅ Dependencias: Todas las dependencias críticas instaladas`);
  } else {
    console.log('\n   💡 Ejecuta: npm install\n');
  }
}

// Ejecutar todas las verificaciones
async function runChecks() {
  await checkNode();
  await checkMySQL();
  await checkOpenAI();
  await checkPoppler();
  await checkPorts();
  await checkDependencies();

  console.log('\n═══════════════════════════════════════════════════════\n');

  if (hasErrors) {
    console.log('❌ Se encontraron problemas. Por favor corrígelos antes de continuar.\n');
    console.log('📖 Para más ayuda, consulta START.md o NOTAS_IMPORTANTES.md\n');
    process.exit(1);
  } else {
    console.log('✅ ¡Todo listo! Puedes iniciar la aplicación.\n');
    console.log('🚀 Ejecuta: npm run dev:all\n');
    console.log('   O por separado:');
    console.log('   Terminal 1: npm run dev');
    console.log('   Terminal 2: cd frontend && npm run dev\n');
    process.exit(0);
  }
}

runChecks().catch(error => {
  console.error('\n❌ Error ejecutando verificaciones:', error.message);
  process.exit(1);
});

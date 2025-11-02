# 🚀 Instrucciones de Inicio

## ⚠️ Antes de Comenzar

### 1. Verificar MySQL
El servidor **requiere MySQL corriendo**. Verifica que esté activo:

```bash
# macOS
brew services list | grep mysql
# Si no está corriendo:
brew services start mysql

# Ubuntu/Linux
sudo service mysql status
# Si no está corriendo:
sudo service mysql start

# Windows
# Verificar en Servicios que MySQL esté corriendo
```

### 2. Configurar Credenciales de MySQL
Edita el archivo `.env` y actualiza estas líneas según tu configuración:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=          # <-- Pon tu password aquí si tienes uno
DB_NAME=pdfextract
DB_PORT=3306
```

**Nota**: Si tu usuario root de MySQL tiene contraseña, **debes configurarla** en `DB_PASSWORD`.

### 3. Probar Conexión a MySQL
```bash
# Intenta conectar con mysql
mysql -u root -p

# Una vez dentro, puedes salir con:
exit
```

Si no puedes conectar, verifica:
- Que MySQL esté corriendo
- Que el usuario y password sean correctos
- Que el puerto 3306 esté disponible

## ✅ Iniciar el Proyecto

Una vez MySQL esté corriendo y configurado:

### Opción 1: Todo junto (Recomendado)
```bash
npm run dev:all
```

Esto iniciará:
- Backend en http://localhost:3001
- Frontend en http://localhost:3000

### Opción 2: Por separado

**Terminal 1 - Backend:**
```bash
npm run dev
```

Espera a ver este mensaje:
```
✅ Servidor Express corriendo en http://localhost:3001
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Espera a ver:
```
- Local:        http://localhost:3000
```

## 🔍 Verificar que Todo Funciona

### 1. Verificar Backend
```bash
curl http://localhost:3001/
```

Deberías ver:
```json
{
  "message": "API de extracción de PDFs",
  "version": "1.0.0",
  ...
}
```

### 2. Verificar Frontend
Abre tu navegador en: http://localhost:3000

Deberías ver la interfaz de PDF Extract.

## 🚨 Solución de Problemas

### Error: "Connection refused" / "ECONNREFUSED"
**Causa**: MySQL no está corriendo o las credenciales son incorrectas.

**Solución**:
1. Verifica que MySQL esté corriendo (ver paso 1 arriba)
2. Verifica las credenciales en `.env`
3. Intenta conectar manualmente: `mysql -u root -p`

### Error: "Access denied for user 'root'@'localhost'"
**Causa**: Contraseña incorrecta.

**Solución**:
1. Actualiza `DB_PASSWORD` en `.env` con tu password real
2. Si no recuerdas el password, resetéalo:
   ```bash
   # macOS
   mysql.server stop
   mysqld_safe --skip-grant-tables &
   mysql -u root
   # Dentro de mysql:
   FLUSH PRIVILEGES;
   ALTER USER 'root'@'localhost' IDENTIFIED BY 'nueva_password';
   exit
   ```

### Error: "Port 3000 already in use"
**Solución**: Cambia el puerto del frontend
```bash
cd frontend
# Edita package.json, cambia:
"dev": "next dev -p 3002"
```

### Error: "Port 3001 already in use"
**Solución**: Cambia el puerto del backend en `.env`:
```env
PORT=3002
```

### El servidor inicia pero no procesa PDFs
**Causa**: `pdftoppm` no está instalado.

**Solución** (opcional pero recomendado):
```bash
# macOS
brew install poppler

# Ubuntu/Debian
sudo apt-get install poppler-utils
```

El sistema funcionará sin esto, pero las imágenes serán placeholders.

## 📊 Logs del Servidor

Cuando el backend inicie correctamente, verás:

```
🚀 Iniciando servidor...

📦 Configurando base de datos...
✅ Base de datos 'pdfextract' verificada/creada
✅ Conexión a MySQL establecida correctamente
🔄 Sincronizando modelos...
✅ Modelos sincronizados

═══════════════════════════════════════════════════
✅ Servidor Express corriendo en http://localhost:3001
═══════════════════════════════════════════════════

📋 Endpoints disponibles:
   - POST   http://localhost:3001/api/files/upload
   - GET    http://localhost:3001/api/files
   ...

🌐 Frontend esperado en: http://localhost:3000
═══════════════════════════════════════════════════
```

## ✨ Primer Uso

1. Abre http://localhost:3000
2. Arrastra un PDF o imagen al área de carga
3. Espera a que se procese (puede tomar varios minutos)
4. Haz clic en el archivo en el menú lateral
5. Revisa los elementos detectados
6. Haz clic en "Exportar Informe" para descargar el Word

## 💡 Notas Importantes

- **Procesamiento**: Puede tomar 1-10 minutos por archivo dependiendo del tamaño
- **OpenAI**: Requiere créditos en tu cuenta de OpenAI
- **Costos**: Aproximadamente $0.001-$0.005 USD por página procesada
- **Base de datos**: Se crea automáticamente al iniciar el backend

## 📚 Más Ayuda

- [README.md](README.md) - Documentación completa
- [QUICKSTART.md](QUICKSTART.md) - Guía rápida
- [NOTAS_IMPORTANTES.md](NOTAS_IMPORTANTES.md) - Troubleshooting detallado
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) - Documentación de API

## 🎉 ¡Listo!

Si todos los pasos funcionan, tu aplicación está lista para usar.

// Este archivo se utiliza solo para el despliegue en Run On Now (RON)
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const port = process.env.PORT || 5000;

// Servir archivos estáticos desde la carpeta dist (generada por Vite)
app.use(express.static(join(__dirname, 'dist')));

// Manejar cualquier solicitud que no coincida con los archivos estáticos
app.get('*', (req, res) => {
  // Si la solicitud comienza con /api, permitir que pase al backend
  if (req.path.startsWith('/api')) {
    return;
  }
  
  // De lo contrario, enviar el archivo index.html para que React Router maneje la ruta
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`LIVE: La aplicación está ejecutándose en el puerto ${port}`);
  console.log(`URL: https://${process.env.REPL_SLUG}--${process.env.REPL_OWNER}.repl.co`);
});
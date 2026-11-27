// backend/test-pdf.js
import fs from 'fs';
import path from 'path';
import { procesarArchivoBoletasXls } from './src/services/xlsParserService.js';
import { generarBoletaPdf } from './src/services/pdfGeneratorService.js';

const inicio = Date.now();
const rutaXls = './storage/uploads/boletas.xls';
const carpetaSalida = './storage/pdfs_generados/EMP_ESTABLE';
const regimenTexto = 'Empleados Estables';

const buffer = fs.readFileSync(rutaXls);
const { metaPlanilla, resumen, boletas } = procesarArchivoBoletasXls(buffer);

console.log('📊 Resumen del Excel:', resumen);
console.log('📅 Periodo detectado:', { ...metaPlanilla, regimenNombre: regimenTexto });
console.log(`⏳ Generando ${boletas.length} PDFs para ${regimenTexto.toUpperCase()}...`);

for (const boleta of boletas) {
  const nombreArchivo = `${metaPlanilla.anio}_${String(metaPlanilla.mes).padStart(2, '0')}_${boleta.dni}.pdf`;
  const rutaPdf = path.join(carpetaSalida, nombreArchivo);

  await generarBoletaPdf({
    boleta: { ...boleta, regimen: regimenTexto },
    metaPlanilla,
    regimenNombre: regimenTexto,
    grupoNombre: regimenTexto,
    rutaSalida: rutaPdf,
  });
}

const segundos = ((Date.now() - inicio) / 1000).toFixed(2);
console.log(`✅ Listo: ${boletas.length} PDFs generados en ${segundos}s dentro de "${carpetaSalida}"`);
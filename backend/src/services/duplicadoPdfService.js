// backend/src/services/duplicadoPdfService.js

import fs from 'fs/promises';
import path from 'path';
import {
  PDFDocument,
  StandardFonts,
  rgb,
} from 'pdf-lib';

/**
 * Genera una copia visualmente marcada como DUPLICADO.
 *
 * - No modifica el PDF original.
 * - No vuelve a firmar el documento.
 * - No guarda archivos temporales.
 * - Aplica el sello a todas las páginas.
 */
export async function generarPdfDuplicado(rutaPdfFirmado) {
  if (!rutaPdfFirmado) {
    throw new Error('No se indicó la ruta del PDF firmado.');
  }

  const rutaResuelta = path.isAbsolute(rutaPdfFirmado)
    ? rutaPdfFirmado
    : path.resolve(process.cwd(), rutaPdfFirmado);

  let archivoOriginal;

  try {
    archivoOriginal = await fs.readFile(rutaResuelta);
  } catch {
    throw new Error('No se encontró el PDF firmado original.');
  }

  let pdf;

  try {
    pdf = await PDFDocument.load(archivoOriginal);
  } catch {
    throw new Error(
      'No se pudo abrir el PDF firmado para generar el duplicado.'
    );
  }

  const fuente = await pdf.embedFont(StandardFonts.HelveticaBold);

  const rojo = rgb(0.80, 0.05, 0.05);

  for (const pagina of pdf.getPages()) {
    const { width, height } = pagina.getSize();

    const selloAncho = 155;
    const selloAlto = 36;
    const margenDerecho = 25;
    const margenInferior = 25;

    const x = Math.max(15, width - selloAncho - margenDerecho);
    const y = margenInferior;

    const texto = 'DUPLICADO';
    const tamanoTexto = 17;

    const anchoTexto = fuente.widthOfTextAtSize(
      texto,
      tamanoTexto
    );

    pagina.drawRectangle({
      x,
      y,
      width: selloAncho,
      height: selloAlto,
      borderColor: rojo,
      borderWidth: 2,
    });

    pagina.drawText(texto, {
      x: x + (selloAncho - anchoTexto) / 2,
      y: y + 10,
      size: tamanoTexto,
      font: fuente,
      color: rojo,
    });
  }

  const pdfDuplicado = await pdf.save();

  return Buffer.from(pdfDuplicado);
}

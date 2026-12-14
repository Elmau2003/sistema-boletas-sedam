
// backend/src/services/pdfGeneratorService.js
import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const MESES = [
  '', 'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

const PALETA = {
  azulOscuro: '#0b3c6d',
  azulMedio: '#1d5fa7',
  celesteTexto: '#0284c7',
  celesteSuave: '#e0f2fe',
  celesteBorde: '#7dd3fc',
  blanco: '#ffffff',
  grisTexto: '#334155',
  grisMuted: '#64748b',
  grisBorde: '#cbd5e1',
  grisCabecera: '#e2e8f0',
  grisTotal: '#f1f5f9',
  grisZebra: '#f8fafc',
};

function formatoMoneda(valor) {
  const num = Number(valor);
  const seguro = Number.isFinite(num) ? num : 0;
  return seguro.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function numeroMenorMil(n) {
  const unidades = [
    '', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE',
    'OCHO', 'NUEVE', 'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE',
    'QUINCE', 'DIECISEIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE',
    'VEINTE', 'VEINTIUNO', 'VEINTIDOS', 'VEINTITRES', 'VEINTICUATRO',
    'VEINTICINCO', 'VEINTISEIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE',
  ];

  const decenas = [
    '', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA',
    'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA',
  ];

  const centenas = [
    '', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS',
    'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS',
  ];

  if (n === 0) return '';
  if (n === 100) return 'CIEN';
  if (n < 30) return unidades[n];

  if (n < 100) {
    const decena = Math.floor(n / 10);
    const unidad = n % 10;
    return unidad === 0
      ? decenas[decena]
      : `${decenas[decena]} Y ${unidades[unidad]}`;
  }

  const centena = Math.floor(n / 100);
  const resto = n % 100;
  return resto === 0
    ? centenas[centena]
    : `${centenas[centena]} ${numeroMenorMil(resto)}`;
}

function apocoparUno(texto) {
  return texto.replace(/UNO$/, 'UN');
}

function numeroALetras(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return 'CERO Y 00/100 Soles';

  // Se trabaja en céntimos para evitar errores de redondeo decimal.
  const centimosTotales = Math.round(Math.abs(numero) * 100);
  const entero = Math.floor(centimosTotales / 100);
  const centimos = centimosTotales % 100;

  if (entero > 999999999) {
    throw new RangeError('El importe excede el límite admitido para convertirlo a letras.');
  }

  const convertirEntero = (n) => {
    if (n === 0) return 'CERO';

    const partes = [];
    const millones = Math.floor(n / 1000000);
    const miles = Math.floor((n % 1000000) / 1000);
    const resto = n % 1000;

    if (millones > 0) {
      partes.push(
        millones === 1
          ? 'UN MILLON'
          : `${apocoparUno(numeroMenorMil(millones))} MILLONES`
      );
    }

    if (miles > 0) {
      partes.push(
        miles === 1
          ? 'MIL'
          : `${apocoparUno(numeroMenorMil(miles))} MIL`
      );
    }

    if (resto > 0) {
      partes.push(numeroMenorMil(resto));
    }

    return partes.join(' ');
  };

  const letras = apocoparUno(convertirEntero(entero));
  const signo = numero < 0 ? 'MENOS ' : '';

  return `${signo}${letras} Y ${String(centimos).padStart(2, '0')}/100 Soles`;
}

function formatoFechaCorta(fecha) {
  if (!fecha) return '-';
  if (fecha instanceof Date && !Number.isNaN(fecha.getTime())) {
    const d = String(fecha.getDate()).padStart(2, '0');
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const y = fecha.getFullYear();
    return `${d}.${m}.${y}`;
  }
  const texto = String(fecha).trim();
  const isoMatch = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}.${isoMatch[2]}.${isoMatch[1]}`;
  }
  return texto;
}

export function generarBoletaPdf({
  boleta = {},
  metaPlanilla = {},
  regimenNombre,
  grupoNombre,
  rutaSalida,
}) {
  return new Promise((resolve, reject) => {
    if (!rutaSalida) {
      reject(new Error('Debe especificarse rutaSalida para generar el PDF.'));
      return;
    }

    fs.mkdirSync(path.dirname(rutaSalida), { recursive: true });

    const doc = new PDFDocument({ size: 'A4', margin: 30, autoFirstPage: false });
    const stream = fs.createWriteStream(rutaSalida);

    let settled = false;
    const fail = (err) => {
      if (!settled) {
        settled = true;
        stream.destroy();
        fs.rmSync(rutaSalida, { force: true });
        reject(err);
      }
    };

    stream.on('finish', () => {
      if (!settled) {
        settled = true;
        resolve(rutaSalida);
      }
    });

    stream.on('error', fail);
    doc.on('error', fail);
    doc.pipe(stream);

    doc.addPage({ size: 'A4', margin: 30 });

    const margenX = 30;
    const anchoUtil = doc.page.width - margenX * 2; // 535.28 pt en A4
    const etiquetaRegimen = (regimenNombre || grupoNombre || boleta.regimen || '-').toUpperCase();
    const mesNum = Number(metaPlanilla.mes);
    const mesTexto = mesNum >= 1 && mesNum <= 12 ? MESES[mesNum] : '';

    // =========================================================================
    // 1. CABECERA SUPERIOR: EMPLEADOR, PERIODO Y RECUADRO FIRMAONPE
    // =========================================================================
    const topY = 26;
    const anchoFirma = 165;
    const altoFirma = 42;
    const firmaX = margenX + anchoUtil - anchoFirma;
    const anchoIzq = firmaX - margenX - 8;

    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor(PALETA.azulOscuro)
      .text('E.P.S. SEDAM HUANCAYO S.A.', margenX, topY, {
        width: anchoIzq,
        lineBreak: false,
      });

    doc
      .font('Helvetica')
      .fontSize(7.3)
      .fillColor(PALETA.grisTexto)
      .text('RUC: 20121796857  |  JR. JUNIN Nº 987 - HUANCAYO', margenX, topY + 13, {
        width: anchoIzq,
        lineBreak: false,
      })
      .text('DS N° 003-2010-TR; DS N° 017-2001-TR  |  Régimen Laboral: 728', margenX, topY + 23, {
        width: anchoIzq,
        lineBreak: false,
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(PALETA.celesteTexto)
      .text(
        `BOLETA DE PAGO  —  AÑO: ${metaPlanilla.anio || '-'}   MES: ${mesTexto || '-'}`,
        margenX,
        topY + 34.5,
        {
          width: anchoIzq,
          lineBreak: false,
        }
      );

    const firmaRectX = 422.28;
    const firmaRectY = 22;
    const firmaRectAncho = 148;
    const firmaRectAlto = 39;

    doc
      .roundedRect(firmaRectX, firmaRectY, firmaRectAncho, firmaRectAlto, 2)
      .dash(2.5, { space: 2 })
      .stroke(PALETA.grisMuted);

    doc.undash();

    doc
      .font('Helvetica')
      .fontSize(5.5)
      .fillColor(PALETA.grisMuted)
      .text('ORH - REMUNERACIONES', firmaRectX, firmaRectY + firmaRectAlto + 2, {
        width: firmaRectAncho,
        align: 'center',
        lineBreak: false,
      });

    const barraY = Math.max(topY + altoFirma + 11, firmaRectY + firmaRectAlto + 11);
    doc.rect(margenX, barraY, anchoUtil, 19).fill(PALETA.azulOscuro);
    doc
      .font('Helvetica-Bold')
      .fontSize(7.2)
      .fillColor(PALETA.blanco)
      .text(
        `${metaPlanilla.detalle || 'PLANILLA DE REMUNERACIONES'}   |   REGIMEN: ${etiquetaRegimen}`,
        margenX + 6,
        barraY + 3.5,
        { width: anchoUtil - 12, lineBreak: false, ellipsis: true }
      );
    doc
      .font('Helvetica')
      .fontSize(6.5)
      .fillColor(PALETA.celesteSuave)
      .text(
        `PERIODO: ${formatoFechaCorta(metaPlanilla.fechaDesde)} al ${formatoFechaCorta(metaPlanilla.fechaHasta)}`,
        margenX + 6,
        barraY + 11.5,
        { width: anchoUtil - 12, lineBreak: false, ellipsis: true }
      );

    // =========================================================================
    // 2. FICHA DE DATOS DEL TRABAJADOR Y JORNADA
    // =========================================================================
    const fichaY = barraY + 23;
    const altoFicha = 80;
    doc.roundedRect(margenX, fichaY, anchoUtil, altoFicha, 3).stroke(PALETA.grisBorde);

    const dibujarCampo = (etiqueta, valor, xPos, yPos, ancho) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(6.1)
        .fillColor(PALETA.grisMuted)
        .text(etiqueta, xPos, yPos, { width: ancho, lineBreak: false });

      doc
        .font('Helvetica')
        .fontSize(7.6)
        .fillColor(PALETA.azulOscuro)
        .text(valor || '-', xPos, yPos + 7.2, { width: ancho, lineBreak: false, ellipsis: true });
    };

    // FILA 1
    dibujarCampo('CÓDIGO', boleta.codigo, margenX + 8, fichaY + 5, 50);
    dibujarCampo('DNI', boleta.dni, margenX + 62, fichaY + 5, 62);
    dibujarCampo('APELLIDOS Y NOMBRES', boleta.nombres, margenX + 128, fichaY + 5, 325);
    dibujarCampo('DÍAS LAB.', Number(boleta.diasTrabajados || 0).toFixed(2), margenX + 460, fichaY + 5, 68);

    // FILA 2
    dibujarCampo('CARGO / OCUPACIÓN', boleta.cargo, margenX + 8, fichaY + 23.5, 195);
    dibujarCampo('GRUP. OCUP.', boleta.grupoOcupacional, margenX + 208, fichaY + 23.5, 130);
    dibujarCampo('F. INGRESO', formatoFechaCorta(boleta.fechaIngreso), margenX + 344, fichaY + 23.5, 82);
    dibujarCampo('F. CESE', formatoFechaCorta(boleta.fechaCese), margenX + 432, fichaY + 23.5, 96);

    // FILA 3
    // Cada campo queda debajo de su correspondiente posición de la fila 2.
    dibujarCampo('ÁREA / DEPENDENCIA', boleta.costoCompleto || boleta.area, margenX + 8, fichaY + 42, 195);
    dibujarCampo('NIVEL', boleta.nivel, margenX + 208, fichaY + 42, 130);
    dibujarCampo('FALTAS/TARD. (H)', Number(boleta.horasTardanza || 0).toFixed(2), margenX + 344, fichaY + 42, 82);
    dibujarCampo(
      'SUSP./VACACIONES',
      boleta.motivoSuspension ||
        (Number(boleta.horasPermisos || 0) > 0
          ? `PERMISO (${Number(boleta.horasPermisos).toFixed(2)}H)`
          : '-'),
      margenX + 432,
      fichaY + 42,
      96
    );

    // FILA 4
    dibujarCampo('RÉGIMEN PENSIONARIO', boleta.afpNombre, margenX + 8, fichaY + 60.5, 110);
    dibujarCampo('CÓDIGO / CUSPP', boleta.carnetAfp, margenX + 122, fichaY + 60.5, 115);
    dibujarCampo(
      'BANCO Y CUENTA',
      `${boleta.banco || ''}${boleta.cuentaBancaria ? ` - ${boleta.cuentaBancaria}` : ''}`,
      margenX + 242,
      fichaY + 60.5,
      286
    );

    // =========================================================================
    // 3. TABLAS ECONÓMICAS (AZUL, CELESTE Y GRIS)
    // =========================================================================
    const tablaY = fichaY + altoFicha + 6;
    const altoCabecera = 16;
    const altoTotal = 18;
    const espacioPieReservado = 78;
    const alturaMaximaTabla = Math.max(120, doc.page.height - 30 - tablaY - espacioPieReservado);

    const gap = 6;
    const anchoIng = 212;
    const anchoDesc = 172;
    const anchoApor = anchoUtil - anchoIng - anchoDesc - gap * 2;

    const columnas = [
      {
        titulo: 'INGRESOS',
        items: boleta.ingresos || [],
        total: boleta.totalIngresos,
        x: margenX,
        w: anchoIng,
        cabeceraFill: PALETA.azulOscuro,
        cabeceraTexto: PALETA.blanco,
        totalColor: PALETA.azulOscuro,
      },
      {
        titulo: 'DESCUENTOS',
        items: boleta.descuentos || [],
        total: boleta.totalDescuentos,
        x: margenX + anchoIng + gap,
        w: anchoDesc,
        cabeceraFill: PALETA.celesteSuave,
        cabeceraTexto: PALETA.azulOscuro,
        totalColor: PALETA.celesteTexto,
      },
      {
        titulo: 'APORTES EMPLEADOR',
        items: boleta.aportes || [],
        total: boleta.totalAportes,
        x: margenX + anchoIng + anchoDesc + gap * 2,
        w: anchoApor,
        cabeceraFill: PALETA.grisCabecera,
        cabeceraTexto: PALETA.grisTexto,
        totalColor: PALETA.azulMedio,
      },
    ];

    const maxFilas = Math.max(
      (boleta.ingresos || []).length,
      (boleta.descuentos || []).length,
      (boleta.aportes || []).length,
      10
    );

    const disponibleFilas = Math.max(60, alturaMaximaTabla - altoCabecera - altoTotal - 8);
    const altoFila = Math.min(10.2, Math.max(6.5, disponibleFilas / maxFilas));
    const altoCuerpo = Math.min(
      Math.max(10 * 10.2 + 8, maxFilas * altoFila + 8),
      alturaMaximaTabla - altoCabecera - altoTotal
    );

    for (const col of columnas) {
      doc.rect(col.x, tablaY, col.w, altoCabecera).fillAndStroke(col.cabeceraFill, PALETA.grisBorde);
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(col.cabeceraTexto)
        .text(col.titulo, col.x + 5, tablaY + 4.5, { width: col.w - 10, lineBreak: false });

      doc.rect(col.x, tablaY + altoCabecera, col.w, altoCuerpo).stroke(PALETA.grisBorde);

      let filaY = tablaY + altoCabecera + 4;
      const limiteFilaY = tablaY + altoCabecera + altoCuerpo - altoFila + 1;
      const anchoMonto = 44;
      const anchoTexto = col.w - anchoMonto - 10;

      for (let i = 0; i < col.items.length; i++) {
        if (filaY > limiteFilaY) break;
        const item = col.items[i];

        if (i % 2 === 1) {
          doc.rect(col.x + 0.5, filaY - 1, col.w - 1, altoFila).fill(PALETA.grisZebra);
        }

        doc
          .font('Helvetica')
          .fontSize(6.5)
          .fillColor(PALETA.grisTexto)
          .text(item.descripcion, col.x + 4, filaY, {
            width: anchoTexto,
            lineBreak: false,
            ellipsis: true,
          });

        doc
          .font('Helvetica')
          .fontSize(6.7)
          .fillColor(PALETA.azulOscuro)
          .text(formatoMoneda(item.monto), col.x + col.w - anchoMonto - 4, filaY, {
            width: anchoMonto,
            align: 'right',
            lineBreak: false,
          });

        filaY += altoFila;
      }

      const totalY = tablaY + altoCabecera + altoCuerpo;
      doc.rect(col.x, totalY, col.w, altoTotal).fillAndStroke(PALETA.grisTotal, PALETA.grisBorde);

      doc
        .font('Helvetica-Bold')
        .fontSize(7)
        .fillColor(PALETA.grisTexto)
        .text(`TOTAL ${col.titulo.split(' ')[0]}`, col.x + 4, totalY + 5.5, { lineBreak: false });

      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(col.totalColor)
        .text(`S/ ${formatoMoneda(col.total)}`, col.x + col.w - 64, totalY + 5.5, {
          width: 60,
          align: 'right',
          lineBreak: false,
        });
    }

    // =========================================================================
    // 4. PIE INFERIOR: NETO A PAGAR Y NOTA LEGAL
    // =========================================================================
    const pieY = tablaY + altoCabecera + altoCuerpo + altoTotal + 8;
    const altoRecuadroNeto = 48;
    const importeLetras = numeroALetras(boleta.netoPagar);
    const anchoLetras = 226;

    doc
      .roundedRect(margenX, pieY, 250, altoRecuadroNeto, 4)
      .fillAndStroke(PALETA.celesteSuave, PALETA.celesteBorde);

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(PALETA.azulOscuro)
      .text('NETO A PAGAR (S/)', margenX + 12, pieY + 5.5, {
        lineBreak: false,
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(13.5)
      .fillColor(PALETA.azulMedio)
      .text(`S/ ${formatoMoneda(boleta.netoPagar)}`, margenX + 12, pieY + 17, {
        lineBreak: false,
      });

    // Ajusta el tamaño para que el importe en letras entre en una sola línea.
    let tamanoLetras = 6.5;
    doc.font('Helvetica');
    doc.fontSize(tamanoLetras);

    while (tamanoLetras > 5 && doc.widthOfString(importeLetras) > anchoLetras) {
      tamanoLetras = Math.max(5, tamanoLetras - 0.2);
      doc.fontSize(tamanoLetras);
    }

    doc
      .font('Helvetica')
      .fontSize(tamanoLetras)
      .fillColor(PALETA.grisTexto)
      .text(importeLetras, margenX + 12, pieY + 36, {
        width: anchoLetras,
        lineBreak: false,
        ellipsis: true,
      });

    doc
      .font('Helvetica')
      .fontSize(6.5)
      .fillColor(PALETA.grisMuted)
      .text(
        'Documento emitido conforme al D.S. N° 009-2011-TR. La firma digital incrustada tiene la misma validez y eficacia jurídica que la firma manuscrita (Ley N° 27269).',
        margenX,
        pieY + 53,
        {
          width: anchoUtil,
          lineBreak: false,
          ellipsis: true,
        }
      );

    doc.end();
  });
}

// backend/src/services/xlsParserService.js
import XLSX from 'xlsx';

function formatearFechaExcel(valor) {
  if (valor === null || valor === undefined || valor === '' || valor === '-') {
    return null;
  }

  if (typeof valor === 'number' && Number.isFinite(valor)) {
    const fecha = XLSX.SSF.parse_date_code(valor);
    if (!fecha || !fecha.y || !fecha.m || !fecha.d) return null;
    return `${fecha.y}-${String(fecha.m).padStart(2, '0')}-${String(fecha.d).padStart(2, '0')}`;
  }

  const texto = String(valor).trim();
  if (!texto) return null;
  return texto.length >= 10 ? texto.slice(0, 10) : texto;
}

function limpiarTexto(valor) {
  if (valor === null || valor === undefined) return '';
  const texto = String(valor).trim();
  return texto === '-' ? '' : texto;
}

function convertirNumero(valor, fallback = 0) {
  if (valor === null || valor === undefined || valor === '' || valor === '-') {
    return fallback;
  }
  const num = typeof valor === 'number' ? valor : Number(String(valor).replace(/,/g, '').trim());
  return Number.isFinite(num) ? num : fallback;
}

function redondear2(valor) {
  return Math.round((Number(valor || 0) + Number.EPSILON) * 100) / 100;
}

export function procesarArchivoBoletasXls(bufferArchivo) {
  if (!bufferArchivo || !Buffer.isBuffer(bufferArchivo) || bufferArchivo.length === 0) {
    throw new Error('El archivo Excel no es válido o está vacío.');
  }

  const workbook = XLSX.read(bufferArchivo, { type: 'buffer' });
  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('El archivo Excel no contiene hojas.');
  }

  const nombreHoja = workbook.SheetNames.includes('boletas2')
    ? 'boletas2'
    : workbook.SheetNames[0];

  const hoja = workbook.Sheets[nombreHoja];
  const filas = XLSX.utils.sheet_to_json(hoja, { defval: null });

  if (!filas.length) {
    throw new Error('El archivo Excel no contiene registros.');
  }

  const mapaTrabajadores = new Map();
  let metaPlanilla = null;

  for (const fila of filas) {
    const codigo = limpiarTexto(fila.codtra);
    if (!codigo) continue;

    if (!metaPlanilla) {
      const fDesde = formatearFechaExcel(fila.fdesde);
      const partesFecha = fDesde ? fDesde.split('-') : [];
      const anioParsed = partesFecha[0] ? Number(partesFecha[0]) : NaN;
      const mesParsed = partesFecha[1] ? Number(partesFecha[1]) : NaN;

      metaPlanilla = {
        anio: Number.isInteger(anioParsed) && anioParsed >= 2000 ? anioParsed : new Date().getFullYear(),
        mes: Number.isInteger(mesParsed) && mesParsed >= 1 && mesParsed <= 12 ? mesParsed : new Date().getMonth() + 1,
        fechaDesde: fDesde,
        fechaHasta: formatearFechaExcel(fila.fhasta),
        fechaAprobacion: formatearFechaExcel(fila.faproba),
        fechaPago: formatearFechaExcel(fila.fpago),
        codigoPlanillaRegimen: limpiarTexto(fila.codplla) || null,
        detalle: limpiarTexto(fila.comentario) || 'PLANILLA DE REMUNERACIONES',
        fuenteFinanciamiento: limpiarTexto(fila.fuente),
        regimenNombre: limpiarTexto(fila.desclase),
      };
    }

    if (!mapaTrabajadores.has(codigo)) {
      const dniRaw = String(fila.dni ?? '').replace(/\.0+$/, '').replace(/\D/g, '').trim();
      const costoCodigo = limpiarTexto(fila.codcencos) || null;
      const areaNombre = limpiarTexto(fila.descosto);

      mapaTrabajadores.set(codigo, {
        codigo,
        dni: dniRaw ? dniRaw.padStart(8, '0') : '',
        nombres: limpiarTexto(fila.nomtrabaj),
        cargo: limpiarTexto(fila.descargo),
        area: areaNombre,
        costoCodigo,
        costoCompleto: costoCodigo && areaNombre ? `${costoCodigo} - ${areaNombre}` : areaNombre,
        partida: limpiarTexto(fila.codpptal) || null,
        nivel: limpiarTexto(fila.desnivel),
        grupoOcupacional: limpiarTexto(fila.desocupa || fila.desgrupo),
        regimen: limpiarTexto(fila.desclase),
        fechaIngreso: formatearFechaExcel(fila.fingreso),
        fechaCese: formatearFechaExcel(fila.fcese),
        diasTrabajados: convertirNumero(fila.ndias, 0),
        horasExtras: convertirNumero(fila.hextras, 0),
        horasTardanza: convertirNumero(fila.htardanza, 0),
        horasPermisos: convertirNumero(fila.hpermisos, 0),
        motivoSuspension: limpiarTexto(fila.suspension) || null,
        afpNombre: limpiarTexto(fila.afp) || 'ONP',
        carnetAfp: limpiarTexto(fila.codspp) || null,
        codigoEssalud: limpiarTexto(fila.codsnp) || null,
        banco: limpiarTexto(fila.desbanco),
        cuentaBancaria: limpiarTexto(fila.ctacte),
        remuneracionBasica: convertirNumero(fila.laudo, 0),
        ingresos: [],
        descuentos: [],
        aportes: [],
        totalIngresos: 0,
        totalDescuentos: 0,
        totalAportes: 0,
        netoPagar: redondear2(convertirNumero(fila.neto, 0)),
        cuadraContablemente: false,
      });
    }

    const boleta = mapaTrabajadores.get(codigo);
    const tipo = String(fila.tipo ?? '').trim().padStart(2, '0');
    const monto = redondear2(convertirNumero(fila.importe, 0));
    const concepto = {
      codigo: String(fila.concepto ?? '').trim().padStart(3, '0'),
      descripcion: limpiarTexto(fila.desconcep),
      monto,
    };

    if (tipo === '01') {
      boleta.ingresos.push(concepto);
      boleta.totalIngresos = redondear2(boleta.totalIngresos + monto);
    } else if (tipo === '02') {
      boleta.descuentos.push(concepto);
      boleta.totalDescuentos = redondear2(boleta.totalDescuentos + monto);
    } else if (tipo === '03') {
      boleta.aportes.push(concepto);
      boleta.totalAportes = redondear2(boleta.totalAportes + monto);
    }
  }

  const boletas = Array.from(mapaTrabajadores.values()).map((b) => {
    b.totalIngresos = redondear2(b.totalIngresos);
    b.totalDescuentos = redondear2(b.totalDescuentos);
    b.totalAportes = redondear2(b.totalAportes);
    b.netoPagar = redondear2(b.netoPagar);
    const diferencia = Math.abs(redondear2(b.totalIngresos - b.totalDescuentos - b.netoPagar));
    b.cuadraContablemente = diferencia < 0.01;
    return b;
  });

  if (metaPlanilla && !metaPlanilla.regimenNombre && boletas[0]?.regimen) {
    metaPlanilla.regimenNombre = boletas[0].regimen;
  }

  const resumen = {
    totalTrabajadores: boletas.length,
    totalIngresos: redondear2(boletas.reduce((acc, b) => acc + b.totalIngresos, 0)),
    totalDescuentos: redondear2(boletas.reduce((acc, b) => acc + b.totalDescuentos, 0)),
    totalAportes: redondear2(boletas.reduce((acc, b) => acc + b.totalAportes, 0)),
    totalNeto: redondear2(boletas.reduce((acc, b) => acc + b.netoPagar, 0)),
    descuadres: boletas.filter((b) => !b.cuadraContablemente).length,
  };

  return { metaPlanilla, resumen, boletas };
}
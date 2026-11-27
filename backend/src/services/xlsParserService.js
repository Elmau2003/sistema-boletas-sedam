import XLSX from 'xlsx';

function formatearFechaExcel(valor) {
  if (!valor || valor === '-') return null;
  if (typeof valor === 'number') {
    const fecha = XLSX.SSF.parse_date_code(valor);
    if (!fecha) return null;
    return `${fecha.y}-${String(fecha.m).padStart(2, '0')}-${String(fecha.d).padStart(2, '0')}`;
  }
  const texto = String(valor).trim();
  return texto.length >= 10 ? texto.slice(0, 10) : texto;
}

function limpiarTexto(valor) {
  if (valor === null || valor === undefined) return '';
  const texto = String(valor).trim();
  return texto === '-' ? '' : texto;
}

export function procesarArchivoBoletasXls(bufferArchivo) {
  const workbook = XLSX.read(bufferArchivo, { type: 'buffer' });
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
      metaPlanilla = {
        anio: partesFecha[0] ? Number(partesFecha[0]) : new Date().getFullYear(),
        mes: partesFecha[1] ? Number(partesFecha[1]) : new Date().getMonth() + 1,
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
      const dniRaw = String(fila.dni ?? '').replace(/\.0+$/, '').trim();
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
        grupoOcupacional: limpiarTexto(fila.desgrupo),
        regimen: limpiarTexto(fila.desclase),
        fechaIngreso: formatearFechaExcel(fila.fingreso),
        fechaCese: formatearFechaExcel(fila.fcese),
        diasTrabajados: Number(fila.ndias) || 0,
        horasExtras: Number(fila.hextras) || 0,
        horasTardanza: Number(fila.htardanza) || 0,
        horasPermisos: Number(fila.hpermisos) || 0,
        motivoSuspension: limpiarTexto(fila.suspension) || null,
        afpNombre: limpiarTexto(fila.afp) || 'ONP',
        carnetAfp: limpiarTexto(fila.codspp) || null,
        codigoEssalud: limpiarTexto(fila.codsnp) || null,
        banco: limpiarTexto(fila.desbanco),
        cuentaBancaria: limpiarTexto(fila.ctacte),
        remuneracionBasica: Number(fila.laudo) || 0,
        ingresos: [],
        descuentos: [],
        aportes: [],
        totalIngresos: 0,
        totalDescuentos: 0,
        totalAportes: 0,
        netoPagar: Number(fila.neto) || 0,
        cuadraContablemente: false,
      });
    }

    const boleta = mapaTrabajadores.get(codigo);
    const tipo = String(fila.tipo ?? '').trim().padStart(2, '0');
    const concepto = {
      codigo: String(fila.concepto ?? '').trim().padStart(3, '0'),
      descripcion: limpiarTexto(fila.desconcep),
      monto: Number(fila.importe) || 0,
    };

    if (tipo === '01') {
      boleta.ingresos.push(concepto);
      boleta.totalIngresos += concepto.monto;
    } else if (tipo === '02') {
      boleta.descuentos.push(concepto);
      boleta.totalDescuentos += concepto.monto;
    } else if (tipo === '03') {
      boleta.aportes.push(concepto);
      boleta.totalAportes += concepto.monto;
    }
  }

  const boletas = Array.from(mapaTrabajadores.values()).map((b) => {
    b.totalIngresos = Number(b.totalIngresos.toFixed(2));
    b.totalDescuentos = Number(b.totalDescuentos.toFixed(2));
    b.totalAportes = Number(b.totalAportes.toFixed(2));
    const diferencia = Math.abs(b.totalIngresos - b.totalDescuentos - b.netoPagar);
    b.cuadraContablemente = diferencia < 0.01;
    return b;
  });

  if (metaPlanilla && !metaPlanilla.regimenNombre && boletas[0]?.regimen) {
    metaPlanilla.regimenNombre = boletas[0].regimen;
  }

  const resumen = {
    totalTrabajadores: boletas.length,
    totalIngresos: Number(boletas.reduce((acc, b) => acc + b.totalIngresos, 0).toFixed(2)),
    totalDescuentos: Number(boletas.reduce((acc, b) => acc + b.totalDescuentos, 0).toFixed(2)),
    totalAportes: Number(boletas.reduce((acc, b) => acc + b.totalAportes, 0).toFixed(2)),
    totalNeto: Number(boletas.reduce((acc, b) => acc + b.netoPagar, 0).toFixed(2)),
    descuadres: boletas.filter((b) => !b.cuadraContablemente).length,
  };

  return { metaPlanilla, resumen, boletas };
}
```[cite: 7, 8]

### Ejemplo de conexión completa (`xlsParserService` -> `planillaBoletaService`)

```javascript
import fs from 'fs';
import { verificarConexion } from './db.js';
import { procesarArchivoBoletasXls } from './xlsParserService.js';
import { procesarPlanillaYGenerarPdfs } from './planillaBoletaService.js';

export async function ejecutarCargaPlanilla({
  rutaXls,
  grupoId,
  usuarioId = null,
  ipOrigen = null,
}) {
  await verificarConexion();
  const buffer = fs.readFileSync(rutaXls);
  const { metaPlanilla, resumen, boletas } = procesarArchivoBoletasXls(buffer);

  const resultado = await procesarPlanillaYGenerarPdfs({
    metaPlanilla: {
      ...metaPlanilla,
      grupoId,
      archivoXlsNombre: rutaXls.split(/[/\\]/).pop(),
      rutaXlsGuardado: rutaXls,
    },
    boletasData: boletas,
    usuarioId,
    ipOrigen,
  });

  return { resumen, ...resultado };
}
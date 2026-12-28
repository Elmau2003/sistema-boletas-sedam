
// frontend/src/pages/AuditoriaPage.jsx

import React, { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  RefreshCw,
  Printer,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  CalendarDays,
  Users,
  History,
  ChevronDown,
  Mail,
  Copy,
  Building2,
  Clock,
  User,
  Globe,
  FileSpreadsheet,
} from 'lucide-react';

import {
  consultarAuditoria,
  exportarAuditoriaExcel,
} from '../api/auditoria.api';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril',
  'Mayo', 'Junio', 'Julio', 'Agosto',
  'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function TarjetaResumen({ titulo, valor, icono: Icon, color }) {
  const colores = {
    azul: 'bg-sky-50 text-sky-700',
    verde: 'bg-emerald-50 text-emerald-700',
    rojo: 'bg-rose-50 text-rose-700',
    gris: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {titulo}
        </span>
        <div className={`rounded-lg p-2 ${colores[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-2 text-2xl font-bold text-slate-900">
        {valor ?? 0}
      </div>
    </div>
  );
}

function EtiquetaEstado({ trabajador }) {
  const estado = trabajador.estado_auditoria;

  if (estado === 'SIN BOLETA') {
    return (
      <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-inset ring-rose-600/20">
        SIN BOLETA
      </span>
    );
  }

  if (estado === 'SIN HISTORIAL') {
    return (
      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-inset ring-slate-500/20">
        SIN HISTORIAL
      </span>
    );
  }

  const estadoReal = trabajador.estado_entrega || 'SIN ESTADO';

  const estilos = {
    PENDIENTE_FIRMA: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    LISTO_ENVIO: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    ENVIADO_CORREO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    REENVIADO_CORREO: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    ERROR_CORREO: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    PENDIENTE_VENTANILLA: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    ENTREGADO_VENTANILLA: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    ENTREGADO_COPIA: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${
        estilos[estadoReal] || 'bg-slate-100 text-slate-700 ring-slate-500/20'
      }`}
    >
      {estadoReal.replaceAll('_', ' ')}
    </span>
  );
}

function obtenerInfoAccion(accion) {
  const acciones = {
    CORREO_ENVIADO: {
      titulo: 'Envío por correo',
      icono: Mail,
      estilo: 'bg-emerald-50 text-emerald-700',
    },
    ERROR_CORREO: {
      titulo: 'Error de correo',
      icono: AlertCircle,
      estilo: 'bg-rose-50 text-rose-700',
    },
    REENVIO_CORREO: {
      titulo: 'Reenvío por correo',
      icono: Mail,
      estilo: 'bg-indigo-50 text-indigo-700',
    },
    ENTREGA_COPIA_VENTANILLA: {
      titulo: 'Entrega de copia física',
      icono: Copy,
      estilo: 'bg-violet-50 text-violet-700',
    },
    ENTREGADO_VENTANILLA: {
      titulo: 'Entrega en ventanilla',
      icono: Building2,
      estilo: 'bg-emerald-50 text-emerald-700',
    },
  };

  return acciones[accion] || {
    titulo: accion ? accion.replaceAll('_', ' ') : 'Movimiento registrado',
    icono: History,
    estilo: 'bg-slate-100 text-slate-700',
  };
}

function formatearFechaHora(fecha) {
  if (!fecha) return 'Fecha no disponible';

  const fechaObj = new Date(fecha);

  if (isNaN(fechaObj.getTime())) return 'Fecha no disponible';

  return fechaObj.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function HistorialMovimientos({ trabajador }) {
  const movimientos = trabajador.movimientos || [];
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(!abierto)}
        className="auditoria-no-imprimir inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-50"
      >
        <History className="h-3.5 w-3.5" />
        {movimientos.length} movimiento(s)
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${
            abierto ? 'rotate-180' : ''
          }`}
        />
      </button>

      <div className={`auditoria-detalle ${abierto ? 'auditoria-detalle-abierto' : ''}`}>
        <div className="auditoria-detalle-contenido">
          <div className="border-t border-slate-200 bg-slate-50 px-4 py-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                <History className="h-4 w-4" />
                Historial de movimientos
              </div>
              <span className="text-xs text-slate-500">
                Boleta ID: {trabajador.boleta_id}
              </span>
            </div>

            {movimientos.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-white p-3 text-center text-xs text-slate-500">
                No hay movimientos registrados para esta boleta.
              </p>
            ) : (
              <div className="space-y-2">
                {movimientos.map((movimiento) => {
                  const info = obtenerInfoAccion(movimiento.accion);
                  const Icon = info.icono;

                  return (
                    <div
                      key={movimiento.id}
                      className="rounded-lg border border-slate-200 bg-white p-3"
                    >
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-2">
                          <span className={`rounded-lg p-2 ${info.estilo}`}>
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-sm font-bold text-slate-800">
                              {info.titulo}
                            </p>
                            <p className="text-xs text-slate-400">
                              {movimiento.accion}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Clock className="h-3.5 w-3.5" />
                          {formatearFechaHora(movimiento.registradoEn)}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2">
                        <div className="flex items-start gap-2">
                          <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          <div>
                            <p className="text-xs text-slate-400">
                              Usuario responsable
                            </p>
                            <p className="text-xs font-semibold text-slate-700">
                              {movimiento.usuarioNombre || 'Usuario no identificado'}
                            </p>
                            {movimiento.usuarioRol && (
                              <p className="text-xs text-slate-500">
                                Rol: {movimiento.usuarioRol}
                              </p>
                            )}
                          </div>
                        </div>

                        {movimiento.ipOrigen && (
                          <div className="flex items-start gap-2">
                            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                            <div>
                              <p className="text-xs text-slate-400">
                                IP de origen
                              </p>
                              <p className="text-xs font-medium text-slate-700">
                                {movimiento.ipOrigen}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {movimiento.detalle && (
                        <div className="mt-2 rounded-md bg-slate-50 p-2">
                          <p className="text-xs font-semibold text-slate-500">
                            Detalle
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-xs text-slate-700">
                            {movimiento.detalle}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function FilaTrabajador({ trabajador, formatearFecha }) {
  return (
    <tr className="align-middle">
      <td className="px-4 py-3">
        <div className="font-semibold text-slate-900">
          {trabajador.nombres}
        </div>
        {trabajador.grupo_nombre && (
          <div className="text-xs text-slate-400">
            {trabajador.grupo_nombre}
          </div>
        )}
      </td>

      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
        {trabajador.dni}
        <div className="text-xs text-slate-400">
          {trabajador.codigo}
        </div>
      </td>

      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
        {formatearFecha(trabajador.fecha_ingreso_hist)}
      </td>

      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
        {formatearFecha(trabajador.fecha_cese_hist)}
      </td>

      <td className="whitespace-nowrap px-4 py-3">
        <EtiquetaEstado trabajador={trabajador} />
      </td>

      <td className="whitespace-nowrap px-4 py-3 text-center">
        {trabajador.boleta_id ? (
          <HistorialMovimientos trabajador={trabajador} />
        ) : (
          <span className="text-xs text-slate-400">Sin movimientos</span>
        )}
      </td>
    </tr>
  );
}

export function AuditoriaPage() {
  const ahora = new Date();

  const [anio, setAnio] = useState(ahora.getFullYear());
  const [mes, setMes] = useState(ahora.getMonth() + 1);
  const [auditoria, setAuditoria] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [error, setError] = useState('');

  const cargarAuditoria = async () => {
    setCargando(true);
    setError('');

    try {
      const respuesta = await consultarAuditoria({ anio, mes });
      setAuditoria(respuesta?.auditoria || null);

      if (!respuesta?.auditoria) {
        setError('El servidor no devolvió información de auditoría.');
      }
    } catch (err) {
      setAuditoria(null);
      setError(err.message || 'No se pudo cargar la auditoría.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarAuditoria();
  }, []);

  const imprimir = () => {
    window.print();
  };

  const descargarExcel = async () => {
    setExportando(true);
    setError('');

    try {
      const archivo = await exportarAuditoriaExcel({ anio, mes });

      if (!(archivo instanceof Blob) || archivo.size === 0) {
        throw new Error('El servidor no devolvió un archivo Excel válido.');
      }

      const url = window.URL.createObjectURL(archivo);
      const enlace = document.createElement('a');

      enlace.href = url;
      enlace.download = `auditoria_sedam_${anio}_${String(mes).padStart(2, '0')}.xlsx`;

      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'No se pudo descargar el Excel.');
    } finally {
      setExportando(false);
    }
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return '—';

    const fechaObj = new Date(fecha);

    if (isNaN(fechaObj.getTime())) return '—';

    return fechaObj.toLocaleDateString('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    });
  };

  const fechaGeneracion = auditoria?.generadoEn
    ? new Date(auditoria.generadoEn).toLocaleString('es-PE')
    : '';

  return (
    <div className="space-y-5">
      <style>{`
        .auditoria-detalle {
          display: none;
        }

        .auditoria-detalle-abierto {
          display: block;
        }

        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm;
          }

          body {
            background: white !important;
            color: #111827 !important;
          }

          .auditoria-no-imprimir {
            display: none !important;
          }

          .auditoria-contenido {
            max-width: none !important;
          }

          .auditoria-regimen {
            break-inside: auto;
            border: 1px solid #d1d5db !important;
            box-shadow: none !important;
            margin-bottom: 12px !important;
          }

          .auditoria-tabla {
            width: 100% !important;
            min-width: 0 !important;
            font-size: 9px !important;
          }

          .auditoria-tabla th,
          .auditoria-tabla td {
            padding: 5px 7px !important;
          }

          .auditoria-detalle {
            display: block !important;
          }

          .auditoria-detalle-contenido {
            display: block !important;
          }

          .auditoria-detalle-contenido > div {
            padding: 6px 8px !important;
          }

          .auditoria-detalle-contenido .space-y-2 {
            gap: 4px !important;
          }

          .auditoria-detalle-contenido .rounded-lg {
            break-inside: avoid;
            box-shadow: none !important;
          }

          .auditoria-detalle-contenido .text-sm {
            font-size: 9px !important;
          }

          .auditoria-detalle-contenido .text-xs {
            font-size: 8px !important;
          }

          .auditoria-regimen h3 {
            font-size: 12px !important;
          }

          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-6 w-6 text-sky-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Auditoría mensual
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Control de emisión, entrega y movimientos de las boletas.
          </p>
        </div>

        <div className="auditoria-no-imprimir flex flex-wrap gap-2">
          <button
            type="button"
            onClick={cargarAuditoria}
            disabled={cargando || exportando}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
            Actualizar
          </button>

          <button
            type="button"
            onClick={descargarExcel}
            disabled={!auditoria || cargando || exportando}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exportando ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-4 w-4" />
            )}
            {exportando ? 'Generando Excel...' : 'Exportar Excel'}
          </button>

          <button
            type="button"
            onClick={imprimir}
            disabled={!auditoria || cargando || exportando}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            <Printer className="h-4 w-4" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      <div className="auditoria-no-imprimir flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Mes
          </label>
          <select
            value={mes}
            onChange={(e) => setMes(Number(e.target.value))}
            className="h-10 min-w-44 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-sky-500 focus:outline-none"
          >
            {MESES.map((nombre, index) => (
              <option key={nombre} value={index + 1}>
                {nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Año
          </label>
          <input
            type="number"
            min="2000"
            max="2100"
            value={anio}
            onChange={(e) => setAnio(Number(e.target.value))}
            className="h-10 w-32 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-sky-500 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={cargarAuditoria}
          disabled={cargando || !Number.isInteger(anio) || anio < 2000 || anio > 2100 || mes < 1 || mes > 12}
          className="h-10 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Consultar periodo
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {cargando && !auditoria && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin text-sky-600" />
          Consultando información del periodo...
        </div>
      )}

      {auditoria && (
        <div className="auditoria-contenido space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Periodo auditado
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {MESES[mes - 1]} {anio}
                </h2>
              </div>

              <div className="text-sm text-slate-500 sm:text-right">
                <p>
                  Generado por:{' '}
                  <strong className="text-slate-700">
                    {auditoria.generadoPor}
                  </strong>
                </p>
                <p>Fecha y hora: {fechaGeneracion}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <TarjetaResumen
              titulo="Total de trabajadores"
              valor={auditoria.resumen?.total}
              icono={Users}
              color="azul"
            />
            <TarjetaResumen
              titulo="Con boleta"
              valor={auditoria.resumen?.conBoleta}
              icono={CheckCircle2}
              color="verde"
            />
            <TarjetaResumen
              titulo="Sin boleta"
              valor={auditoria.resumen?.sinBoleta}
              icono={AlertCircle}
              color="rojo"
            />
            <TarjetaResumen
              titulo="Sin historial"
              valor={auditoria.resumen?.sinHistorial}
              icono={HelpCircle}
              color="gris"
            />
          </div>

          <div className="space-y-4">
            {(auditoria.porRegimen || []).map((grupo) => (
              <section
                key={grupo.regimen}
                className="auditoria-regimen overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      {grupo.regimen}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {grupo.total} trabajador(es)
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                      Con boleta: {grupo.conBoleta}
                    </span>
                    <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700">
                      Sin boleta: {grupo.sinBoleta}
                    </span>
                    <span className="rounded-full bg-slate-200 px-2.5 py-1 text-slate-700">
                      Sin historial: {grupo.sinHistorial}
                    </span>
                  </div>
                </div>

                <div className="w-full overflow-x-auto">
                  <table className="auditoria-tabla w-full min-w-[950px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-200 bg-white text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Trabajador</th>
                        <th className="px-4 py-3">DNI / Código</th>
                        <th className="px-4 py-3">Ingreso</th>
                        <th className="px-4 py-3">Cese</th>
                        <th className="px-4 py-3">Estado</th>
                        <th className="px-4 py-3 text-center">Movimientos</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 text-sm">
                      {grupo.trabajadores.map((trabajador) => (
                        <FilaTrabajador
                          key={trabajador.codigo}
                          trabajador={trabajador}
                          formatearFecha={formatearFecha}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}

            {auditoria.trabajadores?.length === 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                No hay trabajadores que mostrar para este periodo.
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-3 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4" />
              Informe de auditoría de boletas — SEDAM Huancayo
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

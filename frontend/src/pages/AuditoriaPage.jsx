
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
} from 'lucide-react';
import { consultarAuditoria } from '../api/auditoria.api';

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
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {titulo}
        </span>
        <div className={`rounded-xl p-2 ${colores[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-3 text-3xl font-bold text-slate-900">{valor ?? 0}</div>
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
    ERROR_CORREO: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    PENDIENTE_VENTANILLA: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    ENTREGADO_VENTANILLA: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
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

export function AuditoriaPage() {
  const ahora = new Date();

  const [anio, setAnio] = useState(ahora.getFullYear());
  const [mes, setMes] = useState(ahora.getMonth() + 1);
  const [auditoria, setAuditoria] = useState(null);
  const [cargando, setCargando] = useState(false);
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

  // Formatear fechas en español (DD/MM/AAAA)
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
    <div className="space-y-6">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 12mm; }
          body { background: white !important; }
          .auditoria-no-imprimir { display: none !important; }
          .auditoria-contenido { max-width: none !important; }
          .auditoria-tabla { break-inside: avoid; }
          .auditoria-regimen { break-inside: avoid; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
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
            Verifica la emisión y el estado de las boletas por régimen laboral.
          </p>
        </div>

        <div className="auditoria-no-imprimir flex flex-wrap gap-2">
          <button
            type="button"
            onClick={cargarAuditoria}
            disabled={cargando}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
            Actualizar
          </button>

          <button
            type="button"
            onClick={imprimir}
            disabled={!auditoria || cargando}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            <Printer className="h-4 w-4" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      <div className="auditoria-no-imprimir flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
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
              <option key={nombre} value={index + 1}>{nombre}</option>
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
          disabled={cargando || !Number.isInteger(anio) || anio < 2000 || anio > 2100}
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
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin text-sky-600" />
          Consultando información del periodo...
        </div>
      )}

      {auditoria && (
        <div className="auditoria-contenido space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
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
                <p>Generado por: <strong className="text-slate-700">{auditoria.generadoPor}</strong></p>
                <p>Fecha y hora: {fechaGeneracion}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

          <div className="space-y-5">
            {(auditoria.porRegimen || []).map((grupo) => (
              <section
                key={grupo.regimen}
                className="auditoria-regimen overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-bold text-slate-900">{grupo.regimen}</h3>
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
                  <table className="w-full min-w-[900px] border-collapse text-left auditoria-tabla">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3">Trabajador</th>
                        <th className="px-4 py-3">DNI / Código</th>
                        <th className="px-4 py-3">Ingreso</th>
                        <th className="px-4 py-3">Cese</th>
                        <th className="px-4 py-3">Estado de boleta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {grupo.trabajadores.map((trabajador) => (
                        <tr key={trabajador.codigo} className="align-middle">
                          <td className="px-5 py-3">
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
                            <div className="text-xs text-slate-400">{trabajador.codigo}</div>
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
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}

            {auditoria.trabajadores?.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                No hay trabajadores que mostrar para este periodo.
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4 text-xs text-slate-400">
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

// frontend/src/pages/PlanillasPage.jsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  Upload,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  FolderArchive,
  ArrowRight,
  Layers,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { listarGrupos } from '../api/grupos.api';
import {
  descargarZipSinFirma,
  exportarZipSinFirma,
  importarPlanillaExcel,
  listarPlanillas,
} from '../api/planillas.api';
import { Modal } from '../components/ui/Modal';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const STEPS = [
  { num: 1, title: 'Subir Excel (.xls)', desc: 'Elige grupo y periodo' },
  { num: 2, title: 'Descargar .ZIP', desc: 'Obtén las boletas PDF' },
  { num: 3, title: 'Subir .ZIP Firmado', desc: 'Valida firmas digitales' },
  { num: 4, title: 'Enviar / Entregar', desc: 'Correo o ventanilla' },
];

export function PlanillasPage({ onIrAFirmas }) {
  const now = new Date();
  const [archivo, setArchivo] = useState(null);
  const [grupoSeleccionado, setGrupoSeleccionado] = useState('');
  const [anio, setAnio] = useState(now.getFullYear());
  const [mes, setMes] = useState(now.getMonth() + 1);

  const [grupos, setGrupos] = useState([]);
  const [planillas, setPlanillas] = useState([]);

  const [importing, setImporting] = useState(false);
  const [exportingId, setExportingId] = useState(null);
  const [loadingData, setLoadingData] = useState(false);

  const [alert, setAlert] = useState(null);
  const [zipModal, setZipModal] = useState(null);

  const cargarTodo = async () => {
    setLoadingData(true);
    try {
      const [resPlanillas, resGrupos] = await Promise.allSettled([
        listarPlanillas(),
        listarGrupos(),
      ]);

      if (resPlanillas.status === 'fulfilled') {
        const val = resPlanillas.value;
        const rows = Array.isArray(val) ? val : val?.planillas || val?.data || [];
        setPlanillas(rows);
      } else {
        setAlert({ type: 'error', text: resPlanillas.reason?.message || 'No se pudieron cargar las planillas.' });
      }

      if (resGrupos.status === 'fulfilled') {
        const gVal = resGrupos.value;
        const gRows = Array.isArray(gVal) ? gVal : gVal?.grupos || gVal?.data || [];
        setGrupos(gRows);
        if (gRows.length > 0 && !grupoSeleccionado) {
          setGrupoSeleccionado(String(gRows[0].id ?? gRows[0].codigo ?? ''));
        }
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  const grupoMap = useMemo(() => {
    const map = new Map();
    for (const g of grupos) {
      map.set(String(g.id), g);
      if (g.codigo) map.set(String(g.codigo), g);
    }
    return map;
  }, [grupos]);

  const resumen = useMemo(() => {
    const totalPlanillas = planillas.length;
    const totalBoletas = planillas.reduce(
      (acc, p) => acc + Number(p.total_boletas ?? p.totalBoletas ?? p.boletas_count ?? 0),
      0
    );
    const pendientesFirma = planillas.reduce(
      (acc, p) => acc + Number(p.pendientes_firma ?? p.pendientesFirma ?? 0),
      0
    );
    return { totalPlanillas, totalBoletas, pendientesFirma };
  }, [planillas]);

  const handleImportar = async (e) => {
    e.preventDefault();
    if (!archivo) {
      setAlert({ type: 'error', text: 'Primero selecciona un archivo Excel (.xlsx o .xls).' });
      return;
    }

    const grupoObj = grupoMap.get(String(grupoSeleccionado));
    const grupoId = grupoObj?.id ?? (/^\d+$/.test(String(grupoSeleccionado)) ? grupoSeleccionado : '');
    const grupoCodigo = grupoObj?.codigo ?? (!/^\d+$/.test(String(grupoSeleccionado)) ? grupoSeleccionado : '');

    setImporting(true);
    setAlert(null);

    try {
      const res = await importarPlanillaExcel({
        archivo,
        grupoId,
        grupoCodigo,
        anio,
        mes,
      });

      const createdId = res?.planillaId || res?.planilla?.id || res?.id || '';
      setAlert({
        type: 'success',
        text: `Planilla cargada con éxito${createdId ? ` (#${createdId})` : ''}. Ya puedes exportar su archivo .ZIP.`,
      });
      setArchivo(null);
      await cargarTodo();
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setImporting(false);
    }
  };

  const handleExportarZip = async (planilla) => {
    const planillaId = planilla.id;
    setExportingId(planillaId);
    setAlert(null);

    try {
      const res = await exportarZipSinFirma(planillaId, { soloPendientesFirma: true });
      const exp = res?.exportacion || res || {};
      const nombreZip = exp.nombreZip || `planilla_${planillaId}_sin_firma.zip`;
      const totalArchivos = exp.totalArchivos ?? exp.cantidad ?? '—';
      const rutaZip = exp.rutaZip || null;

      await descargarZipSinFirma(planillaId, nombreZip);

      setZipModal({
        planilla,
        planillaId,
        nombreZip,
        totalArchivos,
        rutaZip,
      });

      await cargarTodo();
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Planillas y Paquetes ZIP
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sube el archivo Excel de planilla y descarga el ZIP de boletas para firma.
          </p>
        </div>

        <button
          type="button"
          onClick={cargarTodo}
          disabled={loadingData}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-60 transition"
        >
          <RefreshCw className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`} />
          Actualizar lista
        </button>
      </div>

      {/* Stepper visual de flujo */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STEPS.map((step) => {
          const isCurrent = step.num <= 2;
          return (
            <div
              key={step.num}
              className={`flex items-center gap-3 rounded-2xl border p-3.5 transition ${
                isCurrent
                  ? 'border-sky-200 bg-sky-50/70'
                  : 'border-slate-200 bg-white opacity-80'
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isCurrent ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {step.num}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-900">{step.title}</div>
                <div className="truncate text-xs text-slate-500">{step.desc}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tarjetas de resumen */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Planillas</span>
            <Layers className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{resumen.totalPlanillas}</div>
          <p className="mt-1 text-xs text-slate-400">Cargadas en el sistema</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Boletas generadas</span>
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{resumen.totalBoletas}</div>
          <p className="mt-1 text-xs text-slate-400">PDFs listos del periodo</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Pendientes de firma</span>
            <FolderArchive className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{resumen.pendientesFirma}</div>
          <p className="mt-1 text-xs text-slate-400">Por incluir en ZIP o firmar</p>
        </div>
      </div>

      {/* Mensaje de estado */}
      {alert && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
            alert.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {alert.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          )}
          <div className="flex-1">{alert.text}</div>
        </div>
      )}

      {/* Formulario de subida de Excel */}
      <form
        onSubmit={handleImportar}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Upload className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">1. Subir archivo Excel de planilla</h2>
            <p className="text-xs text-slate-500">
              Selecciona el grupo laboral, el mes/año y tu archivo .xlsx o .xls.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Grupo laboral
            </label>
            <select
              value={grupoSeleccionado}
              onChange={(e) => setGrupoSeleccionado(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
            >
              {grupos.length === 0 ? (
                <option value="">Grupo por defecto / Todos</option>
              ) : (
                grupos.map((g) => {
                  const val = String(g.id ?? g.codigo);
                  const label = g.nombre || g.descripcion || g.codigo || `Grupo ${g.id}`;
                  return (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  );
                })
              )}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Mes
            </label>
            <select
              value={mes}
              onChange={(e) => setMes(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
            >
              {MESES.map((nombreMes, idx) => (
                <option key={nombreMes} value={idx + 1}>
                  {nombreMes}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Año
            </label>
            <input
              type="number"
              min={2020}
              max={2035}
              value={anio}
              onChange={(e) => setAnio(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-7 text-center hover:border-sky-400 hover:bg-sky-50/40 transition">
          <FileSpreadsheet className="h-8 w-8 text-sky-600 mb-2" />
          <span className="text-sm font-medium text-slate-800">
            {archivo ? archivo.name : 'Haz clic aquí para elegir tu archivo Excel (.xlsx o .xls)'}
          </span>
          <span className="mt-1 text-xs text-slate-500">
            {archivo
              ? `Tamaño: ${(archivo.size / 1024).toFixed(1)} KB`
              : 'Se generarán automáticamente las boletas en PDF al importar'}
          </span>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => setArchivo(e.target.files?.[0] || null)}
            className="hidden"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={importing}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50 transition"
          >
            <Upload className="h-4 w-4" />
            {importing ? 'Procesando Excel y PDFs...' : 'Subir e importar planilla'}
          </button>
        </div>
      </form>

      {/* Listado de planillas */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">2. Planillas disponibles para descarga ZIP</h2>
            <p className="text-xs text-slate-500">
              Genera el paquete .ZIP sin firmar de la planilla correspondiente.
            </p>
          </div>
        </div>

        {planillas.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <FolderArchive className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-700">No hay planillas cargadas todavía</p>
            <p className="mt-1 text-xs text-slate-500">
              Sube tu primer archivo Excel arriba para comenzar.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3.5">Planilla / Periodo</th>
                  <th className="px-6 py-3.5">Grupo</th>
                  <th className="px-6 py-3.5">Boletas</th>
                  <th className="px-6 py-3.5">Estado</th>
                  <th className="px-6 py-3.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {planillas.map((p) => {
                  const mesNombre = MESES[(Number(p.mes) || 1) - 1] || p.mes;
                  const grupoTexto =
                    p.grupo_nombre ||
                    p.grupo?.nombre ||
                    grupoMap.get(String(p.grupo_id))?.nombre ||
                    'General';
                  const totalBoletas = p.total_boletas ?? p.totalBoletas ?? p.boletas_count ?? '—';

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 font-semibold text-slate-900">
                          <Calendar className="h-4 w-4 text-slate-400" />
                          <span>{mesNombre} {p.anio}</span>
                        </div>
                        <div className="text-xs text-slate-400">Código interno #{p.id}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-700">{grupoTexto}</td>
                      <td className="px-6 py-4 font-medium text-slate-800">{totalBoletas}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20">
                          {p.estado || 'LISTA'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleExportarZip(p)}
                          disabled={exportingId === p.id}
                          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {exportingId === p.id ? 'Preparando ZIP...' : 'Generar ZIP'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de resultado ZIP */}
      <Modal
        open={Boolean(zipModal)}
        onClose={() => setZipModal(null)}
        title="Paquete ZIP listo para firma"
        subtitle="El archivo ZIP con las boletas en PDF se ha preparado para descarga."
      >
        {zipModal && (
          <div className="space-y-4">
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-1.5 text-sm">
              <div className="flex items-center gap-2 font-semibold text-sky-950">
                <Sparkles className="h-4 w-4 text-sky-600" />
                <span>{zipModal.nombreZip}</span>
              </div>
              <div className="text-xs text-sky-800">
                Boletas incluidas: <strong>{zipModal.totalArchivos}</strong>
              </div>
              {zipModal.rutaZip && (
                <div className="pt-1 font-mono text-[11px] text-sky-900/80 break-all">
                  Servidor: {zipModal.rutaZip}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => descargarZipSinFirma(zipModal.planillaId, zipModal.nombreZip)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Descargar .ZIP
              </button>
              {onIrAFirmas && (
                <button
                  type="button"
                  onClick={() => {
                    setZipModal(null);
                    onIrAFirmas();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
                >
                  Ir a Subir ZIP Firmado
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
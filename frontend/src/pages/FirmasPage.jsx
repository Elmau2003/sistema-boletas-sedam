// frontend/src/pages/FirmasPage.jsx
import React, { useEffect, useState } from 'react';
import {
  FileCheck2,
  Upload,
  FolderArchive,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { listarPlanillas } from '../api/planillas.api';
import { importarFirmasZip } from '../api/boletas.api';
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

export function FirmasPage({ onIrADistribucion }) {
  const [planillas, setPlanillas] = useState([]);
  const [planillaSeleccionada, setPlanillaSeleccionada] = useState('');
  const [archivoZip, setArchivoZip] = useState(null);
  const [exigirMarcaFirmado, setExigirMarcaFirmado] = useState(true);

  const [loadingPlanillas, setLoadingPlanillas] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);
  const [resultadoModal, setResultadoModal] = useState(null);

  const cargarPlanillas = async () => {
    setLoadingPlanillas(true);
    try {
      const data = await listarPlanillas();
      const rows = Array.isArray(data) ? data : data?.planillas || data?.data || [];
      setPlanillas(rows);
      if (rows.length > 0 && !planillaSeleccionada) {
        setPlanillaSeleccionada(String(rows[0].id));
      }
    } catch (err) {
      setAlert({ type: 'error', text: err.message || 'No se pudieron cargar las planillas.' });
    } finally {
      setLoadingPlanillas(false);
    }
  };

  useEffect(() => {
    cargarPlanillas();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!archivoZip) {
      setAlert({ type: 'error', text: 'Selecciona el archivo .ZIP con las boletas firmadas.' });
      return;
    }

    setSubmitting(true);
    setAlert(null);

    try {
      const res = await importarFirmasZip({
        archivo: archivoZip,
        planillaId: planillaSeleccionada,
        exigirMarcaFirmado,
      });

      const detalle =
        res?.reporte ||
        res?.resultado ||
        res?.resumen ||
        res?.data?.reporte ||
        res?.data ||
        res ||
        {};

      const firmadasCount = Array.isArray(detalle.importados)
        ? detalle.importados.length
        : Number(detalle.firmadas ?? detalle.procesadas ?? 0);

      const omitidosCount = Array.isArray(detalle.omitidos)
        ? detalle.omitidos.length
        : Number(detalle.omitidosCount ?? 0);

      const erroresCount = Array.isArray(detalle.errores)
        ? detalle.errores.length
        : Number(detalle.erroresCount ?? 0);

      const observadasCount = omitidosCount + erroresCount;
      const totalEnZip = detalle.totalEnZip ?? firmadasCount + observadasCount;

      setResultadoModal({
        firmadas: firmadasCount,
        observadas: observadasCount,
        totalEnZip,
        mensaje:
          res?.mensaje ||
          res?.message ||
          `Se revisaron ${totalEnZip} PDF(s) del paquete ZIP firmado.`,
        raw: detalle,
      });

      setAlert({
        type: 'success',
        text: `ZIP firmado importado y validado correctamente (${firmadasCount} boleta(s) firmada(s)). Ya puedes pasar a Correo y Ventanilla.`,
      });
      setArchivoZip(null);
      await cargarPlanillas();
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Importar Boletas Firmadas (.ZIP)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sube el archivo comprimido con los PDFs ya firmados para registrarlos en el sistema.
          </p>
        </div>

        <button
          type="button"
          onClick={cargarPlanillas}
          disabled={loadingPlanillas}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-60 transition"
        >
          <RefreshCw className={`h-4 w-4 ${loadingPlanillas ? 'animate-spin' : ''}`} />
          Actualizar planillas
        </button>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STEPS.map((step) => {
          const isCurrent = step.num === 3;
          const isDone = step.num < 3;
          return (
            <div
              key={step.num}
              className={`flex items-center gap-3 rounded-2xl border p-3.5 transition ${
                isCurrent
                  ? 'border-sky-300 bg-sky-50/80 ring-1 ring-sky-200'
                  : isDone
                  ? 'border-emerald-200/80 bg-emerald-50/40'
                  : 'border-slate-200 bg-white opacity-80'
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isCurrent
                    ? 'bg-sky-600 text-white'
                    : isDone
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600'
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

      {/* Alerta */}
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

      {/* Formulario de subida de ZIP firmado */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <FileCheck2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">3. Subir paquete .ZIP firmado</h2>
            <p className="text-xs text-slate-500">
              Elige la planilla correspondiente y adjunta el archivo .ZIP generado tras firmar.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Planilla de destino
            </label>
            <select
              value={planillaSeleccionada}
              onChange={(e) => setPlanillaSeleccionada(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
            >
              {planillas.length === 0 ? (
                <option value="">Detectar automáticamente desde el ZIP</option>
              ) : (
                planillas.map((p) => {
                  const mesNombre = MESES[(Number(p.mes) || 1) - 1] || p.mes;
                  const grupoTexto = p.grupo_nombre || p.grupo?.nombre || 'General';
                  return (
                    <option key={p.id} value={String(p.id)}>
                      {mesNombre} {p.anio} — {grupoTexto} ({p.estado || 'LISTA'})
                    </option>
                  );
                })
              )}
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 shrink-0 text-sky-600" />
                <div>
                  <div className="text-sm font-medium text-slate-800">Exigir marca de firma digital</div>
                  <div className="text-xs text-slate-500">Verifica que el PDF contenga firma válida</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={exigirMarcaFirmado}
                onChange={(e) => setExigirMarcaFirmado(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
            </label>
          </div>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center hover:border-sky-400 hover:bg-sky-50/40 transition">
          <FolderArchive className="h-9 w-9 text-sky-600 mb-2" />
          <span className="text-sm font-medium text-slate-800">
            {archivoZip ? archivoZip.name : 'Haz clic aquí para seleccionar el archivo .ZIP firmado'}
          </span>
          <span className="mt-1 text-xs text-slate-500">
            {archivoZip
              ? `Tamaño: ${(archivoZip.size / (1024 * 1024)).toFixed(2)} MB`
              : 'Sube el archivo comprimido (.zip) con los PDFs firmados'}
          </span>
          <input
            type="file"
            accept=".zip,application/zip"
            onChange={(e) => setArchivoZip(e.target.files?.[0] || null)}
            className="hidden"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {onIrADistribucion && (
            <button
              type="button"
              onClick={onIrADistribucion}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-sky-700"
            >
              Ir directo a Correo y Ventanilla
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50 transition"
          >
            <Upload className="h-4 w-4" />
            {submitting ? 'Validando y subiendo .ZIP...' : 'Subir ZIP firmado'}
          </button>
        </div>
      </form>

      {/* Modal de resumen de importación de firmas */}
      <Modal
        open={Boolean(resultadoModal)}
        onClose={() => setResultadoModal(null)}
        title="Resultado de importación de firmas"
        subtitle={resultadoModal?.mensaje}
      >
        {resultadoModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Boletas firmadas
                </div>
                <div className="mt-1 text-2xl font-bold text-emerald-950">
                  {resultadoModal.firmadas}
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                  Observadas / Pendientes
                </div>
                <div className="mt-1 text-2xl font-bold text-amber-950">
                  {resultadoModal.observadas}
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-500">
              Total de PDFs revisados en el ZIP: <strong>{resultadoModal.totalEnZip}</strong>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setResultadoModal(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cerrar
              </button>
              {onIrADistribucion && (
                <button
                  type="button"
                  onClick={() => {
                    setResultadoModal(null);
                    onIrADistribucion();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
                >
                  Ir a Correo y Ventanilla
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
// frontend/src/pages/DistribucionPage.jsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  Send,
  Mail,
  Store,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { listarPlanillas } from '../api/planillas.api';
import {
  enviarCorreoLote,
  entregarBoletaVentanilla,
  listarBoletasEnviadas,
  listarBoletasVentanilla,
} from '../api/boletas.api';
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

export function DistribucionPage() {
  const [planillas, setPlanillas] = useState([]);
  const [planillaSeleccionada, setPlanillaSeleccionada] = useState('');
  const [limiteCorreo, setLimiteCorreo] = useState(50);

  const [subTab, setSubTab] = useState('ventanilla'); // 'ventanilla' | 'enviadas'
  const [boletasVentanilla, setBoletasVentanilla] = useState([]);
  const [boletasEnviadas, setBoletasEnviadas] = useState([]);
  const [busqueda, setBusqueda] = useState('');

  const [loading, setLoading] = useState(false);
  const [sendingBatch, setSendingBatch] = useState(false);
  const [confirmBatchOpen, setConfirmBatchOpen] = useState(false);
  const [entregaModal, setEntregaModal] = useState(null);
  const [entregandoId, setEntregandoId] = useState(null);
  const [resumenCorreoModal, setResumenCorreoModal] = useState(null);
  const [alert, setAlert] = useState(null);

  const cargarTodo = async (planillaIdActual = planillaSeleccionada) => {
    setLoading(true);
    try {
      const params = planillaIdActual ? { planillaId: planillaIdActual } : {};
      const [resPlanillas, resVent, resEnv] = await Promise.allSettled([
        listarPlanillas(),
        listarBoletasVentanilla(params),
        listarBoletasEnviadas(params),
      ]);

      if (resPlanillas.status === 'fulfilled') {
        const pVal = resPlanillas.value;
        const pRows = Array.isArray(pVal) ? pVal : pVal?.planillas || pVal?.data || [];
        setPlanillas(pRows);
        if (pRows.length > 0 && !planillaIdActual) {
          setPlanillaSeleccionada(String(pRows[0].id));
        }
      }

      if (resVent.status === 'fulfilled') {
        const vVal = resVent.value;
        setBoletasVentanilla(
          Array.isArray(vVal) ? vVal : vVal?.boletas || vVal?.ventanilla || vVal?.data || []
        );
      }

      if (resEnv.status === 'fulfilled') {
        const eVal = resEnv.value;
        setBoletasEnviadas(
          Array.isArray(eVal) ? eVal : eVal?.boletas || eVal?.enviadas || eVal?.data || []
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarTodo(planillaSeleccionada);
  }, [planillaSeleccionada]);

  const planillaActiva = useMemo(
    () => planillas.find((p) => String(p.id) === String(planillaSeleccionada)) || null,
    [planillas, planillaSeleccionada]
  );

  const listaVisible = useMemo(() => {
    const origen = subTab === 'ventanilla' ? boletasVentanilla : boletasEnviadas;
    const q = busqueda.trim().toLowerCase();
    if (!q) return origen;
    return origen.filter((b) => {
      const texto = [
        b.dni,
        b.trabajador_dni,
        b.trabajador_codigo,
        b.codigo,
        b.nombres,
        b.trabajador_nombre,
        b.nombre_archivo_pdf,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return texto.includes(q);
    });
  }, [subTab, boletasVentanilla, boletasEnviadas, busqueda]);

  const handleConfirmarEnvioLote = async () => {
    if (!planillaSeleccionada) {
      setAlert({ type: 'error', text: 'Selecciona una planilla antes de enviar correos.' });
      setConfirmBatchOpen(false);
      return;
    }

    setSendingBatch(true);
    setAlert(null);

    try {
      const res = await enviarCorreoLote({
        planillaId: planillaSeleccionada,
        limite: limiteCorreo,
      });

      const detalle = res?.resultado || res?.resumen || res?.reporte || res?.data || res || {};
      const enviadosCount = Array.isArray(detalle.enviados)
        ? detalle.enviados.length
        : Number(detalle.enviados ?? detalle.exitosos ?? detalle.procesados ?? 0);
      const fallidosCount = Array.isArray(detalle.fallidos)
        ? detalle.fallidos.length
        : Number(detalle.fallidos ?? detalle.erroresCount ?? detalle.sinCorreo ?? 0);

      setConfirmBatchOpen(false);
      setResumenCorreoModal({
        enviados: enviadosCount,
        fallidos: fallidosCount,
        mensaje: res?.mensaje || res?.message || 'Envío de correos en lote ejecutado.',
      });
      setAlert({
        type: 'success',
        text: 'Lote de correos procesado correctamente.',
      });
      await cargarTodo(planillaSeleccionada);
    } catch (err) {
      setConfirmBatchOpen(false);
      setAlert({ type: 'error', text: err.message });
    } finally {
      setSendingBatch(false);
    }
  };

  const handleConfirmarEntregaVentanilla = async () => {
    if (!entregaModal) return;
    const boletaId = entregaModal.id;
    setEntregandoId(boletaId);
    setAlert(null);

    try {
      await entregarBoletaVentanilla(boletaId, {
        observacion: entregaModal.observacion?.trim() || 'Entregado en ventanilla',
      });
      setEntregaModal(null);
      setAlert({
        type: 'success',
        text: `Entrega registrada para ${entregaModal.nombres || entregaModal.trabajador_nombre || `Boleta #${boletaId}`}.`,
      });
      await cargarTodo(planillaSeleccionada);
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setEntregandoId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Distribución por Correo y Ventanilla
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Envía las boletas firmadas por correo electrónico o registra entregas presenciales.
          </p>
        </div>

        <button
          type="button"
          onClick={() => cargarTodo(planillaSeleccionada)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-60 transition"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Actualizar estado
        </button>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STEPS.map((step) => {
          const isCurrent = step.num === 4;
          const isDone = step.num < 4;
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

      {/* Tarjeta de envío masivo por correo */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">4. Envío masivo por correo electrónico</h2>
            <p className="text-xs text-slate-500">
              Selecciona la planilla y envía las boletas firmadas asignadas a correo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Planilla a distribuir
            </label>
            <select
              value={planillaSeleccionada}
              onChange={(e) => setPlanillaSeleccionada(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
            >
              {planillas.length === 0 ? (
                <option value="">Sin planillas disponibles</option>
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

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Máximo por lote
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={limiteCorreo}
              onChange={(e) => setLimiteCorreo(Number(e.target.value) || 50)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={!planillaSeleccionada || sendingBatch}
            onClick={() => setConfirmBatchOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50 transition"
          >
            <Send className="h-4 w-4" />
            {sendingBatch ? 'Enviando correos...' : 'Enviar correos en lote'}
          </button>
        </div>
      </div>

      {/* Panel de Ventanilla y Enviadas */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-6 py-4 md:flex-row md:items-center">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab('ventanilla')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                subTab === 'ventanilla'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              Ventanilla ({boletasVentanilla.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('enviadas')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                subTab === 'enviadas'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Enviadas / Entregadas ({boletasEnviadas.length})
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por DNI, nombre o código..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {listaVisible.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <UserCheck className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-700">
              {subTab === 'ventanilla'
                ? 'No hay boletas pendientes en ventanilla para este filtro'
                : 'No hay boletas enviadas o entregadas para este filtro'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Cambia de planilla o limpia el texto de búsqueda.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3.5">Trabajador</th>
                  <th className="px-6 py-3.5">DNI / Código</th>
                  <th className="px-6 py-3.5">Estado</th>
                  {subTab === 'ventanilla' && (
                    <th className="px-6 py-3.5 text-right">Acción</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {listaVisible.map((b) => {
                  const nombre = b.nombres || b.trabajador_nombre || 'Trabajador';
                  const dni = b.dni || b.trabajador_dni || '—';
                  const codigo = b.trabajador_codigo || b.codigo || '';
                  const estado =
                    b.estado_entrega ||
                    b.estado ||
                    (subTab === 'enviadas' ? 'ENTREGADA' : 'VENTANILLA');

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4 font-semibold text-slate-900">{nombre}</td>
                      <td className="px-6 py-4 text-slate-600">
                        {dni}{' '}
                        {codigo ? (
                          <span className="text-xs text-slate-400">({codigo})</span>
                        ) : null}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                            subTab === 'enviadas'
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                              : 'bg-amber-50 text-amber-700 ring-amber-600/20'
                          }`}
                        >
                          {estado}
                        </span>
                      </td>
                      {subTab === 'ventanilla' && (
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            disabled={entregandoId === b.id}
                            onClick={() =>
                              setEntregaModal({
                                ...b,
                                nombres: nombre,
                                observacion: 'Entregado en ventanilla',
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            {entregandoId === b.id ? 'Registrando...' : 'Registrar entrega'}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de confirmación de envío masivo */}
      <Modal
        open={confirmBatchOpen}
        onClose={() => setConfirmBatchOpen(false)}
        title="Confirmar envío de correos en lote"
        subtitle="Se enviarán las boletas firmadas asignadas a correo electrónico."
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-1 text-sky-950">
            <div>
              <strong>Planilla:</strong>{' '}
              {planillaActiva
                ? `${MESES[(Number(planillaActiva.mes) || 1) - 1] || planillaActiva.mes} ${
                    planillaActiva.anio
                  } — ${planillaActiva.grupo_nombre || 'General'}`
                : 'Seleccionada'}
            </div>
            <div className="text-xs text-sky-800">
              Límite configurado para este lote: <strong>{limiteCorreo}</strong> boletas.
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setConfirmBatchOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={sendingBatch}
              onClick={handleConfirmarEnvioLote}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {sendingBatch ? 'Enviando...' : 'Confirmar y enviar'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal de resumen de envío por correo */}
      <Modal
        open={Boolean(resumenCorreoModal)}
        onClose={() => setResumenCorreoModal(null)}
        title="Resultado del envío por correo"
        subtitle={resumenCorreoModal?.mensaje}
      >
        {resumenCorreoModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Correos enviados
                </div>
                <div className="mt-1 text-2xl font-bold text-emerald-950">
                  {resumenCorreoModal.enviados}
                </div>
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-rose-700">
                  Con observación / error
                </div>
                <div className="mt-1 text-2xl font-bold text-rose-950">
                  {resumenCorreoModal.fallidos}
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setResumenCorreoModal(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Listo
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal de confirmación de entrega en ventanilla */}
      <Modal
        open={Boolean(entregaModal)}
        onClose={() => setEntregaModal(null)}
        title="Confirmar entrega en ventanilla"
        subtitle="Verifica el trabajador y registra la entrega presencial."
      >
        {entregaModal && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Sparkles className="h-4 w-4 text-sky-600" />
                <span>{entregaModal.nombres}</span>
              </div>
              <div className="text-xs text-slate-600">
                DNI: <strong>{entregaModal.dni || '—'}</strong>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Observación (opcional)
              </label>
              <input
                type="text"
                value={entregaModal.observacion || ''}
                onChange={(e) =>
                  setEntregaModal((prev) => ({ ...prev, observacion: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEntregaModal(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={entregandoId === entregaModal.id}
                onClick={handleConfirmarEntregaVentanilla}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4" />
                {entregandoId === entregaModal.id ? 'Registrando...' : 'Confirmar entrega'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
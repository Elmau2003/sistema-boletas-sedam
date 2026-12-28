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
  Eye,
  Printer,
  RotateCcw,
  FileText,
} from 'lucide-react';

import { listarPlanillas } from '../api/planillas.api';

import {
  enviarCorreoLote,
  entregarBoletaVentanilla,
  listarBoletasEnviadas,
  listarBoletasVentanilla,
  obtenerPdfBoletaBlob,
  obtenerPdfDuplicadoBlob,
  reenviarBoleta,
} from '../api/boletas.api';

import { Modal } from '../components/ui/Modal';

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const STEPS = [
  { num: 1, title: 'Subir Excel (.xls)', desc: 'Elige grupo y periodo' },
  { num: 2, title: 'Descargar .ZIP', desc: 'Obtén las boletas PDF' },
  { num: 3, title: 'Subir .ZIP Firmado', desc: 'Valida firmas digitales' },
  { num: 4, title: 'Enviar / Entregar', desc: 'Correo o ventanilla' },
];

function normalizarBoletas(rows = []) {
  return rows.map((b, idx) => {
    const idReal =
      b?.id ??
      b?.boleta_id ??
      b?.boletaId ??
      b?.id_boleta ??
      null;

    return {
      ...b,
      _id: idReal,
      _rowKey:
        idReal !== null && idReal !== undefined
          ? `boleta-${idReal}`
          : `row-${idx}`,
    };
  });
}

function tieneAutorizacionCorreo(boleta) {
  return (
    boleta?.autorizo_envio_digital === true ||
    boleta?.autorizo_envio_digital === 1 ||
    boleta?.autorizo_envio_digital === 'true'
  );
}

function tieneCorreoValido(boleta) {
  const correo = String(
    boleta?.trabajador_correo ||
    boleta?.correo ||
    boleta?.correo_destino ||
    ''
  ).trim();

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

function obtenerCorreo(boleta) {
  return (
    boleta?.trabajador_correo ||
    boleta?.correo ||
    boleta?.correo_destino ||
    ''
  );
}

function obtenerNombre(boleta) {
  return (
    boleta?.nombres ||
    boleta?.trabajador_nombre ||
    'Trabajador'
  );
}

function obtenerEstado(boleta, subTab) {
  return (
    boleta?.estado_entrega ||
    boleta?.estado ||
    (subTab === 'enviadas' ? 'ENTREGADA' : 'VENTANILLA')
  );
}

export function DistribucionPage() {
  const [planillas, setPlanillas] = useState([]);
  const [planillaSeleccionada, setPlanillaSeleccionada] = useState('');
  const [limiteCorreo, setLimiteCorreo] = useState(50);

  const [subTab, setSubTab] = useState('ventanilla');
  const [boletasVentanilla, setBoletasVentanilla] = useState([]);
  const [boletasEnviadas, setBoletasEnviadas] = useState([]);
  const [busqueda, setBusqueda] = useState('');

  const [loading, setLoading] = useState(false);
  const [erroresCarga, setErroresCarga] = useState([]);
  const [sendingBatch, setSendingBatch] = useState(false);
  const [confirmBatchOpen, setConfirmBatchOpen] = useState(false);

  const [entregaModal, setEntregaModal] = useState(null);
  const [entregandoId, setEntregandoId] = useState(null);

  const [reenvioModal, setReenvioModal] = useState(null);
  const [reenviandoId, setReenviandoId] = useState(null);

  const [visorPdf, setVisorPdf] = useState(null);
  const [cargandoPdfId, setCargandoPdfId] = useState(null);

  const [resumenCorreoModal, setResumenCorreoModal] = useState(null);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    return () => {
      if (visorPdf?.url) {
        window.URL.revokeObjectURL(visorPdf.url);
      }
    };
  }, [visorPdf?.url]);

  // --------------------------------------------------
  // CARGA DE INFORMACIÓN
  // --------------------------------------------------

  const cargarTodo = async (
    planillaIdActual = planillaSeleccionada
  ) => {
    setLoading(true);
    setErroresCarga([]);

    const params = planillaIdActual
      ? { planilla_id: planillaIdActual }
      : {};

    try {
      const [resPlanillas, resVent, resEnv] =
        await Promise.allSettled([
          listarPlanillas(),
          listarBoletasVentanilla(params),
          listarBoletasEnviadas(params),
        ]);

      const errores = [];

      if (resPlanillas.status === 'fulfilled') {
        const pVal = resPlanillas.value;

        const pRows = Array.isArray(pVal)
          ? pVal
          : pVal?.planillas || pVal?.data || [];

        setPlanillas(pRows);

        if (pRows.length > 0 && !planillaIdActual) {
          setPlanillaSeleccionada(String(pRows[0].id));
        }
      } else {
        errores.push(
          `Planillas: ${
            resPlanillas.reason?.message ||
            'No se pudieron cargar'
          }`
        );
      }

      if (resVent.status === 'fulfilled') {
        const vVal = resVent.value;

        const vRows = Array.isArray(vVal)
          ? vVal
          : vVal?.boletas ||
            vVal?.ventanilla ||
            vVal?.data ||
            [];

        setBoletasVentanilla(normalizarBoletas(vRows));
      } else {
        errores.push(
          `Ventanilla: ${
            resVent.reason?.message ||
            'No se pudieron cargar'
          }`
        );
      }

      if (resEnv.status === 'fulfilled') {
        const eVal = resEnv.value;

        const eRows = Array.isArray(eVal)
          ? eVal
          : eVal?.boletas ||
            eVal?.enviadas ||
            eVal?.data ||
            [];

        setBoletasEnviadas(normalizarBoletas(eRows));
      } else {
        errores.push(
          `Enviadas: ${
            resEnv.reason?.message ||
            'No se pudieron cargar'
          }`
        );
      }

      setErroresCarga(errores);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarTodo(planillaSeleccionada);
  }, [planillaSeleccionada]);

  const planillaActiva = useMemo(
    () =>
      planillas.find(
        (p) =>
          String(p.id) === String(planillaSeleccionada)
      ) || null,
    [planillas, planillaSeleccionada]
  );

  const listaVisible = useMemo(() => {
    const origen =
      subTab === 'ventanilla'
        ? boletasVentanilla
        : boletasEnviadas;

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
        b.estado_entrega,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return texto.includes(q);
    });
  }, [
    subTab,
    boletasVentanilla,
    boletasEnviadas,
    busqueda,
  ]);

  // --------------------------------------------------
  // VISOR DE PDF
  // --------------------------------------------------

  const abrirVisorPdf = async (boleta, tipo = 'ORIGINAL') => {
    const boletaId = boleta?._id ?? boleta?.id;

    if (!boletaId) {
      setAlert({
        type: 'error',
        text: 'No se encontró el identificador de la boleta.',
      });

      return;
    }

    setCargandoPdfId(boletaId);
    setAlert(null);

    try {
      const blob =
        tipo === 'DUPLICADO'
          ? await obtenerPdfDuplicadoBlob(boleta)
          : await obtenerPdfBoletaBlob(boleta);

      if (visorPdf?.url) {
        window.URL.revokeObjectURL(visorPdf.url);
      }

      const url = window.URL.createObjectURL(blob);
      const nombre = obtenerNombre(boleta);

      const tituloDocumento =
        tipo === 'DUPLICADO'
          ? 'DUPLICADO'
          : boleta?.nombre_archivo_pdf || 'Boleta PDF';

      setVisorPdf({
        url,
        titulo: `${nombre} — ${tituloDocumento}`,
        tipo,
        boleta,
      });
    } catch (err) {
      setAlert({
        type: 'error',
        text:
          err.message ||
          'No se pudo abrir el documento PDF.',
      });
    } finally {
      setCargandoPdfId(null);
    }
  };

  const cerrarVisorPdf = () => {
    if (visorPdf?.url) {
      window.URL.revokeObjectURL(visorPdf.url);
    }

    setVisorPdf(null);
  };

  const handleImprimirVisor = () => {
    const iframe = document.getElementById(
      'visor-boleta-iframe'
    );

    if (iframe?.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } else if (visorPdf?.url) {
      window.open(
        visorPdf.url,
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  // --------------------------------------------------
  // ENVÍO MASIVO
  // --------------------------------------------------

  const handleConfirmarEnvioLote = async () => {
    if (!planillaSeleccionada) {
      setAlert({
        type: 'error',
        text: 'Selecciona una planilla antes de enviar correos.',
      });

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

      const detalle =
        res?.resultado ||
        res?.resumen ||
        res?.reporte ||
        res?.data ||
        res ||
        {};

      const enviadosCount = Array.isArray(detalle.enviados)
        ? detalle.enviados.length
        : Number(
            detalle.enviados ??
            detalle.exitosos ??
            detalle.procesados ??
            0
          );

      const erroresCount = Array.isArray(detalle.errores)
        ? detalle.errores.length
        : Array.isArray(detalle.fallidos)
          ? detalle.fallidos.length
          : Number(
              detalle.erroresCount ??
              detalle.fallidos ??
              detalle.sinCorreo ??
              0
            );

      setConfirmBatchOpen(false);

      setResumenCorreoModal({
        enviados: enviadosCount,
        fallidos: erroresCount,
        mensaje:
          res?.mensaje ||
          res?.message ||
          'Envío de correos en lote ejecutado.',
      });

      setAlert({
        type: 'success',
        text: 'Lote de correos procesado correctamente.',
      });

      await cargarTodo(planillaSeleccionada);
    } catch (err) {
      setConfirmBatchOpen(false);

      setAlert({
        type: 'error',
        text:
          err.message ||
          'No se pudo ejecutar el envío masivo.',
      });
    } finally {
      setSendingBatch(false);
    }
  };

  // --------------------------------------------------
  // ENTREGA ORIGINAL EN VENTANILLA
  // --------------------------------------------------

  const abrirModalEntrega = (boleta) => {
    setEntregaModal({
      ...boleta,
      nombres: obtenerNombre(boleta),
      observacion: 'Entregado en ventanilla',
    });
  };

  const handleConfirmarEntregaVentanilla = async () => {
    const boletaId =
      entregaModal?._id ?? entregaModal?.id;

    if (!boletaId) {
      setAlert({
        type: 'error',
        text: 'No se encontró el identificador de la boleta.',
      });

      return;
    }

    setEntregandoId(boletaId);
    setAlert(null);

    try {
      await entregarBoletaVentanilla(boletaId, {
        observacion:
          entregaModal.observacion?.trim() ||
          'Entregado en ventanilla',
      });

      const nombre = obtenerNombre(entregaModal);

      setEntregaModal(null);

      setAlert({
        type: 'success',
        text: `Entrega original registrada para ${nombre}.`,
      });

      await cargarTodo(planillaSeleccionada);
    } catch (err) {
      setAlert({
        type: 'error',
        text:
          err.message ||
          'No se pudo registrar la entrega.',
      });
    } finally {
      setEntregandoId(null);
    }
  };

  // --------------------------------------------------
  // SOLICITUD DE COPIA
  // --------------------------------------------------

  const abrirModalCopia = (boleta) => {
    const autorizado = tieneAutorizacionCorreo(boleta);
    const correoValido = tieneCorreoValido(boleta);

    const canalInicial =
      autorizado && correoValido
        ? 'CORREO'
        : 'VENTANILLA';

    setReenvioModal({
      ...boleta,
      nombres: obtenerNombre(boleta),
      canal: canalInicial,
      observacion: 'Solicitud de copia de boleta',
    });
  };

  const handleConfirmarReenvio = async () => {
    const boletaId =
      reenvioModal?._id ?? reenvioModal?.id;

    if (!boletaId) {
      setAlert({
        type: 'error',
        text: 'No se encontró el identificador de la boleta.',
      });

      return;
    }

    const canal = reenvioModal.canal || 'VENTANILLA';

    if (canal === 'CORREO') {
      if (!tieneAutorizacionCorreo(reenvioModal)) {
        setAlert({
          type: 'error',
          text:
            'El trabajador no tiene autorización para recibir boletas por correo.',
        });

        return;
      }

      if (!tieneCorreoValido(reenvioModal)) {
        setAlert({
          type: 'error',
          text:
            'El trabajador no tiene un correo electrónico válido registrado.',
        });

        return;
      }
    }

    setReenviandoId(boletaId);
    setAlert(null);

    try {
      await reenviarBoleta(boletaId, {
        canal,
        motivo:
          reenvioModal.observacion?.trim() ||
          'Solicitud de copia de boleta',
      });

      const nombre = obtenerNombre(reenvioModal);

      const correo = obtenerCorreo(reenvioModal);

      setReenvioModal(null);

      setAlert({
        type: 'success',
        text:
          canal === 'CORREO'
            ? `La copia duplicada fue enviada por correo a ${correo}.`
            : `La entrega de la copia duplicada fue registrada para ${nombre}.`,
      });

      await cargarTodo(planillaSeleccionada);
    } catch (err) {
      setAlert({
        type: 'error',
        text:
          err.message ||
          'No se pudo procesar la solicitud de copia.',
      });
    } finally {
      setReenviandoId(null);
    }
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="space-y-6">

      {/* ENCABEZADO */}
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
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${
              loading ? 'animate-spin' : ''
            }`}
          />
          Actualizar estado
        </button>
      </div>

      {/* STEPPER */}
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
                <div className="truncate text-sm font-semibold text-slate-900">
                  {step.title}
                </div>

                <div className="truncate text-xs text-slate-500">
                  {step.desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ALERTAS */}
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

      {erroresCarga.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="mb-2 flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4" />
            Algunas listas no pudieron actualizarse
          </div>

          <ul className="list-inside list-disc space-y-1 text-xs">
            {erroresCarga.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ENVÍO MASIVO */}
      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Mail className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-semibold text-slate-900">
              4. Envío masivo por correo electrónico
            </h2>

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
              onChange={(e) =>
                setPlanillaSeleccionada(e.target.value)
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
            >
              {planillas.length === 0 ? (
                <option value="">Sin planillas disponibles</option>
              ) : (
                planillas.map((p) => {
                  const mesNombre =
                    MESES[(Number(p.mes) || 1) - 1] || p.mes;

                  const grupoTexto =
                    p.grupo_nombre ||
                    p.grupo?.nombre ||
                    'General';

                  return (
                    <option
                      key={p.id}
                      value={String(p.id)}
                    >
                      {mesNombre} {p.anio} — {grupoTexto} (
                      {p.estado || 'LISTA'})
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
              onChange={(e) =>
                setLimiteCorreo(Number(e.target.value) || 50)
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={!planillaSeleccionada || sendingBatch}
            onClick={() => setConfirmBatchOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />

            {sendingBatch
              ? 'Enviando correos...'
              : 'Enviar correos en lote'}
          </button>
        </div>
      </div>

      {/* LISTAS DE VENTANILLA Y ENVIADAS */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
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
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {listaVisible.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <UserCheck className="mx-auto mb-2 h-10 w-10 text-slate-300" />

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
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3.5">Trabajador</th>
                  <th className="px-6 py-3.5">DNI / Código</th>
                  <th className="px-6 py-3.5">Estado</th>
                  <th className="px-6 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-sm">
                {listaVisible.map((b) => {
                  const nombre = obtenerNombre(b);

                  const dni =
                    b.dni || b.trabajador_dni || '—';

                  const codigo =
                    b.trabajador_codigo || b.codigo || '';

                  const estado = obtenerEstado(b, subTab);

                  return (
                    <tr
                      key={b._rowKey}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        {nombre}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {dni}{' '}
                        {codigo ? (
                          <span className="text-xs text-slate-400">
                            ({codigo})
                          </span>
                        ) : null}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                            estado === 'REENVIADO_CORREO' ||
                            estado === 'ENTREGADO_COPIA' ||
                            estado === 'ENVIADO_CORREO' ||
                            estado === 'ENTREGADO_VENTANILLA'
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                              : 'bg-amber-50 text-amber-700 ring-amber-600/20'
                          }`}
                        >
                          {estado}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        {subTab === 'ventanilla' ? (
                          <button
                            type="button"
                            disabled={
                              !b._id ||
                              entregandoId === b._id
                            }
                            onClick={() => abrirModalEntrega(b)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            Registrar entrega
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={
                              !b._id ||
                              reenviandoId === b._id
                            }
                            onClick={() => abrirModalCopia(b)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Solicitar copia
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* VISOR PDF */}
      <Modal
        open={Boolean(visorPdf)}
        onClose={cerrarVisorPdf}
        title={
          visorPdf?.tipo === 'DUPLICADO'
            ? 'Vista previa de copia duplicada'
            : 'Vista previa de boleta PDF'
        }
        subtitle={visorPdf?.titulo}
        priority
      >
        {visorPdf && (
          <div className="space-y-4">
            {visorPdf.tipo === 'DUPLICADO' && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <FileText className="h-4 w-4 shrink-0" />
                Este documento contiene el sello DUPLICADO en sus páginas.
              </div>
            )}

            <div className="h-[65vh] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <iframe
                id="visor-boleta-iframe"
                src={visorPdf.url}
                title={visorPdf.titulo}
                className="h-full w-full"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleImprimirVisor}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
              >
                <Printer className="h-4 w-4" />
                Imprimir {visorPdf.tipo === 'DUPLICADO' ? 'copia' : 'boleta'}
              </button>

              <button
                type="button"
                onClick={cerrarVisorPdf}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* CONFIRMAR ENVÍO MASIVO */}
      <Modal
        open={confirmBatchOpen}
        onClose={() => setConfirmBatchOpen(false)}
        title="Confirmar envío de correos en lote"
        subtitle="Se enviarán las boletas firmadas asignadas a correo electrónico."
      >
        <div className="space-y-4 text-sm">
          <div className="space-y-1 rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-sky-950">
            <div>
              <strong>Planilla:</strong>{' '}
              {planillaActiva
                ? `${
                    MESES[
                      (Number(planillaActiva.mes) || 1) - 1
                    ] || planillaActiva.mes
                  } ${planillaActiva.anio} — ${
                    planillaActiva.grupo_nombre || 'General'
                  }`
                : 'Seleccionada'}
            </div>

            <div className="text-xs text-sky-800">
              Límite configurado para este lote:{' '}
              <strong>{limiteCorreo}</strong> boletas.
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

              {sendingBatch
                ? 'Enviando...'
                : 'Confirmar y enviar'}
            </button>
          </div>
        </div>
      </Modal>

      {/* RESUMEN DE ENVÍO */}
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

      {/* MODAL DE ENTREGA ORIGINAL */}
      <Modal
        open={Boolean(entregaModal)}
        onClose={() => setEntregaModal(null)}
        title="Registrar entrega en ventanilla"
        subtitle="Verifica al trabajador, revisa o imprime la boleta original y registra la entrega."
      >
        {entregaModal && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <Sparkles className="h-4 w-4 text-sky-600" />
                  <span>{entregaModal.nombres}</span>
                </div>

                <div className="text-xs text-slate-600">
                  DNI: <strong>{entregaModal.dni || entregaModal.trabajador_dni || '—'}</strong>
                </div>
              </div>

              <button
                type="button"
                disabled={
                  cargandoPdfId ===
                  (entregaModal._id ?? entregaModal.id)
                }
                onClick={() =>
                  abrirVisorPdf(entregaModal, 'ORIGINAL')
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
              >
                <Eye className="h-3.5 w-3.5 text-sky-600" />
                {cargandoPdfId ===
                (entregaModal._id ?? entregaModal.id)
                  ? 'Abriendo...'
                  : 'Ver / Imprimir original'}
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Observación (opcional)
              </label>

              <input
                type="text"
                value={entregaModal.observacion || ''}
                onChange={(e) =>
                  setEntregaModal((prev) => ({
                    ...prev,
                    observacion: e.target.value,
                  }))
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
                disabled={
                  entregandoId ===
                  (entregaModal._id ?? entregaModal.id)
                }
                onClick={handleConfirmarEntregaVentanilla}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4" />

                {entregandoId ===
                (entregaModal._id ?? entregaModal.id)
                  ? 'Registrando...'
                  : 'Confirmar entrega'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL DE SOLICITUD DE COPIA */}
      <Modal
        open={Boolean(reenvioModal)}
        onClose={() => setReenvioModal(null)}
        title="Solicitar copia de boleta"
        subtitle="La copia se genera con el sello DUPLICADO. El documento original firmado no se modifica."
      >
        {reenvioModal && (
          <div className="space-y-4 text-sm">

            {/* DATOS DEL TRABAJADOR */}
            <div className="space-y-2 rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-sky-950">
              <div className="font-semibold">
                {reenvioModal.nombres}
              </div>

              <div className="text-xs text-sky-800">
                DNI:{' '}
                <strong>
                  {reenvioModal.dni ||
                    reenvioModal.trabajador_dni ||
                    '—'}
                </strong>
              </div>

              <div className="text-xs text-sky-800">
                Correo:{' '}
                <strong>
                  {obtenerCorreo(reenvioModal) || 'No registrado'}
                </strong>
              </div>

              <div className="text-xs text-sky-800">
                Autorización digital:{' '}
                <strong>
                  {tieneAutorizacionCorreo(reenvioModal)
                    ? 'Autorizado'
                    : 'No autorizado'}
                </strong>
              </div>
            </div>

            {/* DOCUMENTO DUPLICADO */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <FileText className="h-5 w-5" />
                  </div>

                  <div>
                    <div className="font-semibold text-slate-900">
                      Copia de boleta
                    </div>

                    <div className="text-xs text-slate-500">
                      PDF con sello DUPLICADO
                    </div>
                  </div>
                </div>

                <span className="rounded-md border border-rose-300 px-2 py-1 text-xs font-bold tracking-wide text-rose-700">
                  DUPLICADO
                </span>
              </div>

              <button
                type="button"
                disabled={
                  cargandoPdfId ===
                  (reenvioModal._id ?? reenvioModal.id)
                }
                onClick={() =>
                  abrirVisorPdf(reenvioModal, 'DUPLICADO')
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                <Eye className="h-4 w-4 text-sky-600" />

                {cargandoPdfId ===
                (reenvioModal._id ?? reenvioModal.id)
                  ? 'Generando vista previa...'
                  : 'Ver / Imprimir PDF duplicado'}
              </button>
            </div>

            {/* CANAL */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Canal de atención
              </label>

              <select
                value={reenvioModal.canal || 'VENTANILLA'}
                onChange={(e) =>
                  setReenvioModal((prev) => ({
                    ...prev,
                    canal: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                <option
                  value="CORREO"
                  disabled={
                    !tieneAutorizacionCorreo(reenvioModal) ||
                    !tieneCorreoValido(reenvioModal)
                  }
                >
                  Enviar copia por correo electrónico
                </option>

                <option value="VENTANILLA">
                  Entregar copia físicamente
                </option>
              </select>

              {!tieneAutorizacionCorreo(reenvioModal) && (
                <p className="mt-2 text-xs text-rose-600">
                  El trabajador no tiene autorización para recibir boletas por correo. La copia solo puede atenderse por ventanilla.
                </p>
              )}

              {tieneAutorizacionCorreo(reenvioModal) &&
                !tieneCorreoValido(reenvioModal) && (
                  <p className="mt-2 text-xs text-amber-600">
                    El trabajador tiene autorización digital, pero no tiene un correo válido registrado.
                  </p>
                )}
            </div>

            {/* MOTIVO */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Motivo / Observación
              </label>

              <input
                type="text"
                value={reenvioModal.observacion || ''}
                onChange={(e) =>
                  setReenvioModal((prev) => ({
                    ...prev,
                    observacion: e.target.value,
                  }))
                }
                placeholder="Ej. Solicitud de copia del trabajador"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              />
            </div>

            {/* AVISO SEGÚN CANAL */}
            {reenvioModal.canal === 'VENTANILLA' ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                  <p>
                    Primero revisa e imprime el PDF duplicado. Después confirma la entrega para registrar la operación y su auditoría.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
                Se enviará el PDF duplicado adjunto al correo autorizado del trabajador. El envío se registrará en la auditoría.
              </div>
            )}

            {/* BOTONES */}
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReenvioModal(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={
                  reenviandoId ===
                    (reenvioModal._id ?? reenvioModal.id) ||
                  (
                    reenvioModal.canal === 'CORREO' &&
                    (
                      !tieneAutorizacionCorreo(reenvioModal) ||
                      !tieneCorreoValido(reenvioModal)
                    )
                  )
                }
                onClick={handleConfirmarReenvio}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />

                {reenviandoId ===
                (reenvioModal._id ?? reenvioModal.id)
                  ? 'Procesando...'
                  : reenvioModal.canal === 'CORREO'
                    ? 'Enviar copia por correo'
                    : 'Registrar entrega de copia'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
// frontend/src/pages/TrabajadoresPage.jsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Search,
  Mail,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  UserPlus,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import {
  actualizarTrabajador,
  crearTrabajador,
  listarTrabajadores,
} from '../api/trabajadores.api';
import { Modal } from '../components/ui/Modal';

const FORM_VACIO_CREAR = {
  codigo: '',
  dni: '',
  nombres: '',
  correo: '',
  telefono: '',
  area: '',
  cargo: '',
  autorizo_envio_digital: false,
  nro_solicitud_digital: '',
  fecha_solicitud_digital: '',
  activo: true,
};

export function TrabajadoresPage() {
  const [trabajadores, setTrabajadores] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos'); // 'todos' | 'activos' | 'inactivos'
  const [filtroDigital, setFiltroDigital] = useState('todos'); // 'todos' | 'si' | 'no'

  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const [editModal, setEditModal] = useState(null);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  const [crearOpen, setCrearOpen] = useState(false);
  const [formCrear, setFormCrear] = useState(FORM_VACIO_CREAR);
  const [creando, setCreando] = useState(false);

  const cargarTrabajadores = async (textoBusqueda = busqueda) => {
    setLoading(true);
    try {
      const params = {};
      if (textoBusqueda.trim()) params.buscar = textoBusqueda.trim();
      if (filtroEstado === 'activos') params.activo = 'true';
      if (filtroEstado === 'inactivos') params.activo = 'false';

      const data = await listarTrabajadores(params);
      const rows = Array.isArray(data) ? data : data?.trabajadores || data?.data || [];
      setTrabajadores(rows);
    } catch (err) {
      setAlert({ type: 'error', text: err.message || 'No se pudieron cargar los trabajadores.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarTrabajadores(busqueda);
    }, 250);
    return () => clearTimeout(timer);
  }, [busqueda, filtroEstado]);

  const listaFiltrada = useMemo(() => {
    return trabajadores.filter((t) => {
      if (filtroDigital === 'si' && !t.autorizo_envio_digital) return false;
      if (filtroDigital === 'no' && Boolean(t.autorizo_envio_digital)) return false;
      return true;
    });
  }, [trabajadores, filtroDigital]);

  const abrirEdicion = (t) => {
    setEditModal({
      codigo: t.codigo,
      dni: t.dni || '',
      nombres: t.nombres || '',
      correo: t.correo || '',
      telefono: t.telefono || '',
      area: t.area || '',
      cargo: t.cargo || '',
      autorizo_envio_digital: Boolean(t.autorizo_envio_digital),
      nro_solicitud_digital: t.nro_solicitud_digital || '',
      fecha_solicitud_digital: t.fecha_solicitud_digital
        ? String(t.fecha_solicitud_digital).slice(0, 10)
        : '',
      activo: t.activo !== false,
    });
  };

  const handleGuardarEdicion = async (e) => {
    e.preventDefault();
    if (!editModal?.codigo) return;

    const correoLimpio = editModal.correo.trim();
    if (editModal.autorizo_envio_digital && !correoLimpio) {
      setAlert({
        type: 'error',
        text: 'Ingresa un correo electrónico antes de activar el envío digital.',
      });
      return;
    }

    setGuardandoEdicion(true);
    setAlert(null);

    try {
      await actualizarTrabajador(editModal.codigo, {
        correo: correoLimpio || null,
        telefono: editModal.telefono.trim() || null,
        area: editModal.area.trim() || null,
        cargo: editModal.cargo.trim() || null,
        autorizo_envio_digital: Boolean(editModal.autorizo_envio_digital),
        nro_solicitud_digital: editModal.nro_solicitud_digital.trim() || null,
        fecha_solicitud_digital: editModal.fecha_solicitud_digital || null,
        activo: Boolean(editModal.activo),
      });

      setEditModal(null);
      setAlert({
        type: 'success',
        text: `Datos actualizados para ${editModal.nombres} (${editModal.codigo}).`,
      });
      await cargarTrabajadores(busqueda);
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const handleCrearTrabajador = async (e) => {
    e.preventDefault();
    if (!formCrear.codigo.trim() || !formCrear.dni.trim() || !formCrear.nombres.trim()) {
      setAlert({ type: 'error', text: 'Código, DNI y nombres son obligatorios.' });
      return;
    }

    setCreando(true);
    setAlert(null);

    try {
      await crearTrabajador({
        codigo: formCrear.codigo.trim(),
        dni: formCrear.dni.trim(),
        nombres: formCrear.nombres.trim(),
        correo: formCrear.correo.trim() || null,
        telefono: formCrear.telefono.trim() || null,
        area: formCrear.area.trim() || null,
        cargo: formCrear.cargo.trim() || null,
        autorizo_envio_digital: Boolean(formCrear.autorizo_envio_digital),
        nro_solicitud_digital: formCrear.nro_solicitud_digital.trim() || null,
        fecha_solicitud_digital: formCrear.fecha_solicitud_digital || null,
        activo: Boolean(formCrear.activo),
      });

      setCrearOpen(false);
      setFormCrear(FORM_VACIO_CREAR);
      setAlert({
        type: 'success',
        text: `Trabajador ${formCrear.nombres.trim()} registrado correctamente.`,
      });
      await cargarTrabajadores(busqueda);
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setCreando(false);
    }
  };

  return (
    <div className="w-full max-w-full space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Gestión de Trabajadores
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Actualiza correos electrónicos, activa el envío digital de boletas y gestiona datos del padrón.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-start gap-2.5 sm:justify-end">
          <button
            type="button"
            onClick={() => cargarTrabajadores(busqueda)}
            disabled={loading}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-60 transition"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={() => setCrearOpen(true)}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 transition"
          >
            <UserPlus className="h-4 w-4" />
            <span>Nuevo trabajador</span>
          </button>
        </div>
      </div>

      {/* Alerta */}
      {alert && (
        <div
          className={`flex items-center gap-3 rounded-2xl border p-4 text-sm ${
            alert.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {alert.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
          )}
          <div className="flex-1">{alert.text}</div>
        </div>
      )}

      {/* Filtros y tabla */}
      <div className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, DNI o código..."
              className="h-9 w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:justify-end">
            <select
              value={filtroDigital}
              onChange={(e) => setFiltroDigital(e.target.value)}
              className="h-9 rounded-xl border border-slate-300 bg-white px-3 font-medium text-slate-700 focus:border-sky-500 focus:outline-none"
            >
              <option value="todos">Envío digital: Todos</option>
              <option value="si">Solo con envío digital activo</option>
              <option value="no">Sin envío digital (Ventanilla)</option>
            </select>

            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="h-9 rounded-xl border border-slate-300 bg-white px-3 font-medium text-slate-700 focus:border-sky-500 focus:outline-none"
            >
              <option value="todos">Estado: Todos</option>
              <option value="activos">Solo activos</option>
              <option value="inactivos">Solo inactivos</option>
            </select>

            <span className="whitespace-nowrap px-2 font-semibold text-slate-500">
              {listaFiltrada.length} registro(s)
            </span>
          </div>
        </div>

        {listaFiltrada.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <Users className="mb-2 h-10 w-10 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              No se encontraron trabajadores con los filtros actuales
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Prueba limpiando la búsqueda o cambiando los filtros.
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Trabajador</th>
                  <th className="px-5 py-3.5">DNI / Código</th>
                  <th className="px-5 py-3.5">Correo electrónico</th>
                  <th className="px-5 py-3.5 text-center">Envío digital</th>
                  <th className="px-5 py-3.5 text-center">Estado</th>
                  <th className="px-5 py-3.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {listaFiltrada.map((t) => {
                  const digitalActivo = Boolean(t.autorizo_envio_digital);
                  const estaActivo = t.activo !== false;

                  return (
                    <tr key={t.codigo} className="align-middle hover:bg-slate-50/70 transition">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{t.nombres}</div>
                        {t.grupo_nombre && (
                          <div className="text-xs text-slate-400">{t.grupo_nombre}</div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                        {t.dni} <span className="text-xs text-slate-400">({t.codigo})</span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {t.correo ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="break-all">{t.correo}</span>
                          </span>
                        ) : (
                          <span className="text-xs italic text-slate-400">Sin correo</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center justify-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                            digitalActivo
                              ? 'bg-sky-50 text-sky-700 ring-sky-600/20'
                              : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                          }`}
                        >
                          {digitalActivo ? 'CORREO ACTIVO' : 'VENTANILLA'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center justify-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                            estaActivo
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                              : 'bg-rose-50 text-rose-700 ring-rose-600/20'
                          }`}
                        >
                          {estaActivo ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => abrirEdicion(t)}
                          className="inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
                        >
                          <Pencil className="h-3.5 w-3.5 text-sky-600" />
                          <span>Editar / Correo</span>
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

      {/* Modal de edición de trabajador */}
      <Modal
        open={Boolean(editModal)}
        onClose={() => setEditModal(null)}
        title="Editar datos y envío de boletas"
        subtitle={editModal ? `${editModal.nombres} — DNI ${editModal.dni} (${editModal.codigo})` : ''}
      >
        {editModal && (
          <form onSubmit={handleGuardarEdicion} className="space-y-4 text-sm">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 shrink-0 text-sky-600" />
                <div>
                  <div className="font-semibold text-sky-950">
                    Activar envío de boletas por correo
                  </div>
                  <div className="text-xs text-sky-800">
                    Autoriza el envío digital al correo registrado
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(editModal.autorizo_envio_digital)}
                onChange={(e) =>
                  setEditModal((prev) => ({
                    ...prev,
                    autorizo_envio_digital: e.target.checked,
                  }))
                }
                className="h-4 w-4 shrink-0 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={editModal.correo}
                  onChange={(e) =>
                    setEditModal((prev) => ({ ...prev, correo: e.target.value }))
                  }
                  placeholder="trabajador@empresa.gob.pe"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Nro. solicitud digital
                </label>
                <input
                  type="text"
                  value={editModal.nro_solicitud_digital}
                  onChange={(e) =>
                    setEditModal((prev) => ({ ...prev, nro_solicitud_digital: e.target.value }))
                  }
                  placeholder="Ej. SOL-2026-045"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Fecha solicitud digital
                </label>
                <input
                  type="date"
                  value={editModal.fecha_solicitud_digital}
                  onChange={(e) =>
                    setEditModal((prev) => ({ ...prev, fecha_solicitud_digital: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Teléfono
                </label>
                <input
                  type="text"
                  value={editModal.telefono}
                  onChange={(e) =>
                    setEditModal((prev) => ({ ...prev, telefono: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Estado en el sistema
                </label>
                <select
                  value={editModal.activo ? 'true' : 'false'}
                  onChange={(e) =>
                    setEditModal((prev) => ({ ...prev, activo: e.target.value === 'true' }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
                >
                  <option value="true">Activo</option>
                  <option value="false">Inactivo</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Área
                </label>
                <input
                  type="text"
                  value={editModal.area}
                  onChange={(e) =>
                    setEditModal((prev) => ({ ...prev, area: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Cargo
                </label>
                <input
                  type="text"
                  value={editModal.cargo}
                  onChange={(e) =>
                    setEditModal((prev) => ({ ...prev, cargo: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardandoEdicion}
                className="h-9 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
              >
                {guardandoEdicion ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal de nuevo trabajador */}
      <Modal
        open={crearOpen}
        onClose={() => setCrearOpen(false)}
        title="Registrar nuevo trabajador"
        subtitle="Completa los datos básicos del trabajador."
      >
        <form onSubmit={handleCrearTrabajador} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Código *
              </label>
              <input
                type="text"
                required
                value={formCrear.codigo}
                onChange={(e) => setFormCrear((prev) => ({ ...prev, codigo: e.target.value }))}
                placeholder="Ej. A099"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                DNI *
              </label>
              <input
                type="text"
                required
                value={formCrear.dni}
                onChange={(e) => setFormCrear((prev) => ({ ...prev, dni: e.target.value }))}
                placeholder="8 dígitos"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Apellidos y nombres *
              </label>
              <input
                type="text"
                required
                value={formCrear.nombres}
                onChange={(e) => setFormCrear((prev) => ({ ...prev, nombres: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Correo electrónico
              </label>
              <input
                type="email"
                value={formCrear.correo}
                onChange={(e) => setFormCrear((prev) => ({ ...prev, correo: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
            <span className="text-xs font-semibold text-slate-700">
              Autoriza envío de boletas por correo
            </span>
            <input
              type="checkbox"
              checked={Boolean(formCrear.autorizo_envio_digital)}
              onChange={(e) =>
                setFormCrear((prev) => ({ ...prev, autorizo_envio_digital: e.target.checked }))
              }
              className="h-4 w-4 shrink-0 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCrearOpen(false)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creando}
              className="h-9 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
            >
              {creando ? 'Registrando...' : 'Crear trabajador'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
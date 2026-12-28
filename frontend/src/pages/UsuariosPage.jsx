// frontend/src/pages/UsuariosPage.jsx

import React, { useEffect, useState } from 'react';

import {
  Users,
  Search,
  UserPlus,
  Pencil,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Power,
  X,
  KeyRound,
  RotateCcw
} from 'lucide-react';

import {
  listarUsuarios,
  crearUsuario,
  actualizarUsuario,
  cambiarEstadoUsuario,
  restablecerPasswordUsuario
} from '../api/usuarios.api';

import { useAuth } from '../auth/AuthContext';

import { Modal } from '../components/ui/Modal';

const ROLES = [
  { value: 'ADMIN', label: 'Administrador' },
  { value: 'SUPERVISOR', label: 'Supervisor' },
  { value: 'OPERADOR', label: 'Operador' },
  { value: 'VENTANILLA', label: 'Ventanilla' },
  { value: 'AUDITOR', label: 'Auditor' }
];

const FORM_VACIO = {
  dni: '',
  nombres: '',
  correo: '',
  rol: 'OPERADOR'
};

function etiquetaRol(rol) {
  return ROLES.find((item) => item.value === rol)?.label || rol;
}

function formatoFecha(fecha) {
  if (!fecha) return '—';

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) return '—';

  return valor.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

export function UsuariosPage() {
  const { user, refreshUser } = useAuth();

  const [usuarios, setUsuarios] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');

  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [restableciendoId, setRestableciendoId] = useState(null);

  const [confirmacion, setConfirmacion] = useState(null);
  const [procesandoConfirmacion, setProcesandoConfirmacion] = useState(false);

  const [usuarioModal, setUsuarioModal] = useState(null);
  const [formulario, setFormulario] = useState(FORM_VACIO);
  const [alerta, setAlerta] = useState(null);

  const esEdicion = Boolean(usuarioModal?.id);

  const cargarUsuarios = async () => {
    setCargando(true);

    try {
      const respuesta = await listarUsuarios({
        buscar: busqueda.trim(),
        rol: filtroRol,
        activo: filtroEstado
      });

      setUsuarios(
        Array.isArray(respuesta?.usuarios)
          ? respuesta.usuarios
          : []
      );

    } catch (error) {
      setAlerta({
        tipo: 'error',
        mensaje: error.message || 'No se pudieron cargar los usuarios.'
      });

    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    const temporizador = setTimeout(() => {
      cargarUsuarios();
    }, 250);

    return () => clearTimeout(temporizador);
  }, [busqueda, filtroRol, filtroEstado]);

  const abrirCrear = () => {
    setUsuarioModal({ modo: 'crear' });
    setFormulario(FORM_VACIO);
    setAlerta(null);
  };

  const abrirEditar = (usuario) => {
    setUsuarioModal(usuario);

    setFormulario({
      dni: usuario.dni || '',
      nombres: usuario.nombres || '',
      correo: usuario.correo || '',
      rol: usuario.rol || 'OPERADOR'
    });

    setAlerta(null);
  };

  const cerrarModal = () => {
    if (guardando) return;

    setUsuarioModal(null);
    setFormulario(FORM_VACIO);
  };

  const actualizarCampo = (campo, valor) => {
    setFormulario((actual) => ({
      ...actual,
      [campo]: valor
    }));
  };

  const guardarUsuario = async (e) => {
    e.preventDefault();
    setAlerta(null);

    const dni = formulario.dni.trim();
    const nombres = formulario.nombres.trim();
    const correo = formulario.correo.trim().toLowerCase();

    if (!/^\d{8}$/.test(dni)) {
      setAlerta({
        tipo: 'error',
        mensaje: 'El DNI debe contener exactamente 8 dígitos.'
      });
      return;
    }

    if (!nombres || !correo) {
      setAlerta({
        tipo: 'error',
        mensaje: 'Complete nombres y correo electrónico.'
      });
      return;
    }

    const datos = {
      dni,
      nombres,
      correo,
      rol: formulario.rol
    };

    setGuardando(true);

    try {
      if (esEdicion) {
        await actualizarUsuario(usuarioModal.id, datos);

        setAlerta({
          tipo: 'success',
          mensaje: 'Los datos del usuario fueron actualizados.'
        });
      } else {
        await crearUsuario(datos);

        setAlerta({
          tipo: 'success',
          mensaje: `Usuario creado correctamente. Su contraseña inicial es su DNI: ${dni}. Deberá cambiarla al ingresar.`
        });
      }

      setUsuarioModal(null);
      setFormulario(FORM_VACIO);

      await cargarUsuarios();

    } catch (error) {
      setAlerta({
        tipo: 'error',
        mensaje: error.message || 'No se pudo guardar el usuario.'
      });

    } finally {
      setGuardando(false);
    }
  };

  // Abre la confirmación para activar o desactivar.
  const alternarEstado = (usuario) => {
    setConfirmacion({
      tipo: 'estado',
      usuario
    });
  };

  // Abre la confirmación para restablecer la contraseña.
  const restablecerPassword = (usuario) => {
    if (!usuario.activo) {
      setAlerta({
        tipo: 'error',
        mensaje: 'No se puede restablecer la contraseña de un usuario inactivo.'
      });
      return;
    }

    setConfirmacion({
      tipo: 'password',
      usuario
    });
  };

  const cerrarConfirmacion = () => {
    if (procesandoConfirmacion) return;

    setConfirmacion(null);
  };

  // Ejecuta la acción solamente después de la confirmación.
  const ejecutarConfirmacion = async () => {
    if (!confirmacion?.usuario || procesandoConfirmacion) return;

    const { tipo, usuario } = confirmacion;

    setProcesandoConfirmacion(true);
    setAlerta(null);

    try {
      if (tipo === 'estado') {
        const nuevoEstado = !usuario.activo;

        await cambiarEstadoUsuario(usuario.id, nuevoEstado);

        setAlerta({
          tipo: 'success',
          mensaje: `La cuenta de ${usuario.nombres} fue ${
            nuevoEstado ? 'activada' : 'desactivada'
          } correctamente.`
        });

        setConfirmacion(null);

        await cargarUsuarios();
        return;
      }

      setRestableciendoId(usuario.id);

      await restablecerPasswordUsuario(usuario.id);

      setAlerta({
        tipo: 'success',
        mensaje:
          `La contraseña de ${usuario.nombres} fue restablecida. ` +
          `Su contraseña temporal es su DNI (${usuario.dni}). ` +
          'Deberá cambiarla al iniciar sesión.'
      });

      setConfirmacion(null);

      // Si ADMIN restableció su propia contraseña,
      // actualizamos la sesión para mostrar el cambio obligatorio.
      if (Number(usuario.id) === Number(user?.id)) {
        await refreshUser();
      }

    } catch (error) {
      setAlerta({
        tipo: 'error',
        mensaje: error.message || (
          tipo === 'password'
            ? 'No se pudo restablecer la contraseña.'
            : 'No se pudo cambiar el estado del usuario.'
        )
      });

    } finally {
      setRestableciendoId(null);
      setProcesandoConfirmacion(false);
    }
  };

  const totalActivos = usuarios.filter((u) => u.activo).length;
  const totalInactivos = usuarios.length - totalActivos;

  return (
    <div className="w-full space-y-6">

      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-sky-600" />

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Administración de usuarios
            </h1>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Gestiona las cuentas, roles, contraseñas y accesos al sistema.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={cargarUsuarios}
            disabled={cargando}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
            Actualizar
          </button>

          <button
            type="button"
            onClick={abrirCrear}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white transition hover:bg-sky-700"
          >
            <UserPlus className="h-4 w-4" />
            Nuevo usuario
          </button>
        </div>
      </div>

      {/* Indicadores */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Users className="h-5 w-5" />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">
                Usuarios encontrados
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {usuarios.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">
                Cuentas activas
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {totalActivos}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Power className="h-5 w-5" />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">
                Cuentas inactivas
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {totalInactivos}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Alertas */}
      {alerta && (
        <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
          alerta.tipo === 'success'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-rose-200 bg-rose-50 text-rose-800'
        }`}>
          {alerta.tipo === 'success'
            ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            : <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          }

          <p className="flex-1">{alerta.mensaje}</p>

          <button
            type="button"
            onClick={() => setAlerta(null)}
            className="rounded p-1 opacity-70 hover:opacity-100"
            aria-label="Cerrar aviso"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Tabla */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">

        {/* Filtros */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">

          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por DNI, nombre o correo..."
              className="h-10 w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-sky-500 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filtroRol}
              onChange={(e) => setFiltroRol(e.target.value)}
              className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-sky-500"
            >
              <option value="">Todos los roles</option>
              {ROLES.map((rol) => (
                <option key={rol.value} value={rol.value}>
                  {rol.label}
                </option>
              ))}
            </select>

            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-sky-500"
            >
              <option value="">Todos los estados</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
          </div>
        </div>

        {/* Contenido de tabla */}
        {cargando && usuarios.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-sm text-slate-500">
            <RefreshCw className="mb-3 h-6 w-6 animate-spin text-sky-600" />
            Consultando usuarios...
          </div>
        ) : usuarios.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Users className="mb-3 h-10 w-10 text-slate-300" />

            <p className="text-sm font-semibold text-slate-700">
              No se encontraron usuarios
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Cambia los filtros o registra una nueva cuenta.
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Usuario</th>
                  <th className="px-5 py-3.5">DNI</th>
                  <th className="px-5 py-3.5">Rol</th>
                  <th className="px-5 py-3.5">Registro</th>
                  <th className="px-5 py-3.5 text-center">Estado</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-sm">
                {usuarios.map((usuario) => {
                  const esMiCuenta =
                    Number(usuario.id) === Number(user?.id);

                  const restableciendo =
                    Number(restableciendoId) === Number(usuario.id);

                  return (
                    <tr
                      key={usuario.id}
                      className="align-middle transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {usuario.nombres}

                          {esMiCuenta && (
                            <span className="ml-2 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                              TU CUENTA
                            </span>
                          )}
                        </div>

                        <div className="mt-0.5 break-all text-xs text-slate-500">
                          {usuario.correo}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-700">
                        {usuario.dni}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {etiquetaRol(usuario.rol)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                        {formatoFecha(usuario.creado_en)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-center">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          usuario.activo
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}>
                          {usuario.activo ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="flex justify-end gap-2">

                          <button
                            type="button"
                            onClick={() => restablecerPassword(usuario)}
                            disabled={
                              !usuario.activo ||
                              Boolean(restableciendoId)
                            }
                            title={
                              usuario.activo
                                ? 'Restablecer contraseña al DNI'
                                : 'Activa la cuenta para restablecer la contraseña'
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-3 text-xs font-semibold text-amber-700 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {restableciendo ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" />
                            )}
                            Restablecer
                          </button>

                          <button
                            type="button"
                            onClick={() => abrirEditar(usuario)}
                            title="Editar usuario"
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50"
                          >
                            <Pencil className="h-3.5 w-3.5 text-sky-600" />
                            Editar
                          </button>

                          <button
                            type="button"
                            onClick={() => alternarEstado(usuario)}
                            disabled={esMiCuenta && usuario.activo}
                            title={
                              esMiCuenta
                                ? 'No puedes desactivar tu propia cuenta'
                                : usuario.activo
                                  ? 'Desactivar usuario'
                                  : 'Activar usuario'
                            }
                            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                              usuario.activo
                                ? 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50'
                                : 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" />
                            {usuario.activo ? 'Desactivar' : 'Activar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          <span>{usuarios.length} usuario(s) encontrados</span>

          {cargando && (
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="h-3 w-3 animate-spin" />
              Actualizando...
            </span>
          )}
        </div>
      </div>

      {/* Modal crear / editar */}
      <Modal
        open={Boolean(usuarioModal)}
        onClose={cerrarModal}
        title={esEdicion ? 'Editar usuario' : 'Registrar nuevo usuario'}
        subtitle={
          esEdicion
            ? `Cuenta de ${usuarioModal?.nombres || ''}`
            : 'Crea una cuenta de acceso al sistema.'
        }
      >
        <form onSubmit={guardarUsuario} className="space-y-4">

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              DNI
            </label>

            <input
              type="text"
              inputMode="numeric"
              maxLength={8}
              value={formulario.dni}
              onChange={(e) =>
                actualizarCampo(
                  'dni',
                  e.target.value.replace(/\D/g, '').slice(0, 8)
                )
              }
              disabled={guardando}
              placeholder="Ingrese los 8 dígitos"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-sky-500 disabled:bg-slate-100"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Nombres y apellidos
            </label>

            <input
              type="text"
              maxLength={150}
              value={formulario.nombres}
              onChange={(e) => actualizarCampo('nombres', e.target.value)}
              disabled={guardando}
              placeholder="Nombres completos"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-sky-500 disabled:bg-slate-100"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Correo electrónico
            </label>

            <input
              type="email"
              maxLength={150}
              value={formulario.correo}
              onChange={(e) => actualizarCampo('correo', e.target.value)}
              disabled={guardando}
              placeholder="usuario@sedamhuancayo.com.pe"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-sky-500 disabled:bg-slate-100"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Rol del sistema
            </label>

            <select
              value={formulario.rol}
              onChange={(e) => actualizarCampo('rol', e.target.value)}
              disabled={
                guardando ||
                (esEdicion && Number(usuarioModal.id) === Number(user?.id))
              }
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-sky-500 disabled:bg-slate-100"
            >
              {ROLES.map((rol) => (
                <option key={rol.value} value={rol.value}>
                  {rol.label}
                </option>
              ))}
            </select>

            {esEdicion && Number(usuarioModal.id) === Number(user?.id) && (
              <p className="mt-1 text-xs text-amber-700">
                No puedes cambiar tu propio rol.
              </p>
            )}
          </div>

          {!esEdicion && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-3">
              <div className="flex items-start gap-2">
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />

                <div>
                  <p className="text-xs font-semibold text-sky-900">
                    Contraseña inicial automática
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-sky-800">
                    La contraseña inicial será el DNI del usuario. Al ingresar por primera vez, el sistema le exigirá establecer una nueva contraseña.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={cerrarModal}
              disabled={guardando}
              className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={guardando}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {guardando && (
                <RefreshCw className="h-4 w-4 animate-spin" />
              )}

              {guardando
                ? 'Guardando...'
                : esEdicion
                  ? 'Guardar cambios'
                  : 'Crear usuario'
              }
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirmación de acciones sensibles */}
      <Modal
        open={Boolean(confirmacion)}
        onClose={cerrarConfirmacion}
        title={
          confirmacion?.tipo === 'password'
            ? 'Restablecer contraseña'
            : confirmacion?.usuario?.activo
              ? 'Desactivar usuario'
              : 'Activar usuario'
        }
      >
        {confirmacion && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                confirmacion.tipo === 'password'
                  ? 'bg-amber-50 text-amber-700'
                  : confirmacion.usuario.activo
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-emerald-50 text-emerald-700'
              }`}>
                {confirmacion.tipo === 'password'
                  ? <RotateCcw className="h-5 w-5" />
                  : <Power className="h-5 w-5" />
                }
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">
                  {confirmacion.usuario.nombres}
                </p>

                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {confirmacion.tipo === 'password'
                    ? `La contraseña temporal volverá a ser el DNI (${confirmacion.usuario.dni}). El usuario tendrá que establecer una nueva contraseña obligatoriamente en su siguiente ingreso.`
                    : confirmacion.usuario.activo
                      ? 'La cuenta quedará desactivada y el usuario ya no podrá ingresar al sistema hasta que un administrador la reactive.'
                      : 'La cuenta volverá a estar activa y el usuario podrá ingresar al sistema.'
                  }
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={cerrarConfirmacion}
                disabled={procesandoConfirmacion}
                className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={ejecutarConfirmacion}
                disabled={procesandoConfirmacion}
                className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${
                  confirmacion.tipo === 'password'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : confirmacion.usuario.activo
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {procesandoConfirmacion && (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                )}

                {procesandoConfirmacion
                  ? 'Procesando...'
                  : confirmacion.tipo === 'password'
                    ? 'Sí, restablecer'
                    : confirmacion.usuario.activo
                      ? 'Sí, desactivar'
                      : 'Sí, activar'
                }
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
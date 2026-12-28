# 💧 Sistema de Boletas de Pago

**E.P.S. SEDAM Huancayo S.A.**

Sistema web para la gestión, generación, firma digital y distribución de boletas de pago del personal de la institución.

---

## 📌 Descripción

El **Sistema de Boletas de Pago de E.P.S. SEDAM Huancayo S.A.** es una aplicación web desarrollada para optimizar y centralizar el proceso de gestión de boletas de pago del personal de la institución.

Permite importar información de planillas, generar boletas en formato PDF, gestionar su firma digital y realizar su distribución mediante correo electrónico o entrega presencial.

Además, incorpora mecanismos de control de acceso, seguimiento de entregas y auditoría para garantizar la seguridad y trazabilidad de las operaciones.

## 🎯 Objetivos

- Automatizar la generación de boletas de pago.
- Centralizar la administración de planillas y trabajadores.
- Facilitar la firma digital de documentos.
- Gestionar la distribución de boletas por correo electrónico y ventanilla.
- Controlar las solicitudes de copias y reenvíos.
- Mantener un registro de auditoría de las operaciones realizadas.
- Administrar los accesos según los roles de usuario.

## ⚙️ Funcionalidades principales

### 1. Gestión de planillas
- Importación de archivos Excel.
- Organización de planillas por periodo.
- Procesamiento de información para generar las boletas.
- Consulta del estado de las planillas.

### 2. Generación de boletas
- Generación de documentos PDF individuales.
- Incorporación de información laboral y remunerativa.
- Organización de los conceptos remunerativos y descuentos.
- Preparación de documentos para su firma digital.

### 3. Firma digital
- Gestión de boletas pendientes de firma.
- Integración con el procedimiento de firma digital institucional.
- Conservación de los documentos firmados.

### 4. Distribución de boletas
- Envío de boletas mediante correo electrónico.
- Registro de entregas presenciales en ventanilla.
- Consulta de estados de distribución.
- Reenvío de boletas.
- Gestión de solicitudes de copias.
- Generación de documentos duplicados con identificación visible de su condición de copia, sin modificar el documento original.

### 5. Auditoría
- Consulta de movimientos por periodo.
- Seguimiento de las entregas y reenvíos.
- Identificación de los usuarios responsables de las operaciones.
- Consulta de movimientos por trabajador.
- Exportación de información a Excel.
- Generación de reportes para impresión.

### 6. Administración de usuarios
- Creación y edición de usuarios.
- Activación y desactivación de cuentas.
- Restablecimiento de contraseñas.
- Control de permisos según el rol asignado.
- Cambio obligatorio de contraseña inicial.

## 👥 Roles de usuario

El sistema contempla los siguientes roles:

| Rol | Permisos principales |
|---|---|
| ADMIN | Acceso completo al sistema, incluida la administración de usuarios. |
| SUPERVISOR | Acceso a los módulos y operaciones del sistema, excepto la administración de usuarios. |
| OPERADOR | Gestión de planillas, trabajadores, firmas y distribución. |
| VENTANILLA | Gestión de entregas presenciales y solicitudes de copias. |
| AUDITOR | Acceso al módulo de auditoría y consulta de movimientos. |

Los permisos se validan desde el backend y se reflejan en las opciones disponibles del frontend.

## 🛠️ Tecnologías utilizadas

### Backend
- Node.js
- Express
- PostgreSQL
- pg
- JSON Web Token (JWT)
- bcryptjs
- Nodemailer
- PDFKit
- pdf-lib
- xlsx

### Frontend
- React
- Vite
- JavaScript
- Tailwind CSS
- Lucide React

### Base de datos
- PostgreSQL

## 📁 Estructura del proyecto

```text
sistema-boletas-sedam/
│
├── backend/
│   ├── database/
│   │   └── schema.sql
│   │
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middlewares/
│   │   ├── config/
│   │   └── server.js
│   │
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   ├── services/
│   │   └── App.jsx
│   │
│   └── package.json
│
└── README.md
```

*La estructura puede ampliarse conforme se incorporen nuevas funcionalidades.*

## 💻 Requisitos previos

Antes de instalar el proyecto, es necesario contar con:

- Node.js y npm.
- PostgreSQL.
- Git.
- Un navegador web actualizado.

## 🚀 Instalación y configuración

### 1. Clonar el repositorio

```bash
git clone https://github.com/Elmau2003/sistema-boletas-sedam.git
```

Ingresar al directorio:

```bash
cd sistema-boletas-sedam
```

### 2. Configurar la base de datos

Crear una base de datos en PostgreSQL. Por ejemplo:

```sql
CREATE DATABASE boletas_sedam;
```

Ejecutar el archivo de estructura:

```text
backend/database/schema.sql
```

Este archivo contiene la estructura necesaria para crear las tablas, relaciones, índices, restricciones y demás objetos de la base de datos.

**Importante:** La estructura de la base de datos no contiene registros de trabajadores ni planillas. Los datos operativos deben incorporarse mediante los procedimientos correspondientes del sistema.

### 3. Configurar el backend

Ingresar a la carpeta:

```bash
cd backend
```

Instalar las dependencias:

```bash
npm install
```

Crear un archivo `.env` tomando como referencia `.env.example`.

Configurar las variables de entorno correspondientes:

```env
PORT=3005

DB_HOST=localhost
DB_PORT=5432
DB_NAME=boletas_sedam
DB_USER=postgres
DB_PASSWORD=

JWT_SECRET=

CORS_ORIGIN=http://localhost:5173
```

También deben configurarse las variables de correo electrónico y demás parámetros que figuren en el archivo `.env.example`.

**Importante:** Los valores de las contraseñas y claves secretas deben establecerse en el entorno local y no deben publicarse en el repositorio.

Iniciar el backend:

```bash
npm run dev
```

El servidor estará disponible en:

```text
http://localhost:3005
```

### 4. Configurar el frontend

Abrir otra terminal e ingresar a la carpeta:

```bash
cd frontend
```

Instalar las dependencias:

```bash
npm install
```

Si es necesario, crear el archivo `.env` con la dirección de la API:

```env
VITE_API_URL=http://localhost:3005/api
```

Iniciar el frontend:

```bash
npm run dev
```

La aplicación estará disponible en:

```text
http://localhost:5173
```

## 🔗 Direcciones del sistema

| Servicio | Dirección |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:3005 |
| API | http://localhost:3005/api |
| Estado del servidor | http://localhost:3005/api/health |

## 🔄 Flujo general de trabajo

El funcionamiento del sistema contempla las siguientes etapas:

1. Importación de archivos Excel de planillas.
2. Procesamiento de la información.
3. Generación de boletas individuales en PDF.
4. Gestión de la firma digital.
5. Distribución de boletas mediante correo electrónico o entrega presencial.
6. Registro de las operaciones realizadas.
7. Consulta y seguimiento mediante el módulo de auditoría.

## 🔐 Seguridad

El sistema contempla mecanismos de seguridad para proteger la información y controlar las operaciones:

- Autenticación mediante JSON Web Token (JWT).
- Contraseñas protegidas mediante hash.
- Control de acceso según roles y permisos.
- Validación de operaciones en el backend.
- Restricciones para la administración de usuarios.
- Restablecimiento controlado de contraseñas.
- Registro de operaciones para auditoría.
- Configuración de credenciales mediante variables de entorno.

## 🏢 Información institucional

**Entidad:** E.P.S. SEDAM Huancayo S.A.  
**Área:** Oficina de Recursos Humanos  
**Región:** Junín, Perú

## 📌 Consideraciones

- El sistema está orientado al uso institucional.
- La base de datos debe estar correctamente configurada antes de iniciar la aplicación.
- El backend y el frontend deben ejecutarse para utilizar el sistema en entorno local.
- Los servicios de correo electrónico requieren una configuración válida.
- La firma digital debe realizarse mediante el procedimiento institucional correspondiente.
- Las credenciales y archivos con información sensible no deben incorporarse al repositorio.

---

**E.P.S. SEDAM Huancayo S.A.**

*Gestión eficiente · Seguridad · Trazabilidad*

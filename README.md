# 💧 Sistema de Boletas de Pago — E.P.S. SEDAM Huancayo S.A.

\<p align="center">   \<strong>Gestión, generación, firma digital y distribución de boletas de pago.\</strong> \</p>

\<p align="center">   \<img src="[https://img.shields.io/badge/Estado-En%20desarrollo-blue?style=for-the-badge](https://img.shields.io/badge/Estado-En%20desarrollo-blue?style=for-the-badge)" alt="Estado: En desarrollo" />   \<img src="[https://img.shields.io/badge/Backend-Node.js-green?style=for-the-badge&logo=node.js](https://img.shields.io/badge/Backend-Node.js-green?style=for-the-badge\&logo=node.js)" alt="Backend: Node.js" />   \<img src="[https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react](https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge\&logo=react)" alt="Frontend: React" />   \<img src="[https://img.shields.io/badge/Base%20de%20datos-PostgreSQL-336791?style=for-the-badge&logo=postgresql](https://img.shields.io/badge/Base%20de%20datos-PostgreSQL-336791?style=for-the-badge\&logo=postgresql)" alt="Base de datos: PostgreSQL" /> \</p>

---

## 📌 Descripción

El **Sistema de Boletas de Pago de E.P.S. SEDAM Huancayo S.A.** es una aplicación web desarrollada para optimizar y centralizar el proceso de gestión de boletas de pago del personal de la institución.


El sistema permite importar información de planillas desde archivos Excel, generar boletas en formato PDF, gestionar su firma digital y controlar su distribución mediante correo electrónico o entrega presencial.

Además, incorpora mecanismos de seguridad, control de acceso por roles y auditoría de las operaciones realizadas.

## 🚀 Funcionalidades principales

| Módulo                       | Descripción                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| 📊 **Planillas**             | Importación y procesamiento de archivos Excel, organización por periodo y grupo laboral.                |
| 📄 **Generación de boletas** | Generación de documentos PDF individuales a partir de la información procesada.                         |
| ✍️ **Firmas**                | Gestión de boletas pendientes de firma y documentos firmados digitalmente.                              |
| 📧 **Distribución**          | Envío de boletas por correo electrónico y control de entregas presenciales.                             |
| 📑 **Copias y duplicados**   | Emisión de copias con identificación visual de «DUPLICADO», sin alterar el archivo original almacenado. |
| 👥 **Trabajadores**          | Consulta y gestión de la información laboral y datos de distribución digital.                           |
| 🔎 **Auditoría**             | Consulta de movimientos y operaciones, con filtros por periodo y exportación a Excel.                   |
| 🔐 **Usuarios y permisos**   | Administración de cuentas, contraseñas y permisos según el rol asignado.                                |

## 🔐 Seguridad y control de acceso

El sistema implementa autenticación mediante JWT y control de acceso basado en roles.

### Roles disponibles

| Rol          | Permisos generales                                                            |
| ------------ | ----------------------------------------------------------------------------- |
| `ADMIN`      | Acceso completo, incluida la administración de usuarios.                      |
| `SUPERVISOR` | Acceso a todos los módulos operativos, excepto la administración de usuarios. |
| `OPERADOR`   | Gestión de planillas, firmas, distribución y trabajadores.                    |
| `VENTANILLA` | Gestión de entregas presenciales y distribución.                              |
| `AUDITOR`    | Acceso al módulo de auditoría.                                                |

Otras medidas de seguridad:

- Contraseñas almacenadas mediante hash.
- Cambio obligatorio de contraseña cuando corresponde.
- Restablecimiento de contraseñas por administración.
- Validación de permisos en el backend.
- Registro de operaciones de distribución.
- Protección de los registros de auditoría frente a modificaciones y eliminaciones.

## 🧰 Tecnologías utilizadas

### Backend

- Node.js
- Express
- PostgreSQL
- `pg`
- JSON Web Token (`jsonwebtoken`)
- `bcryptjs`
- `nodemailer`
- `pdfkit`
- `pdf-lib`
- `xlsx`
- `googleapis`

### Frontend

- React 19
- Vite
- Tailwind CSS 4
- Lucide React

## 📁 Estructura del proyecto

```text
sistema-boletas-sedam/
│
├── backend/
│   ├── database/
│   │   └── schema.sql
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── auth/
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.jsx
│   └── package.json
│
└── README.md
```

## ⚙️ Instalación y configuración

### 1. Requisitos previos

Instalar las siguientes herramientas:

- Node.js y npm.
- PostgreSQL.
- Git.

### 2. Clonar el repositorio

```bash
git clone https://github.com/Elmau2003/sistema-boletas-sedam.git
cd sistema-boletas-sedam
```

### 3. Configurar la base de datos

Crear una base de datos en PostgreSQL, por ejemplo:

```sql
CREATE DATABASE boletas_sedam;
```

Importar la estructura:

```bash
psql -U postgres -d boletas_sedam -f backend/database/schema.sql
```

El archivo `schema.sql` contiene la estructura de la base de datos: tablas, relaciones, restricciones, índices, funciones y triggers. No incluye registros de trabajadores, usuarios ni información de planillas.

**Importante:** después de crear la base de datos, se debe realizar la carga inicial de los datos maestros y configurar el usuario administrador mediante el procedimiento correspondiente de la instalación.

### 4. Configurar el backend

Ingresar a la carpeta:

```bash
cd backend
```

Instalar dependencias:

```bash
npm install
```

Crear el archivo `.env` tomando como referencia `.env.example`.

Configurar las variables necesarias:

```env
PORT=3005
NODE_ENV=development

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=boletas_sedam
DB_USER=postgres
DB_PASSWORD=TU_PASSWORD

# JWT
JWT_SECRET=TU_CLAVE_SECRETA_SEGURA

# Correo
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=TU_CORREO
SMTP_PASS=TU_CLAVE_DE_APLICACION
```

No subir el archivo `.env` ni credenciales reales al repositorio.

Iniciar el backend:

```bash
npm run dev
```

API disponible en:

`http://localhost:3005/api`

Comprobación del servicio:

`http://localhost:3005/api/health`

### 5. Configurar el frontend

Abrir una segunda terminal:

```bash
cd frontend
```

Instalar dependencias:

```bash
npm install
```

Si se requiere configurar una URL de API distinta, crear un archivo `.env` con:

```env
VITE_API_URL=http://localhost:3005/api
```

Iniciar el frontend:

```bash
npm run dev
```

Aplicación disponible en:

`http://localhost:5173`

## 🔄 Flujo general de trabajo

```text
IMPORTACIÓN DE PLANILLAS
          │
          ▼
   PROCESAMIENTO EXCEL
          │
          ▼
  GENERACIÓN DE BOLETAS PDF
          │
          ▼
     FIRMA DIGITAL
          │
          ▼
      DISTRIBUCIÓN
       /        \
      ▼          ▼
  CORREO     VENTANILLA
      \          /
       ▼        ▼
     REGISTRO Y AUDITORÍA
```

## 📋 Consideraciones

- Los archivos originales y documentos firmados deben conservarse de acuerdo con las políticas institucionales de almacenamiento.
- Las copias emitidas deben identificarse claramente como duplicados.
- La configuración de correo y servicios externos debe realizarse mediante variables de entorno.
- Los permisos deben validarse tanto en el frontend como en el backend.
- Antes de utilizar el sistema en producción, se deben configurar respaldos de PostgreSQL, almacenamiento de documentos y credenciales institucionales.

## 🛠️ Desarrollo

El proyecto está organizado en dos aplicaciones independientes:

- `backend`: API REST y lógica de negocio.
- `frontend`: interfaz web y experiencia de usuario.

Para generar una compilación de producción del frontend:

```bash
cd frontend
npm run build
```

Para revisar el código con ESLint:

```bash
npm run lint
```

## 🏢 Institución

**E.P.S. SEDAM Huancayo S.A.**
Área de Recursos Humanos / Oficina de Tecnologías de la Información y Comunicaciones.

Sistema desarrollado para apoyar la gestión, control y distribución de boletas de pago institucionales.

---

<p align="center">
  <strong>E.P.S. SEDAM Huancayo S.A.</strong>
  <br />
  <sub>Gestión eficiente · Seguridad · Trazabilidad</sub>
</p>

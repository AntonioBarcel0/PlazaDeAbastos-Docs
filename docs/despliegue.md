---
id: despliegue
title: Documentación de Despliegue
sidebar_label: Despliegue
sidebar_position: 1
---

# Documentación de Despliegue — Plaza de Abastos

## 1. Arquitectura de la aplicación

Plaza de Abastos es una aplicación web de comercio electrónico para el Mercado Municipal de Abastos de Úbeda. Permite a los clientes explorar puestos, comprar productos y hacer seguimiento de sus pedidos, y a los comerciantes gestionar su catálogo y sub-pedidos.

La aplicación sigue una arquitectura cliente-servidor clásica con dos repositorios completamente independientes. El frontend es una SPA (Single Page Application) desarrollada con React que se comunica con el backend a través de HTTPS enviando y recibiendo datos en formato JSON. Cada petición protegida incluye un token JWT en la cabecera `Authorization`.

El backend es una API REST construida con Node.js y Express, desplegada en Railway. Es el único componente que accede directamente a la base de datos MySQL, también alojada en Railway. El frontend se despliega de forma independiente en Vercel.

No hay SSR (Server-Side Rendering) ni monorepo: cada parte vive en su propio repositorio de GitHub y se despliega de forma autónoma.

---

## 2. Lenguajes y requisitos de versiones

El frontend está escrito en JavaScript con sintaxis JSX, el backend en JavaScript con módulos ES (`import`/`export`), la base de datos utiliza SQL con MySQL y los estilos están escritos en CSS nativo sin ningún framework.

| Componente   | Versión mínima | Notas                                         |
|--------------|---------------|-----------------------------------------------|
| Node.js      | 18 LTS        | ESM nativo soportado por Railway              |
| npm          | 9             | Incluido con Node 18                          |
| MySQL        | 8             | Soporte completo de `utf8mb4` y UUIDs         |
| React        | 18            | `useState`, `useEffect`, `useContext`         |
| Vite         | 5             | Bundler y servidor de desarrollo              |

---

## 3. Backend — API REST

### Estructura del proyecto

El proyecto backend está organizado siguiendo el patrón MVC:

- **`config/`** — Configuración de la conexión a la base de datos con Sequelize.
- **`controllers/`** — Lógica de negocio dividida en cinco archivos:
  - `authController` — Registro, login, perfil, verificación de email y reset de contraseña.
  - `orderController` — Creación de pedidos, gestión de estados y estadísticas.
  - `productController` — CRUD de productos con subida de imagen.
  - `cestaController` — Cestas predefinidas.
  - `vendedorController` — Lista de puestos y perfil de cada vendedor.
- **`middleware/auth.js`** — Cuatro funciones: `protect`, `isComerciante`, `isGestor`, `isAdmin`.
- **`models/`** — Seis tablas Sequelize: `User`, `Product`, `CestaPredefinida`, `Order`, `SubOrder`, `OrderItem`.
- **`routes/`** — Cinco archivos separados por recurso.
- **`emailService.js`** — Envío de correos mediante Resend.
- **`uploads/`** — Imágenes subidas por los comerciantes.
- **`server.js`** — Punto de entrada: relaciones entre modelos, middlewares globales, rutas y arranque del servidor.

### Endpoints de la API

#### Autenticación (`/api/auth`)

| Método | Ruta                      | Auth | Descripción                                         |
|--------|---------------------------|------|-----------------------------------------------------|
| POST   | `/register`               | —    | Registra un usuario y envía email de verificación   |
| POST   | `/login`                  | —    | Devuelve JWT con credenciales correctas             |
| GET    | `/profile`                | JWT  | Devuelve datos del perfil autenticado               |
| PATCH  | `/profile`                | JWT  | Edita nombre, apellidos, teléfono y dirección       |
| GET    | `/verify/:token`          | —    | Activa la cuenta desde el enlace del email          |
| POST   | `/resend-verification`    | JWT  | Reenvía el email de verificación                    |
| POST   | `/forgot-password`        | —    | Envía enlace de reset de contraseña                 |
| POST   | `/reset-password/:token`  | —    | Establece la nueva contraseña                       |

#### Vendedores (`/api/vendedores`)

| Método | Ruta            | Auth        | Descripción                                                  |
|--------|-----------------|-------------|--------------------------------------------------------------|
| GET    | `/`             | —           | Lista de puestos, filtrable por nombre                       |
| GET    | `/:id`          | —           | Perfil completo de un puesto con productos y cestas          |
| GET    | `/categorias`   | —           | Categorías disponibles en el mercado                         |
| PATCH  | `/profile`      | JWT         | El comerciante actualiza imagen de portada y especialidad    |

#### Productos (`/api/products`)

| Método | Ruta              | Auth        | Descripción                                              |
|--------|-------------------|-------------|----------------------------------------------------------|
| GET    | `/`               | —           | Catálogo con filtros por categoría, vendedor y disponibilidad |
| GET    | `/:id`            | —           | Detalle de un producto                                   |
| GET    | `/my/products`    | JWT + comerciante | Productos propios del comerciante                 |
| POST   | `/`               | JWT + comerciante | Crea producto con imagen (`multipart/form-data`)  |
| PUT    | `/:id`            | JWT + comerciante | Edita un producto propio                          |
| DELETE | `/:id`            | JWT + comerciante | Elimina un producto propio                        |

#### Cestas predefinidas (`/api/cestas`)

| Método | Ruta          | Auth              | Descripción                        |
|--------|---------------|-------------------|------------------------------------|
| GET    | `/`           | —                 | Lista cestas activas, filtrable por tipo |
| GET    | `/mis-cestas` | JWT + comerciante | Cestas propias del comerciante     |
| POST   | `/`           | JWT + comerciante | Crear cesta                        |
| PUT    | `/:id`        | JWT + comerciante | Editar cesta propia                |
| DELETE | `/:id`        | JWT + comerciante | Eliminar cesta propia              |

#### Pedidos (`/api/orders`)

| Método | Ruta                  | Auth              | Descripción                                                  |
|--------|-----------------------|-------------------|--------------------------------------------------------------|
| POST   | `/`                   | JWT               | Crea pedido (transacción atómica multi-vendedor)             |
| GET    | `/my-purchases`       | JWT               | Historial de compras del cliente                             |
| PATCH  | `/:id/cancel`         | JWT               | Cancela pedido y restaura stock si está pendiente            |
| GET    | `/my-orders`          | JWT + comerciante | Sub-pedidos recibidos por el comerciante                     |
| PATCH  | `/:id/status`         | JWT + comerciante | Actualiza estado del sub-pedido                              |
| PATCH  | `/:id/notes`          | JWT + comerciante | Añade notas internas al sub-pedido                           |
| GET    | `/stats`              | JWT + comerciante | Estadísticas de ventas propias                               |
| GET    | `/all`                | JWT + gestor      | Todos los pedidos del mercado                                |
| GET    | `/gestor-stats`       | JWT + gestor      | Estadísticas globales del mercado                            |
| PATCH  | `/:id/deliver`        | JWT + gestor      | Marca un sub-pedido como entregado                           |

### Mecanismos de autenticación

La autenticación se basa en JWT. Al hacer login o registro, el servidor genera un token firmado con `JWT_SECRET` y con una caducidad de 30 días. El cliente guarda el token en `localStorage` y lo incluye en la cabecera `Authorization` de cada petición protegida. El middleware `protect` verifica la firma y, si es inválido o ha expirado, devuelve un error `401`.

Las contraseñas se hashean con `bcryptjs` usando 10 rondas de salt y nunca se almacenan ni transmiten en texto claro.

Para la verificación de email, al registrarse se genera un token aleatorio de 32 bytes mediante `crypto.randomBytes`. El campo `emailVerificado` pasa a `true` cuando el cliente visita el enlace recibido por correo. El sistema de reset de contraseña funciona de forma similar: se genera un token con expiración de una hora, se envía por email y, al usarlo, queda invalidado inmediatamente.

---

## 4. Frontend

### Estructura del proyecto

- **`App.jsx`** — Enrutador manual con `switch/case` sobre `currentView`. Gestiona la sesión y detecta parámetros de URL al cargar.
- **`App.css`** — Variables CSS globales en `:root`.
- **`context/CartContext.jsx`** — Estado global del carrito con persistencia en `localStorage`.
- **`services/api.js`** — Todas las llamadas al backend centralizadas.
- **`components/`** — 41 componentes de la interfaz.

### Componentes principales

| Componente         | Descripción                                                                                 |
|--------------------|---------------------------------------------------------------------------------------------|
| `App.jsx`          | Punto de entrada; gestiona sesión, parámetros de URL y vista activa                         |
| `Header`           | Barra de navegación: menú hamburguesa, buscador, desplegable de perfil, icono de carrito    |
| `Sidebar`          | Menú a pantalla completa con animación de persiana                                          |
| `CartContext`      | Estado del carrito con React Context, sincronizado con `localStorage`                       |
| `Home`             | Landing page: hero, cómo funciona, cestas destacadas y FAQ                                  |
| `Marketplace`      | Tarjetas de todos los puestos del mercado                                                   |
| `SelectPuesto`     | Lista filtrable y ordenable de puestos                                                      |
| `StoreView`        | Tienda individual con catálogo, cestas y buscador propio                                    |
| `ProductDetail`    | Detalle de producto con control de gramos y botón de añadir al carrito                      |
| `Cart`             | Resumen del carrito agrupado por vendedor                                                   |
| `Checkout`         | Formulario de datos de entrega (recogida o envío a domicilio)                               |
| `PaymentGateway`   | Pasarela simulada; crea el pedido en el backend al confirmar                                |
| `AdminDashboard`   | Panel del comerciante: productos, cestas, pedidos y perfil                                  |
| `GestorDashboard`  | Panel del gestor: lista completa de pedidos y estadísticas globales                         |
| `MisPedidos`       | Historial de compras del cliente con opción de cancelar                                     |
| `ClientProfile`    | Edición de datos personales del cliente                                                     |
| `MarketMap`        | Plano SVG interactivo del mercado                                                           |
| `Login` / `Register` | Formularios de autenticación con validación en tiempo real                               |
| `ForgotPassword`   | Solicitud de enlace de reset por email                                                      |
| `ResetPassword`    | Formulario de nueva contraseña usando token de `sessionStorage`                             |
| `LogoutModal`      | Confirmación antes de cerrar sesión                                                         |
| `Footer`           | Pie de página con aviso de proyecto académico                                               |

### Sistema de navegación

El frontend no usa React Router. La navegación se implementa mediante el estado `currentView` en `App.jsx`. Para mantener el historial del navegador funcional se usa `window.history.pushState` al navegar, se guarda la vista activa en `sessionStorage` y se escucha el evento `popstate` para recuperarla al pulsar el botón Atrás.

### Sistema de diseño CSS

Todo el CSS está escrito a mano sin Tailwind ni Bootstrap. Las variables globales en `:root` definen:

- Paleta de colores: rojo granate `#8b2332` como color de marca.
- Radios de los elementos.
- Unidad `100dvh` para evitar el bug de la barra del navegador móvil al calcular la altura de pantalla completa.

---

## 5. Uso de la aplicación

### Cómo registrarse

1. Hacer clic en el icono de usuario (esquina superior derecha) y seleccionar **Registro**.
2. Elegir el tipo de cuenta (cliente o comerciante).
3. Rellenar el formulario: nombre, apellidos, email, teléfono, dirección y contraseña.
4. Hacer clic en el enlace del email de verificación para activar la cuenta.

### Cómo iniciar sesión

Desde el mismo icono de usuario, introducir email y contraseña. Si se ha olvidado la contraseña, pulsar el enlace correspondiente, introducir el email y seguir el enlace recibido por correo.

### Instrucciones — Cliente

- **Explorar el mercado:** acceder al Marketplace (tarjetas), a la sección Puestos (lista filtrable) o al Plano SVG interactivo.
- **Comprar:** entrar en el puesto, seleccionar cantidad (gramos o unidades) y añadir al carrito.
- **Realizar el pedido:** abrir el carrito → Confirmar pedido → introducir código postal → elegir entre recogida en el mercado o entrega a domicilio → confirmar en la pasarela simulada (acepta cualquier número de tarjeta). Se recibe un email de confirmación.
- **Mis pedidos:** historial de compras accesible desde el desplegable del perfil. Permite cancelar pedidos en estado pendiente.
- **Mi perfil:** edición de nombre, apellidos, teléfono y dirección.

### Instrucciones — Comerciante

Al iniciar sesión se accede al panel de control con cuatro pestañas:

| Pestaña    | Funcionalidad                                                                               |
|------------|---------------------------------------------------------------------------------------------|
| Productos  | Crear, editar y eliminar artículos (imagen, precio, unidad de venta, stock)                 |
| Cestas     | Gestionar packs temáticos con precio fijo                                                   |
| Pedidos    | Ver sub-pedidos, actualizar estado (`pendiente → confirmado → preparando → listo`) y añadir notas |
| Perfil     | Subir imagen de portada y editar la especialidad del puesto                                 |

### Instrucciones — Gestor del mercado

Panel con estadísticas globales (número de pedidos, ingresos, desglose por estado), listado completo de todos los pedidos y opción de marcarlos como entregados.

---

## 6. Lanzamiento en local

### Requisitos previos

- Node.js ≥ 18 LTS
- npm 9 (incluido con Node 18)
- MySQL 8

### Paso 1 — Base de datos

```sql
CREATE DATABASE plaza_abastos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Sequelize crea todas las tablas automáticamente al arrancar el backend. No hay migraciones manuales.

### Paso 2 — Backend

```bash
git clone https://github.com/AntonioBarcel0/PlazaDeAbastos-Backend.git
cd PlazaDeAbastos-Backend
npm install
```

Crear el archivo `.env` en la raíz:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_contraseña_mysql
DB_NAME=plaza_abastos
JWT_SECRET=una_clave_secreta_larga_y_aleatoria
JWT_EXPIRE=30d
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxx
EMAIL_FROM=onboarding@resend.dev
FRONTEND_URL=http://localhost:5173
PORT=3001
```

:::tip Clave de Resend
Crea una cuenta gratuita en [resend.com](https://resend.com) y genera una API Key desde el panel.
:::

```bash
npm run dev
```

Servidor disponible en `http://localhost:3001`.

### Paso 3 — Frontend

```bash
git clone https://github.com/AntonioBarcel0/PlazaDeAbastos-Frontend.git
cd PlazaDeAbastos-Frontend
npm install
```

Crear el archivo `.env.local`:

```env
VITE_API_URL=http://localhost:3001/api
```

```bash
npm run dev
```

Aplicación disponible en `http://localhost:5173`.

### Paso 4 — Datos de prueba (opcional)

```bash
node seed.js
node seed-products.js
```

El primer script crea usuarios y la estructura base; el segundo añade productos de ejemplo por puesto.

---

## 7. Despliegue en la nube

### Servicios utilizados

| Servicio | Uso                        | Plan                           |
|----------|----------------------------|--------------------------------|
| Vercel   | Frontend (React + Vite)    | Hobby (gratuito)               |
| Railway  | Backend (Node.js) + MySQL  | Starter                        |
| Resend   | Emails transaccionales     | Gratuito (3000 emails/mes)     |

### Despliegue del frontend en Vercel

1. Conectar el repositorio `PlazaDeAbastos-Frontend` a Vercel desde el dashboard.
2. Vercel detecta automáticamente Vite y configura `npm run build`, directorio de salida `dist` y el preset del framework.
3. Añadir manualmente la variable de entorno `VITE_API_URL` apuntando a la URL del backend en Railway.

El despliegue es continuo: cada push a `main` lanza un redespliegue en producción. Los push a `dev` generan una URL de previsualización temporal.

### Despliegue del backend en Railway

1. Crear un nuevo proyecto en Railway importando `PlazaDeAbastos-Backend`.
2. Añadir el plugin de MySQL: Railway provisiona la base de datos y rellena automáticamente `DB_HOST`, `DB_PORT`, `DB_USER` y `DB_PASSWORD`.
3. Añadir manualmente: `DB_NAME` (`railway`), `JWT_SECRET`, `JWT_EXPIRE`, `RESEND_API_KEY`, `EMAIL_FROM`, `FRONTEND_URL` y `PORT`.

Railway usa `npm start` como comando de arranque automáticamente. Cada push a `main` lanza un redespliegue.

### Flujo completo de despliegue

```
dev (trabajo activo)
   └─► push → Vercel genera previsualización del frontend
   └─► revisar que funciona
   └─► merge dev → main + push
           ├─► Vercel redespliega frontend en producción
           └─► Railway redespliega backend
```

---

## 8. GitHub — Repositorios y estrategia de ramas

### Estructura de repositorios

Arquitectura multirrepo bajo el usuario [AntonioBarcel0](https://github.com/AntonioBarcel0):

- `PlazaDeAbastos-Frontend`
- `PlazaDeAbastos-Backend`

Esta separación permite que Vercel y Railway escuchen sus respectivos repositorios de forma independiente y que cada parte se pueda desplegar o revertir sin afectar a la otra.

### Estrategia de ramas

| Rama   | Uso                                                          |
|--------|--------------------------------------------------------------|
| `main` | Producción. Solo recibe merges desde `dev`. Cada push dispara un despliegue automático. |
| `dev`  | Desarrollo activo con commits incrementales.                 |

No se usan ramas de feature separadas al tratarse de un proyecto unipersonal.

### Estructura de commits

Los mensajes siguen un estilo imperativo en infinitivo que describe el efecto del cambio. Los commits en inglés tienden a ser más concisos para cambios puramente técnicos; los commits en español añaden contexto sobre la motivación o el comportamiento del usuario. Se evitan mensajes genéricos sin contexto como `fix` o `update`.

---

## 9. Decisiones de diseño

### Sin React Router

React Router añade complejidad en la configuración de rutas anidadas y en la gestión del historial del navegador que no aporta valor real en este proyecto. El estado `currentView` en `App.jsx` combinado con `window.history.pushState` y `sessionStorage` resuelve la navegación con pocas líneas de código, mantiene el botón Atrás completamente funcional y elimina una dependencia.

### Carrito con clave compuesta

El mercado puede tener varios puestos que vendan el mismo tipo de producto. Si el carrito identificara los ítems solo por `productId`, productos del mismo tipo de diferentes vendedores se mezclarían. La clave compuesta `productId + vendedorId` permite que el mismo artículo de dos proveedores diferentes coexista como líneas independientes en el carrito.

### Cantidades en gramos

Los productos vendidos por kilogramo almacenan la cantidad en **gramos enteros** en el carrito y en la base de datos. Esto evita los problemas de precisión de punto flotante al sumar decimales en JavaScript (`0.1 + 0.2 ≠ 0.3` en IEEE 754). La conversión a kilogramos solo ocurre en la capa de presentación.

### Emails con Resend

Resend ofrece una API REST simple sin necesidad de configurar un servidor SMTP propio ni gestionar contraseñas de aplicación de Gmail. Su plan gratuito cubre hasta 3000 emails al mes (suficiente para un proyecto académico) y proporciona logs de entrega en tiempo real. Frente a nodemailer con SMTP directo, tiene menos configuración y mejores tasas de entregabilidad en producción.

---

*Antonio Barceló Berlanga — TFG DAW 2025/2026*

# Cabina API

API REST en JSON para administrar una cabina de ensayo. Gestiona salas, bandas, músicos, equipo, reservas y préstamos de equipo. Está construida con Node.js, Express y Mongoose sobre MongoDB Atlas.

## Integrantes

- Kendall Rodríguez Sáenz
- Sebastián Salazar Díaz
- Sebastián Rojas Hernandez

## Instalación

```bash
npm install
```

## Configuración del `.env`

1. Copie el archivo `.env.example` a `.env`.
2. Complete la variable `MONGODB_URI` con la cadena de conexión de su clúster de MongoDB Atlas. Use sus propias credenciales.
3. Opcionalmente, defina `PORT`. El valor de ejemplo es `3000`.
4. En Atlas, agregue su dirección IP en **Network Access** (lista de IPs permitidas). Sin esto, la conexión al clúster falla.

```env
MONGODB_URI=mongodb+srv://<usuario>:<contraseña>@<cluster>.mongodb.net/<base_de_datos>?retryWrites=true&w=majority
PORT=3000
```

## Ejecución

```bash
npm run dev
```

Inicia el servidor con `nodemon`, que lo reinicia al detectar cambios. Para ejecutarlo sin reinicio automático existe `npm start`.

## Índices

Los índices declarados en los modelos y la consulta que atiende cada uno:

| Modelo | Índice | Consulta que atiende |
|---|---|---|
| Room | `name` (único) | Impide dos salas con el mismo nombre (responde 409). |
| Band | `name` (único) | Impide dos bandas con el mismo nombre (responde 409). |
| Musician | `email` (único) | Impide dos músicos con el mismo correo (responde 409). |
| Equipment | `name` (único) | Impide dos equipos con el mismo nombre (responde 409). |
| Booking | `{ room, date, startHour }` | Revisión de traslape en `validateBookingRules` (busca reservas activas de la misma sala y fecha), horario de una sala por día (`GET /api/rooms/:id/schedule`, ordenado por `startHour`) y verificación de reservas activas de una sala. |
| Loan | `{ booking }` | Préstamos de una reserva: los que se devuelven al cancelarla en `cancelBookingTx`, el virtual `loans` de la reserva y el filtro `?booking=` de `GET /api/loans`. |
| Loan | `{ equipment, status }` | Filtro `?equipment=` y `?status=` de `GET /api/loans`, cuando se combinan el equipo y el estado del préstamo. |
| Musician | `{ band }` | Conteo de músicos activos de una banda en `validateBookingRules` y listado de los músicos de una banda (`GET /api/bands/:id/musicians`). |

Los índices únicos de `name` y `email` los crea Mongoose a partir de `unique: true` en el esquema; los demás se declaran con `schema.index(...)`.

## Transacción

### Dónde está

Las dos transacciones están en `src/services/bookingTransactions.js` y usan `session.withTransaction`:

- `createBookingTx`: crea una reserva con sus préstamos y descuenta el equipo.
- `cancelBookingTx`: cancela una reserva, marca sus préstamos como devueltos y repone el equipo.

Ambas tocan tres colecciones: **Booking**, **Loan** y **Equipment**. Se ejecutan solo desde las rutas de reservas (`POST /api/bookings` y `PATCH /api/bookings/:id/cancel`).

### Orden de los pasos

`createBookingTx`:

1. Valida las reglas de la reserva con `validateBookingRules` (horas, máximo 3 horas, fecha, sala disponible, banda activa, cupo y traslape).
2. Por cada línea de equipo, lee el `Equipment` y verifica que existe y que hay unidades disponibles.
3. Crea el `Booking`.
4. Crea los `Loan` en estado `prestado`.
5. Descuenta cada equipo con `findOneAndUpdate` y `$inc: { availableUnits: -units }`, con la condición `availableUnits >= units`.

`cancelBookingTx`:

1. Busca el `Booking` y valida que el cambio a `cancelada` esté permitido (`assertTransition`).
2. Busca los `Loan` de la reserva en estado `prestado`.
3. Por cada uno, repone el equipo con `$inc: { availableUnits: +units }` y marca el préstamo como `devuelto`.
4. Marca el `Booking` como `cancelada`.

Si cualquier paso lanza un error, `withTransaction` aborta y no queda ningún cambio en las tres colecciones.

### Inventario con `$inc`

`availableUnits` se mueve con `$inc` únicamente dentro de estas dos transacciones. Dos excepciones, que no pasan por préstamos: al crear un equipo, `availableUnits` parte del `totalUnits` indicado, y `PUT /api/equipment/:id` recalcula `availableUnits` cuando se cambia `totalUnits`, respetando las unidades prestadas. El cliente no puede enviar `availableUnits` directamente.

### Cómo se probó el 409

La prueba se hace con la carpeta **Errores** de la colección de Postman. Los requests relevantes son:

- **Equipo de más de lo disponible**: `POST /api/bookings` pide 999 unidades de un equipo. La transacción responde 409 y se revierte. Este caso falla en el paso 2, antes de crear nada.
- **Traslape de reservas**: `POST /api/bookings` en la misma sala y fecha que la reserva activa de 19 a 21 h, pero de 20 a 22 h. Responde 409 en el paso 1.

Para comprobar que no queda ningún préstamo ni cambio de inventario, se compara el estado antes y después del request fallido con los requests de la colección: `Detalle de equipo` (`GET /api/equipment/:id`) debe mostrar el mismo `availableUnits`, y `Listar reservas` y `Listar préstamos` no deben mostrar registros nuevos. Esta comparación se hace de forma manual al revisar las respuestas; los requests solo verifican automáticamente el código 409.

La colección se ejecutó completa contra un clúster de MongoDB Atlas y todos los requests respondieron con el código esperado, incluidos los 409 de la carpeta **Errores**.

### Límite del traslape

La revisión de traslape es una lectura (`Booking.exists`) previa a la creación, dentro de la transacción. Con dos solicitudes simultáneas para la misma sala, fecha y horario, ambas pueden leer que no hay traslape antes de que la otra confirme, y las dos reservas podrían crearse. No existe un índice único que lo impida, porque un traslape de rangos horarios no se puede expresar con un índice único. Por eso la revisión de traslape no es completamente segura ante solicitudes concurrentes. En cambio, el descuento de inventario sí está protegido por la condición `availableUnits >= units` en el `findOneAndUpdate`.
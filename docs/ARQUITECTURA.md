# Arquitectura

Parte es una aplicación Next.js (App Router) con el backend en route handlers. No hay servicios aparte: el mismo proyecto sirve la interfaz y la API.

## Flujo de una mesa

```
Mesero ──foto──▶ /api/ticket/scan ──▶ Gemini (platillos y precios)
Mesero ──revisa──▶ POST /api/mesas ──▶ mesa abierta (código + token de mesero)
Comensal ──QR/enlace──▶ /m/[code] ──▶ join ──▶ claim (platillos) ──▶ pay
                                                     │
                                          POST /codi/qr  o  /codi/pn  (Pey)
                                                     │
Banco del comensal ──CoDi──▶ cuenta del restaurante
Pey ──webhook firmado──▶ /api/webhooks/pey ──▶ mesa y comensal marcados como pagados
```

Las pantallas consultan el estado de la mesa cada 2 s mientras la pestaña está visible. Si el webhook tarda, el servidor reconcilia consultando `GET /transaction/codi/qr/{id}` cada 6 s.

## Componentes

| Módulo | Responsabilidad |
|---|---|
| `src/lib/mesa.ts` | Reglas de negocio: abrir mesa, unirse, elegir platillos, cobrar, aplicar pagos, reconciliar |
| `src/lib/split.ts` | División exacta en centavos (sin pérdida de centavos) y propina. Con pruebas |
| `src/lib/pey.ts` | Cliente de la API de Pey: QR, cobro push y consulta de transacciones |
| `src/lib/gemini.ts` | Lectura del ticket con Gemini 2.5 Flash, con salida JSON validada por esquema |
| `src/lib/store.ts` | Persistencia: Postgres (Neon) con bloqueo de fila, o archivo local en desarrollo |
| `src/app/api/webhooks/pey` | Recepción del webhook (Standard Webhooks) |

## Persistencia

Cada mesa es un documento JSON en la tabla `mesas` (`code`, `data jsonb`, `updated_at`). La tabla se crea sola en el primer uso.

Toda modificación se hace dentro de una transacción con `SELECT … FOR UPDATE` sobre la fila de la mesa. Así, un webhook y un comensal que actúan al mismo tiempo se serializan y no se pisan. Sin `DATABASE_URL` se usa `.data/mesas.json` para desarrollo local.

## Seguridad

- Las API keys solo viven en el servidor y en variables de entorno.
- El servidor calcula y valida todos los montos en centavos. El cliente nunca fija lo que se cobra.
- El webhook se verifica con la firma y el cuerpo crudo, y es idempotente por `webhook-id` y `transactionId`.
- El mesero y cada comensal tienen un token propio. El navegador nunca recibe los tokens de otros.
- Límite de solicitudes por IP en lectura de ticket, apertura de mesa, ingreso y cobro.
- Los logs solo guardan identificadores. El celular del cobro push no se almacena.
- Parte no custodia ni dispersa fondos: cada pago va directo a la cuenta del restaurante.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `PEY_API_KEY` | API key de Pey (portal.pey.mx → Developer) |
| `PEY_WEBHOOK_SECRET` | Secreto `whsec_…` del webhook de esa key |
| `GEMINI_API_KEY` | Lectura de tickets |
| `DATABASE_URL` | Cadena de conexión de Postgres (Neon). Vacía en local |
| `APP_URL` | URL pública, para enlaces y la imagen al compartir. Opcional en Vercel |
| `PEY_MOCK` | Solo desarrollo: simula Pey. Se ignora en producción |

## Despliegue

Vercel (Next.js) y Neon (Postgres). En el portal de Pey, el webhook de la API key apunta a `https://<dominio>/api/webhooks/pey`.

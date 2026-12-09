# Parte

Cada quien paga lo suyo. Parte divide la cuenta del restaurante a partir de una foto del ticket: cada comensal marca lo que pidió y paga su parte con CoDi, directo a la cuenta del negocio.

Proyecto para el [Hackatón México 2026](https://hackatonmexico.com), integrado con CoDi mediante la [API de Pey](https://docs.pey.mx).

## Cómo funciona

1. **El mesero abre la mesa.** Toma foto al ticket y Gemini extrae los platillos y precios. Se revisan, se elige la propina y se abre la mesa.
2. **La mesa se une.** Cada comensal escanea el código de la mesa con su celular y escribe su nombre. No hay que instalar nada.
3. **Cada quien marca lo suyo.** Lo compartido se divide solo, al centavo, entre quienes lo marcaron.
4. **Paga con CoDi.** Cada comensal recibe un QR CoDi o un cobro push a la app de su banco por su monto exacto con propina.
5. **La mesa se cierra sola.** Pey confirma el pago por webhook y todas las pantallas se actualizan en vivo. Al cubrirse todos los platillos, la mesa queda pagada.

El dinero va directo a la cuenta del restaurante. Parte no custodia, concentra ni dispersa fondos.

## Uso de la API de Pey

| Endpoint | Uso |
|---|---|
| `POST /codi/qr` | QR CoDi por comensal, con su monto, concepto y metadatos de mesa y comensal |
| `POST /codi/pn` | Cobro push a la app bancaria del comensal |
| `GET /transaction/codi/qr/{id}` | Consulta de respaldo si el webhook tarda |
| Webhooks `codi.qr.payment_received` y `codi.pn.payment_received` | Confirmación del pago; marca al comensal como pagado y cierra la mesa |

El webhook se verifica con [Standard Webhooks](https://www.standardwebhooks.com/) sobre el cuerpo crudo y es idempotente por `webhook-id` y `transactionId`.

## Stack

Next.js 16 (App Router, route handlers), React 19, TypeScript, Tailwind CSS 4, Gemini 2.5 Flash, `qrcode`, `standardwebhooks`, Vitest.

## Correr en local

```bash
npm install
cp .env.example .env.local   # y llena las variables
npm run dev                  # http://localhost:3000
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Pruebas de la división de la cuenta |
| `npm run build` | Build de producción |
| `node --env-file=.env.local scripts/test-qr.mjs` | Crea un QR real de $0.01 para probar la API key |
| `node scripts/build-logo.mjs` | Regenera el logo desde `assets/logo-source.svg` |

Para desarrollar sin credenciales de Pey válidas, agrega `PEY_MOCK=1` a `.env.local`. Aparece un botón "Simular pago" que imita el webhook. Este modo está desactivado en producción.

## Despliegue (Vercel + Neon)

1. Crea una base en [Neon](https://neon.tech) y copia la cadena de conexión (DATABASE_URL). La tabla se crea sola.
2. Importa el repo en [Vercel](https://vercel.com) y define PEY_API_KEY, PEY_WEBHOOK_SECRET, GEMINI_API_KEY, DATABASE_URL y APP_URL.
3. En el portal de Pey, apunta el webhook a https://<dominio>/api/webhooks/pey.

## Estructura

```
src/
  app/
    page.tsx                 Landing
    mesa/nueva/              Abrir mesa (foto del ticket y revisión)
    mesa/[code]/             Pantalla del mesero
    m/[code]/                Pantalla del comensal
    api/
      ticket/scan/           Lectura del ticket con Gemini
      mesas/                 Crear mesa, unirse, elegir, cobrar
      webhooks/pey/          Webhook de Pey
  lib/
    pey.ts                   Cliente de la API de Pey
    mesa.ts                  Lógica de la mesa y los pagos
    split.ts                 División exacta en centavos
    gemini.ts                Lectura del ticket
    store.ts                 Almacenamiento
```

## Seguridad

- Las API keys solo viven en el servidor.
- Los montos se calculan en centavos y los valida el servidor; el cliente nunca fija lo que se cobra.
- Cada comensal y el mesero tienen un token propio.
- Límite de solicitudes por IP en los endpoints costosos.
- Los logs solo guardan identificadores, nunca datos bancarios. El celular del cobro push no se guarda.

## Documentación

Ver [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

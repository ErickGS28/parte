# Parte · Estado del proyecto

> Actualizado: 6 de diciembre de 2026
> Hackatón México 2026 (Pey / CoDi). Entrega: **12 dic, 23:59 CDMX**.

## Resumen

La app está construida y probada de punta a punta en **modo simulado**. Falta que el API de Pey acepte nuestra key (hoy responde `403`), desplegar y entregar.

| Área | Estado |
|---|---|
| Landing | Lista |
| Flujo de la app (mesero y comensal) | Listo, probado en navegador (móvil y escritorio) |
| Lectura del ticket con Gemini | Funciona (2.5 s, platillos y total correctos en la prueba) |
| Integración con Pey | Código listo, **sin probar en real: key da 403** |
| Despliegue | Pendiente (decidir plataforma) |
| Pago real de $0.01 | Pendiente |
| Repo en GitHub | Pendiente |
| Video y textos de entrega | Pendiente |

## Hackatón: dónde estamos en el portal (pey.build)

- [x] Unirse al hackatón
- [x] Crear equipo "Parte" (1 integrante)
- [x] Crear proyecto "Parte" (cuenta como **postulación**; cierra 10 dic)
- [ ] **Enviar proyecto** (entrega final). El formulario pide:
  - **product**: URL pública de la app desplegada.
  - **demo**: probablemente el video de ≤3 min (confirmar en Discord).
  - **Instrucciones** (opcional): cómo probar + enlace al repo + declaración de componentes de terceros.
  - Se puede reenviar mientras el hackatón siga abierto.

Requisitos de las reglas (sección 10 de hackatonmexico.com/reglas): descripción ≤500 palabras que diga cómo usa el API de Pey, demo pública, video ≤3 min con un cobro CoDi **real**, declaración de componentes previos y de terceros, instrucciones ≤1000 palabras. Una integración simulada no cumple (sección 6).

## Bloqueador: API de Pey responde 403

- Cualquier llamada a `api.pey.mx` con `Authorization: Bearer <key>` responde `403 {"message":"Forbidden"}`.
- Probado con 3 keys distintas. Sin header responde `401`, así que el formato es correcto y el problema está en la cuenta o la key.
- Portal de Pey: plan Free, Active, 0/50000 llamadas. Cuenta BBVA en **Pending** (hasta 5 días hábiles). Cuenta de pruebas de Pey registrada.
- **Acción:** preguntar en el Discord (https://discord.gg/eUeTRTm36x). No pegar keys.
- Cuando funcione: quitar `PEY_MOCK=1` de `parte/.env.local` y probar `node --env-file=.env.local scripts/test-qr.mjs` (debe responder `201` con `qrString`).

## Qué hace la app

1. **Abrir mesa** (`/mesa/nueva`): foto del ticket → Gemini extrae platillos y precios → se revisan, se elige propina (0/10/15/20%) → se abre la mesa. También hay captura manual.
2. **Pantalla del mesero** (`/mesa/[code]`): QR para entrar, compartir enlace, avance cobrado en vivo, estado de cada comensal, platillos sin elegir, ver el QR de cobro de cada quien.
3. **Comensal** (`/m/[code]`): escribe su nombre, toca lo que pidió (lo compartido se divide solo), ve su parte con propina, paga.
4. **Pago CoDi**: QR o cobro push a la app del banco (celular a 10 dígitos, no se guarda). La pantalla se actualiza sola al confirmarse el pago.
5. **Confirmación**: webhook firmado de Pey + consulta de respaldo cada 6 s. Al cubrirse todos los platillos, la mesa se marca pagada.

## Arquitectura

- **Next.js 16 + TypeScript + Tailwind 4**, un solo proyecto en `parte/`. El backend son route handlers en `src/app/api`.
- **Datos:** memoria + archivo `parte/.data/mesas.json`. Sirve en local o en un servidor de **un solo proceso**. No sirve en Vercel tal cual.
- **Tiempo real:** consulta cada 2 s mientras la pestaña está visible.

### Archivos clave

| Archivo | Qué hace |
|---|---|
| `src/lib/pey.ts` | Cliente de Pey: crear QR, crear push, listar transacciones. Modo simulado. |
| `src/lib/mesa.ts` | Lógica: abrir mesa, unirse, elegir, cobrar, aplicar pagos, reconciliar. |
| `src/lib/split.ts` | División exacta en centavos y propina. Con pruebas (`split.test.ts`). |
| `src/lib/gemini.ts` | Lectura del ticket con Gemini (`gemini-2.5-flash`, salida JSON con esquema). |
| `src/lib/store.ts` | Almacenamiento y serialización de escrituras. |
| `src/app/api/webhooks/pey/route.ts` | Webhook de Pey (Standard Webhooks). |
| `src/app/api/dev/simulate/route.ts` | Simula un pago. Solo con `PEY_MOCK=1` fuera de producción. |
| `scripts/build-logo.mjs` | Genera `public/logo.svg` desde `../proto-logo.svg`. |
| `scripts/test-qr.mjs` | Crea un QR real de $0.01 para probar la key. |

### Seguridad

- API keys solo en el servidor (`.env.local`, ignorado por git).
- Webhook verificado con la firma y el cuerpo crudo. Idempotente por `webhook-id` y `transactionId`.
- Montos en centavos, calculados y validados en el servidor.
- Tokens por comensal y por mesero; el navegador nunca ve los de otros.
- Límite de solicitudes por IP en lectura de ticket, abrir mesa, unirse y cobrar.
- Logs solo con IDs, sin datos bancarios.

## Variables de entorno (`parte/.env.local`)

| Variable | Estado |
|---|---|
| `PEY_API_KEY` | Puesta, pero Pey responde 403 |
| `PEY_WEBHOOK_SECRET` | **Vacía.** Se obtiene al configurar el webhook en el portal de Pey |
| `GEMINI_API_KEY` | Puesta y funcionando |
| `PEY_MOCK` | `1` (modo simulado). **Quitar** para usar Pey real |
| `DATABASE_URL` | Sin uso por ahora |

> Las keys de Pey y Gemini se compartieron por chat. **Rotarlas** antes de publicar el repo o grabar el video.

## Cómo correrlo

```bash
cd parte
npm run dev      # http://localhost:3000
npm test         # pruebas de la división
npm run build    # build de producción
```

Verificado: TypeScript, ESLint, 5 pruebas y `next build` pasan sin errores.

## Pendientes, en orden

1. **Resolver el 403 de Pey** en el Discord. Preguntar también:
   - si el campo "demo" del envío es el video;
   - si demostrar con la cuenta de pruebas de Pey cuenta como ambiente productivo si la BBVA no se activa antes del 12.
2. **Decidir despliegue:**
   - Render o Railway (un proceso con disco), funciona con el código actual; o
   - Vercel + Postgres en Neon, requiere cambiar `store.ts`.
3. Desplegar, configurar el webhook en el portal de Pey (`https://<dominio>/api/webhooks/pey`) y poner `PEY_WEBHOOK_SECRET`.
4. Pago real de $0.01 con QR y con push. Ajustar `normalizeTxs` en `pey.ts` si el formato real de transacciones difiere.
5. Rotar keys, crear repo en GitHub (sin `.env.local` ni `.data/`).
6. Grabar el video (≤3 min): ticket → mesa → dos comensales → pago real → mesa pagada.
7. Redactar descripción (≤500 palabras), instrucciones (≤1000) y declaración de terceros.
8. Enviar en pey.build. Reenviar si hay mejoras antes del cierre.
9. Opcional: aviso de privacidad corto por el cobro push (usa el celular del comensal).

## Componentes de terceros (para la declaración)

Next.js, React, Tailwind CSS, `qrcode`, `standardwebhooks`, `server-only`, Vitest, fuente Inter (Google Fonts), API de Gemini (Google) para leer tickets y API de Pey para CoDi. No hay código previo al hackatón; todo se construyó durante el periodo.

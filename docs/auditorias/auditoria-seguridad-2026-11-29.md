# Auditoría de ciberseguridad — Epikas Web

**Fecha:** 2026-11-29  
**Alcance:** repositorio `Epikas-web` (Vite + React 18 + TypeScript, Firebase Auth/Firestore, Vercel serverless, Tigris S3).  
**Rama analizada:** `test` (base `1bf89ab`).  
**Objetivo:** revisar claves/secretos, control de administrador, filtrado y validación de claves en código/APIs, reglas de datos y cabeceras; corregir los hallazgos y publicar en `test` y `master`.

## 1. Resumen ejecutivo

No se encontraron secretos versionados: ni `.env`, ni el JSON de cuenta de servicio, ni claves privadas aparecen en `git ls-files` ni en todo el historial (`git rev-list --objects --all`). Las variables de entorno están ignoradas correctamente y la clave pública de Firebase (`VITE_FIREBASE_API_KEY`) es pública por diseño y está protegida por reglas.

Sí se detectaron **cinco debilidades reales** y una dependencia vulnerable:

| ID     | Severidad | Hallazgo                                                                                                                                                         | Estado                      |
| ------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| SEC-01 | Alta      | `api/sign-upload.ts` interpolaba `productoId` sin validar en la clave S3 (`catalogo/<id>/...`), permitiendo `../` y sobreescritura de objetos con token de admin | Corregido                   |
| SEC-02 | Alta      | Reglas de `valoraciones` permitían a cualquier usuario autenticado escribir estrellas/f campos arbitrarios, burlando la validación de la API (que usa Admin SDK) | Corregido                   |
| SEC-03 | Media     | `api/images.ts` (DELETE) y `api/image.ts` (GET) solo validaban `startsWith("catalogo/")` y ausencia de `..`                                                      | Corregido                   |
| SEC-04 | Media     | El buscador de imágenes antiguas hacía un escaneo completo de Firestore por cada clave faltante (vector DoS)                                                     | Corregido                   |
| SEC-05 | Media     | `api/valoraciones.ts` no limitaba consultas ni validaba `productoId`                                                                                             | Corregido                   |
| SEC-06 | Alta      | 4 vulnerabilidades `high` en `@grpc/grpc-js@1.9.16` vía `firebase@13.4.0` (`npm audit`)                                                                          | Corregido con `overrides`   |
| SEC-07 | Baja      | CSP con `'unsafe-inline'` en `script-src` y `connect-src` amplio                                                                                                 | Riesgo residual documentado |

## 2. Metodología y evidencia de inventario

Comandos ejecutados sobre el repositorio:

```powershell
git ls-files | Select-String -Pattern '(^|/)\.env|serviceaccount|adminsdk|\.pem$|\.key$|secret|credencial'
# → solo .env.example

git rev-list --objects --all | Select-String -Pattern 'adminsdk|service.?account|\.env$|secret|credencial'
# → sin resultados (nunca se versionó una clave)

npm audit --omit=dev
# → antes: 4 high (@grpc/grpc-js <= 1.13.5)
# → después: found 0 vulnerabilities

git log --oneline --left-right origin/master...test
# → master es ancestro de test: push fast-forward posible
```

El archivo `epikas-accesorios-firebase-adminsdk-*.json` existe en el directorio de trabajo pero está ignorado por `.gitignore` (`*-firebase-adminsdk-*.json`). **No debe subirse al repositorio**; recomendación: moverlo fuera del workspace y rotarlo si alguna vez se compartió.

### Superficie revisada

- **Secretos y configuración:** `.env`, `.env.local`, `.env.example`, `.gitignore`, `vercel.json`, `src/lib/env.ts`, `src/lib/firebase.ts`.
- **Serverless:** `api/image.ts`, `api/images.ts`, `api/sign-upload.ts`, `api/valoraciones.ts`.
- **Datos:** `firestore.rules`, `src/lib/firestore/*`, hooks de carrito/favoritos/config.
- **Autenticación:** `src/contexts/AuthContext.tsx`, gating de `esAdmin` en UI, verificación JWT en APIs.
- **Cliente:** búsqueda de `eval`, `new Function`, `dangerouslySetInnerHTML`, almacenamiento local y cabeceras CSP.

## 3. Hallazgos detallados

### SEC-01 · Inyección de ruta en la firma de subida (Alta)

`api/sign-upload.ts` construía `catalogo/${productoId}/${Date.now()}.${extension}` con un `productoId` controlado por el cliente. Un administrador (o un token robado) podía enviar `productoId: "../../config"` para firmar una subida fuera del prefijo `catalogo/`. Además `size` negativo pasaba el filtro (`!size` es falso para `-1`) y la extensión se derivaba del nombre de archivo.

**Corrección:** validación estricta `^[A-Za-z0-9_-]{1,64}$` para `productoId`, `fileName` sin separadores de ruta y ≤200 caracteres, `size` entero en `1..5MB`, extensión derivada del `contentType` permitido.

### SEC-02 · Valoraciones manipulables desde el cliente (Alta)

`firestore.rules` permitía `create` a cualquier usuario autenticado con solo `uid` propio. La API valida estrellas 1..5, pero usa Admin SDK (by-pass de reglas): un usuario podía escribir directamente en Firestore con `estrellas: 999`, campos extra o `autor` de longitud arbitraria.

**Corrección:** reglas con `keys().hasOnly([...])`, `estrellas is int && >=1 && <=5`, longitudes de texto y propiedad del `uid`, tanto en `create` como en `update`.

### SEC-03 · Validación débil de claves de imagen (Media)

`api/images.ts` y `api/image.ts` aceptaban cualquier clave que empezara por `catalogo/` y no contuviera `..`. Secuencias como `catalogo/p-1/..%2f`, barras invertidas o caracteres de control no se filtraban; tampoco había límite de longitud.

**Corrección:** allowlist `^catalogo/[A-Za-z0-9_-]+(/[A-Za-z0-9_.-]+)+$`, longitud ≤200, rechazo de control chars y barras invertidas antes de cualquier acceso a S3 o Firestore.

### SEC-04 · Escaneo Firestore por imagen faltante (Media)

Tras el arreglo de imágenes antiguas, `/api/image` consultaba toda la colección `productos` por cada clave no encontrada. Un atacante podía generar muchas peticiones con claves aleatorias y disparar lecturas ilimitadas.

**Corrección:** la búsqueda solo se intenta para claves con aspecto de subida antigua (≥2 segmentos), la consulta lleva `.limit(200)` y los resultados se cachean en memoria 5 minutos (máx. 200 entradas).

### SEC-05 · Consultas y entradas sin acotar en valoraciones (Media)

`GET /api/valoraciones?producto=...` podía devolver un número ilimitado de documentos y aceptar identificadores arbitrarios; la comprobación de duplicados tampoco estaba acotada.

**Corrección:** validación `^[A-Za-z0-9_-]{1,128}$` en GET y POST, `.limit(200)` en ambas consultas y rechazo de caracteres de control en texto.

### SEC-06 · Dependencia vulnerable (Alta)

`npm audit --omit=dev` reportaba 4 avisos `high` en `@grpc/grpc-js@1.9.16` (cadena `firebase → @firebase/firestore`). `npm audit fix --force` proponía bajar Firebase a 9.14 (cambio rompiente).

**Corrección:** `overrides: { "@grpc/grpc-js": "^1.14.7" }` en `package.json`, manteniendo `firebase@13.4.0`. `npm install` → `found 0 vulnerabilities`; `firebase-admin` y `firebase` comparten la misma versión deduplicada.

### SEC-07 · Cabeceras (Baja / residual)

Ya existían `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y HSTS. Se refuerza CSP con `frame-src 'none'`, `worker-src 'self'` y `upgrade-insecure-requests`. Se mantiene `'unsafe-inline'` porque el HTML base y el tema lo necesitan; riesgo residual mitigado por el resto de directivas.

## 4. Controles que ya estaban correctos

- Escritura de `productos`, `site_config`, `portada_config` y `page_sections` restringida a administradores mediante `esAdmin()` en Firestore.
- APIs de administración (`sign-upload`, `images`) verifican el JWT de Firebase **y** el rol `admin` leyendo `/perfiles/{uid}` con Admin SDK.
- `/api/valoraciones` verifica emisor/audiencia del token y deriva el `uid` del token, nunca del cuerpo.
- Perfiles, favoritos y carrito con acceso por `uid`; el rol no se puede cambiar desde el cliente.
- No hay `eval`, `new Function` ni inyección HTML controlada por datos: el único `dangerouslySetInnerHTML` es JSON-LD generado por la app (`SchemaMarkup.tsx`).

## 5. Riesgos residuales y recomendaciones

1. **Rotar la cuenta de servicio** de Firebase periódicamente y nunca guardarla dentro del repo; idealmente inyectarla solo como variable de Vercel.
2. **Firebase App Check** para las APIs públicas (`/api/valoraciones`, `/api/image`) y limitar abuso desde clientes no autorizados.
3. **Rate limiting** en el edge para `/api/valoraciones` y `/api/image` (además de los límites en Firestore).
4. **Aplicar las reglas** con `firebase deploy --only firestore:rules`: el archivo está corregido en el repo, pero las reglas activas en producción deben desplegarse por separado.
5. Sustituir `'unsafe-inline'` por hashes/nonces cuando el pipeline de build lo permita.
6. Mantener `npm audit` en CI; el `overrides` evita la regresión de `@grpc/grpc-js`.

## 6. Verificación

Todas las correcciones se escribieron con TDD (prueba en rojo → implementación mínima → verde). Evidencia real:

```text
# Reglas y CSP (antes del arreglo)
Test Files  1 failed (1)      Tests  4 failed | 4 passed (8)

# APIs endurecidas — 5 archivos de prueba
Test Files  5 passed (5)      Tests  34 passed (34)

# Reglas y CSP (después)
Test Files  1 passed (1)      Tests  8 passed (8)

# Suite completa
Test Files  38 passed (38)    Tests  203 passed (203)

npm run typecheck  → sin diagnósticos (exit 0)
npm run lint       → 0 errores (17 warnings preexistentes, ninguno nuevo)
npm run build      → ✓ built in 12.72s
npm audit --omit=dev → found 0 vulnerabilities
```

Archivos modificados por la auditoría:

- `api/image.ts`, `api/images.ts`, `api/sign-upload.ts`, `api/valoraciones.ts`
- `firestore.rules`, `vercel.json`
- `package.json`, `package-lock.json` (`overrides` de `@grpc/grpc-js`)
- Pruebas: `src/test/apiImage.test.ts`, `apiImageFallback.test.ts`, `apiImages.test.ts`, `signUpload.test.ts`, `valoracionesApi.test.ts` (nueva), `firestoreRulesSeguridad.test.ts` (nueva)
- Este informe: `docs/auditorias/auditoria-seguridad-2026-11-29.md`

## 7. Conclusión

Los secretos no estaban expuestos en el repositorio; las debilidades estaban en la validación de entradas de las APIs serverless y en las reglas de Firestore para valoraciones. Tras los cambios, las APIs rechazan claves e identificadores mal formados antes de tocar S3/Firestore, las consultas están acotadas y cacheadas, las valoraciones están validadas también a nivel de reglas, la dependencia vulnerable quedó en 0 avisos y las cabeceras son más estrictas. Queda como trabajo externo desplegar las reglas de Firestore y rotar/mover la cuenta de servicio.

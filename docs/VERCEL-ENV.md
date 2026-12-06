# Variables de entorno para Vercel

El archivo `.env` de la raíz ya está generado con tus valores reales (Firebase + Tigris + service account). **No se sube a Git** (está en `.gitignore`).

## Opción A: Dashboard de Vercel

1. Entrar a tu proyecto en <https://vercel.com>.
2. **Settings → Environment Variables**.
3. Por cada variable del `.env`, crear una entrada con el mismo nombre y valor. Marcar **Production**, **Preview** y **Development**.
4. Variables (los valores están en `.env`, no los pegues aquí):

**Frontend (`VITE_*`, se incluyen en el bundle; son públicas por diseño):**

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_SITE_URL`
- `IMAGEN_EJEMPLO_URL`

**Solo servidor (nunca con `VITE_*`):**

- `FIREBASE_SERVICE_ACCOUNT_B64` (**recomendado**: el JSON completo en base64; se pega sin riesgo de que el editor altere los `\n` de la `private_key`) o `FIREBASE_SERVICE_ACCOUNT_JSON` (JSON en una sola línea). Generarlo:

  ```powershell
  $l = (Select-String -Path .env -Pattern '^FIREBASE_SERVICE_ACCOUNT_JSON=').Line
  $json = $l -replace '^FIREBASE_SERVICE_ACCOUNT_JSON=',''
  [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($json)) | Set-Clipboard
  ```

- `TIGRIS_ENDPOINT`
- `TIGRIS_BUCKET`
- `TIGRIS_ACCESS_KEY_ID`
- `TIGRIS_SECRET_ACCESS_KEY`
- `TIGRIS_PUBLIC_BASE_URL`
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_ENDPOINT_URL_IAM`, `AWS_REGION` (compatibilidad)

5. **Redeploy** desde Deployments → «Redeploy» para que las variables tomen efecto.

## Opción B: CLI (si ya hiciste `vercel login` y `vercel link`)

```bash
npx vercel env add VITE_FIREBASE_API_KEY production < .env
```

Repetir para cada nombre. Para development/preview cambia `production` por `development`/`preview`.

## Límite de funciones serverless (plan Hobby)

Vercel Hobby permite **12 funciones** por deployment, una por cada archivo de `api/`. Si el build falla con:

> No more than 12 Serverless Functions can be added to a Deployment on the Hobby plan.

hay que fusionar o borrar endpoints antes de añadir otro. Estado actual (11): `health`, `image`, `images`, `mcp`, `metricas`, `metricas-usuario`, `sign-upload`, `sitemap`, `stock`, `valoraciones`, `venta`.

`api/metrica-vista.ts` y `api/metrica-click.ts` se eliminaron porque `POST /api/metricas` con `tipo: "vistas"` o `"clicks"` hace lo mismo desde el commit `fix: métricas en vivo`.

## Verificar credenciales del servidor

El endpoint `GET /api/health` comprueba en producción que el service account se puede leer y que Firestore responde:

```bash
curl https://epikas.vercel.app/api/health
```

- `{"ok":true,...}` → credenciales correctas.
- `paso: "private_key"` → el `private_key` del JSON se pegó incompleto (suele pasar al copiar el archivo). Genera una clave nueva en **Firebase Console → Project settings → Service accounts → Generate new private key** y pega el JSON completo.
- `paso: "json"` → el valor no es JSON válido.
- `paso: "env"` → falta la variable.

Para comprobar la configuración web (la que se inyecta en el bundle) abre la consola del navegador: si el login devuelve `auth/api-key-not-valid`, la `VITE_FIREBASE_API_KEY` es falsa o de plantilla. Cópiala de **Firebase Console → Project settings → Your apps → Web app**.

Recuerda que las `VITE_*` se inyectan en **build**: después de cambiarlas hay que hacer un redeploy nuevo (no basta «Promote»).

## Permisos de la clave de Tigris

Los permisos de la clave y la política CORS del bucket ya fueron aplicados con el service account de Firebase. Si vuelves a crear la clave, repite esta política y el CORS:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:ListBucket", "s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
      "Resource": ["arn:aws:s3:::epikas-catalogo", "arn:aws:s3:::epikas-catalogo/*"]
    }
  ]
}
```

Sin esto, el panel no podrá listar ni subir/borrar imágenes aunque las variables estén correctas.

## Verificación rápida

Con `.env` cargado localmente:

```bash
npm run dev
node --env-file=.env scripts/subir-imagen-ejemplo.mjs
```

Luego entra con `mjsdiegoverde@gmail.com`, abre el panel y prueba la pestaña **Imágenes**.

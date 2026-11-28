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

- `FIREBASE_SERVICE_ACCOUNT_JSON` (JSON en una sola línea)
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

## Permisos de la clave de Tigris (pendiente)

La clave `tid_...` actualmente responde **AccessDenied** para `ListObjects`, `PutObject` y `DeleteObject` en `epikas-catalogo`. En Tigris → Access Keys, edita la política para permitir:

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

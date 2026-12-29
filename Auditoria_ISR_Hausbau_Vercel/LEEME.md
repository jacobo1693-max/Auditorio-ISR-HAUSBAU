# Auditoría ISR · Hausbau — Vercel

Versión independiente del sitio original, con todo el catálogo de 67 empleados, importador semanal de Microsip, acumulados, cálculo inverso de bonos, horas extras y perfiles de antigüedad. No necesita una cuenta de ChatGPT para funcionar una vez desplegada en Vercel.

## 1. Respalda la información previa

En la aplicación original, entra en **Nóminas Microsip → Respaldar nóminas y revisiones** y guarda ese JSON en tu computadora. Si utilizaste **Empleados y registros**, descarga también su **Respaldo JSON**. Los datos capturados en el navegador de la aplicación anterior no se transfieren automáticamente a un dominio nuevo.

## 2. Sube el proyecto a GitHub

1. Descomprime el ZIP.
2. Crea un repositorio de GitHub **privado** (por ejemplo, `auditoria-isr-hausbau`).
3. Carga las carpetas y archivos descomprimidos al nivel raíz del repositorio. Debe verse `vercel.json` en el nivel superior, junto a `api`, `private`, `public` y `package.json`. No subas únicamente el ZIP.
4. No cambies la visibilidad del repositorio a pública: el código privado contiene nombres, números de empleado, departamento y sueldos diarios.

## 3. Despliega en Vercel

1. Abre https://vercel.com/new e importa tu repositorio privado.
2. Elige **Other** como Framework Preset. Deja el directorio raíz del proyecto en la raíz del repo. La configuración `vercel.json` establece `public` como salida estática para no publicar directamente los archivos privados.
3. En **Environment Variables**, agrega:

   | Nombre | Valor |
   | --- | --- |
   | `APP_USERNAME` | `jacob` (puedes usar otro nombre sin dos puntos) |
   | `APP_PASSWORD` | Tu propia contraseña segura de al menos 16 caracteres |

   Configura ambas en Production y Preview si también utilizarás las vistas previas. No pongas la contraseña en GitHub, en un archivo público ni en la URL.
4. Pulsa Deploy. Abre el enlace HTTPS generado e ingresa el usuario y la contraseña cuando el navegador los solicite.
5. Si no configuraste la contraseña antes de desplegar o la cambias después, vuelve a desplegar el proyecto.

La app y cada archivo de código, incluido el catálogo, pasan por una función de Vercel que verifica la autenticación HTTP Basic. No se incluyen datos del catálogo en el directorio estático público y se impide su cacheo. Usa HTTPS y una contraseña larga y única; no compartas credenciales. El inicio de sesión no es una cuenta independiente por trabajador.

## 4. Verifica y restaura los datos

- En una ventana privada, abre el dominio de Vercel. Antes de ingresar las credenciales, la aplicación debe solicitar autenticación.
- Comprueba que aparecen los 67 empleados en el selector.
- En **Nóminas Microsip → Restaurar respaldo** importa el JSON de nóminas, perfiles y revisiones que guardaste.
- En **Empleados y registros → Importar respaldo** importa el segundo JSON, si lo utilizabas.
- Si no tenías datos guardados, puedes importar de nuevo cada listado semanal de Excel.

Los listados semanales, acumulados y revisiones se guardan localmente en el navegador. No hay base de datos compartida entre computadoras. Descarga respaldos regularmente. Las fechas de alta todavía deben completarse porque no estaban en el listado semanal original. El cálculo de ISR sigue usando parámetros 2026 y el ajuste de bono compensa ISR, no deducciones de IMSS; la versión no usa tarifas 2027 aún.

## Pruebas

El proyecto no requiere dependencias de terceros. Ejecuta `npm test` con Node.js para verificar la autenticación de cada recurso, las rutas permitidas, los 67 empleados, el cálculo del bono de ejemplo y la separación del directorio estático. Estas son pruebas locales, no sustituyen comprobar el despliegue real en tu propia cuenta de Vercel.

Documentación oficial:
- https://vercel.com/docs/git
- https://vercel.com/docs/environment-variables/managing-environment-variables
- https://vercel.com/docs/project-configuration/vercel-json

No borres el sitio anterior hasta haber comprobado el nuevo despliegue y restaurado los respaldos.

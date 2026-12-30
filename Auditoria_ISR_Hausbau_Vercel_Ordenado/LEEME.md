# Auditoría ISR · Hausbau — Vercel

Versión independiente del sitio original, con todo el catálogo de 66 empleados, importador semanal de Microsip, acumulados, cálculo inverso de bonos, horas extras y perfiles de antigüedad. No necesita una cuenta de ChatGPT para funcionar una vez desplegada en Vercel.

## 1. Respalda la información previa

En la aplicación original, entra en **Nóminas Microsip → Respaldar nóminas y revisiones** y guarda ese JSON en tu computadora. Si utilizaste **Empleados y registros**, descarga también su **Respaldo JSON**. Los datos capturados en el navegador de la aplicación anterior no se transfieren automáticamente a un dominio nuevo.

## 2. Sube el proyecto a GitHub

1. Descomprime el ZIP.
2. Crea un repositorio de GitHub **privado** (por ejemplo, `auditoria-isr-hausbau`).
3. Carga las carpetas y archivos descomprimidos al nivel raíz del repositorio. Debe verse `vercel.json` en el nivel superior, junto a `api`, `private`, `public` y `package.json`. No subas únicamente el ZIP.
4. No cambies la visibilidad del repositorio a pública: el código privado contiene nombres, números de empleado, departamento y sueldos diarios.

## 3. Despliega en Vercel

1. Abre https://vercel.com/new e importa tu repositorio privado.
2. Elige **Other** como Framework Preset. Deja Root Directory vacío si subiste los archivos a la raíz. En el repositorio actual de Jacob, el valor correcto es Auditoria_ISR_Hausbau_Vercel. La configuración `vercel.json` establece `public` como salida estática para no publicar directamente los archivos privados.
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
- Comprueba que aparecen los 66 empleados activos en el selector y que sus fechas de alta se cargan al seleccionarlos.
- En **Nóminas Microsip → Restaurar respaldo** importa el JSON de nóminas, perfiles y revisiones que guardaste.
- En **Empleados y registros → Importar respaldo** importa el segundo JSON, si lo utilizabas.
- Si no tenías datos guardados, puedes importar de nuevo cada listado semanal de Excel.

Los listados semanales, acumulados y revisiones se guardan localmente en el navegador. No hay base de datos compartida entre computadoras. Descarga respaldos regularmente. Las fechas de alta se precargan desde el Excel del titular, conservando las fechas y prestaciones que hayas guardado manualmente. El empleado 756 queda fuera del catálogo activo; si aparece en una nómina histórica seleccionada, se conserva para auditoría. Los tres empleados anotados como turno nocturno tienen 40 horas normales semanales por defecto, editables en pantalla. El cálculo de ISR sigue usando parámetros 2026 y el ajuste de bono compensa ISR, no deducciones de IMSS; la versión no usa tarifas 2027 aún.

## Pruebas

El proyecto no requiere dependencias de terceros. Ejecuta `npm test` con Node.js para verificar la autenticación de cada recurso, las rutas permitidas, los 66 empleados, el cálculo del bono de ejemplo y la separación del directorio estático. Estas son pruebas locales, no sustituyen comprobar el despliegue real en tu propia cuenta de Vercel.

Documentación oficial:
- https://vercel.com/docs/git
- https://vercel.com/docs/environment-variables/managing-environment-variables
- https://vercel.com/docs/project-configuration/vercel-json

No borres el sitio anterior hasta haber comprobado el nuevo despliegue y restaurado los respaldos.

## Actualización del catálogo de diciembre de 2026

En el repositorio existente, abre la carpeta Auditoria_ISR_Hausbau_Vercel y reemplaza su contenido por los archivos descomprimidos de esta versión, conservando la estructura. No subas el ZIP como archivo ni agregues otra carpeta dentro. No se necesitan nuevas variables de entorno. Las nóminas y revisiones del mismo dominio siguen guardadas en el navegador. Antes de actualizar, descarga un respaldo.

## Orden de empleados

El catálogo, selectores, listados semanales y registros se presentan en orden numérico ascendente por número de empleado (8, 77, 91...). Importar una nómina no cambia este orden: un empleado nuevo con el número más alto aparece al final. Un número menor se inserta en la posición numérica correspondiente.

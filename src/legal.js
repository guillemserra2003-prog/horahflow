/* =========================================================
   HorahFlow · Textos legales (España / UE)
   Datos del titular en CFG.legal. El aviso legal solo se muestra
   cuando están completos (LSSI art. 10).
   ========================================================= */
const LEGAL_UPDATED = '10 de diciembre de 2026';
const LG = () => Object.assign({ name: 'Guillem Serra Sentinella', email: 'gserrasentinella@gmail.com', nif: '', address: '' }, CFG.legal || {});
const legalComplete = () => !!(LG().nif && LG().address);

const LEGAL = {
  privacidad: {
    title: 'Política de privacidad',
    html: () => { const L = LG(); return `
<p>En HorahFlow nos tomamos en serio tu privacidad, sobre todo porque trabajamos con información sobre tus gastos. Aquí te explicamos, sin letra pequeña, qué datos tratamos, para qué y qué derechos tienes, conforme al Reglamento General de Protección de Datos (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD).</p>

<h2>1. Responsable del tratamiento</h2>
<ul><li><b>Responsable:</b> ${esc(L.name)}</li>${L.nif ? `<li><b>NIF:</b> ${esc(L.nif)}</li>` : ''}${L.address ? `<li><b>Domicilio:</b> ${esc(L.address)}</li>` : ''}
<li><b>Correo para cualquier cuestión de privacidad:</b> <a class="link" href="mailto:${esc(L.email)}">${esc(L.email)}</a></li></ul>

<h2>2. Qué datos tratamos</h2>
<ul>
<li><b>Datos de tu cuenta:</b> nombre, correo electrónico y contraseña (guardada cifrada; nadie puede leerla, tampoco nosotros).</li>
<li><b>Datos de tus recibos:</b> cuando subes archivos o pegas texto, el análisis se hace en tu navegador. Si usas el <b>reenvío automático</b>, los correos que reenvías a tu dirección privada de HorahFlow llegan a nuestro servidor (también los que reenvías como archivo adjunto para traer tu historial): los que no parecen un cobro, o son más antiguos que el historial de tu plan, se descartan al momento sin guardarse, y los recibos esperan como máximo 60 días hasta que la app los importa, momento en que se borran del servidor. Si un recibo trae la factura en PDF y el importe solo aparece ahí, leemos ese PDF en nuestro servidor y lo borramos en cuanto tenemos el texto, normalmente en unos segundos. De cada recibo guardamos en tu cuenta solo un fragmento con el comercio, el importe, la fecha y la frecuencia. <b>Nunca guardamos tus correos completos ni los que no son recibos.</b></li>
<li><b>Tus preferencias en la app:</b> qué suscripciones usas, cuáles has cancelado, avisos, etc.</li>
<li><b>Datos de pago:</b> si contratas un plan, el pago lo procesa Stripe. HorahFlow no ve ni guarda los datos de tu tarjeta; solo recibimos el estado de tu suscripción.</li>
<li><b>Estadísticas anónimas de visitas</b> (sin cookies ni identificadores personales), con Vercel Web Analytics.</li>
<li><b>Origen de tu visita:</b> si llegas desde un enlace de nuestros anuncios, guardamos durante esa sesión del navegador de qué campaña vienes (por ejemplo, «instagram / enero») y, si te registras, lo anotamos en tu cuenta. Nada más.</li>
<li><b>Medición de anuncios, solo si la aceptas:</b> si aceptas las cookies de Meta, el píxel de Meta recibe que has visitado páginas públicas de horahflow.com y, en su caso, que te has registrado o has contratado un plan, junto con datos técnicos de tu navegador (identificadores de cookie, dirección IP, tipo de dispositivo). <b>Nunca recibe nada de dentro de tu cuenta:</b> ni tus recibos, ni tus importes, ni tu nombre o tu correo.</li>
<li><b>Datos técnicos mínimos:</b> registros de acceso y seguridad (por ejemplo, dirección IP y hora de inicio de sesión) que generan nuestros proveedores para proteger el servicio.</li>
</ul>
<p>No pedimos ni tratamos datos bancarios, ni contraseñas de tu correo, ni datos especialmente protegidos.</p>

<h2>3. Para qué los usamos y con qué base legal</h2>
<ul>
<li><b>Prestarte el servicio</b> (crear tu cuenta, analizar tus recibos, mostrarte tus gastos, alertas y consejos): ejecución del contrato que aceptas al registrarte (art. 6.1.b RGPD).</li>
<li><b>Recibir los recibos que reenvías</b> a tu dirección privada: ejecución del contrato. Tú decides qué se reenvía y puedes quitar el reenvío o eliminar la dirección cuando quieras.</li>
<li><b>Gestionar pagos y facturación:</b> ejecución del contrato y cumplimiento de obligaciones legales fiscales (art. 6.1.c RGPD).</li>
<li><b>Seguridad y prevención del fraude:</b> interés legítimo en mantener el servicio seguro (art. 6.1.f RGPD).</li>
<li><b>Correos de servicio</b> (confirmar tu cuenta, cambiar la contraseña, avisos importantes sobre tu cuenta o tu plan): ejecución del contrato. No te enviaremos publicidad sin tu permiso.</li>
<li><b>Avisos por correo de los planes de pago</b> (próximos cobros, fugas detectadas y resumen mensual): ejecución del contrato. Puedes desactivarlos en Ajustes.</li>
<li><b>Saber qué campaña trajo cada registro</b> (origen de la visita): interés legítimo en medir qué funciona de nuestra promoción, con el mínimo de datos (art. 6.1.f RGPD).</li>
<li><b>Medir nuestros anuncios en Facebook e Instagram</b> (píxel de Meta): tu consentimiento (art. 6.1.a RGPD y art. 22.2 LSSI). Puedes retirarlo en cualquier momento desde «Configurar cookies», al pie de la web o en Ajustes, y retirarlo no afecta a nada de lo anterior.</li>
</ul>
<p>No vendemos tus datos, <b>nunca usamos lo que hay en tu cuenta (recibos, importes, suscripciones) para publicidad</b> y no tomamos decisiones automatizadas con efectos jurídicos sobre ti.</p>

<h2>4. Inteligencia artificial</h2>
<p>Para responder a tus preguntas en Flow, generar tu análisis personalizado y leer recibos poco habituales usamos la IA de Anthropic (Claude) desde nuestro servidor. Solo le enviamos un resumen de tus gastos o el fragmento del recibo, nunca tus correos completos ni tus datos de acceso. Anthropic actúa como encargado del tratamiento y no utiliza estos datos para entrenar sus modelos. Las respuestas de la IA son orientativas y pueden contener errores.</p>

<h2>5. Uso de datos de Google</h2>
<p>Hoy HorahFlow no se conecta directamente a tu cuenta de Google. Cuando ofrezcamos la conexión con Gmail, el uso y la transferencia de la información recibida de las API de Google cumplirán la <a class="link" href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener">Política de Datos de Usuario de los Servicios API de Google</a>, incluidos los requisitos de uso limitado, con permiso de solo lectura y únicamente para encontrar tus recibos.</p>

<h2>6. Quién más trata tus datos (encargados del tratamiento)</h2>
<p>Para funcionar usamos proveedores que tratan datos por cuenta nuestra, con contrato y garantías:</p>
<ul>
<li><b>Supabase</b>: base de datos y cuentas de usuario. Servidores en la Unión Europea (Frankfurt, Alemania).</li>
<li><b>Vercel</b>: alojamiento de la web.</li>
<li><b>Stripe</b>: pagos y facturación.</li>
<li><b>Resend</b>: envío de los correos del servicio y recepción de los recibos que reenvías a tu dirección de HorahFlow.</li>
<li><b>Anthropic</b>: inteligencia artificial (ver apartado 4).</li>
<li><b>ImprovMX</b>: reenvío de los correos que nos escribes a hola@horahflow.com.</li>
</ul>
<p><b>Meta Platforms Ireland Limited</b> (Facebook e Instagram), solo si aceptas las cookies de medición: para la recogida y el envío de esos datos desde nuestra web, HorahFlow y Meta somos corresponsables del tratamiento; lo que Meta hace después con ellos lo decide Meta, según su <a class="link" href="https://www.facebook.com/privacy/policy" target="_blank" rel="noopener">política de privacidad</a>.</p>
<p>Algunos de estos proveedores tienen sede en Estados Unidos. Cuando hay transferencias internacionales, se realizan con las garantías previstas en el RGPD: el Marco de Privacidad de Datos UE-EE. UU. o cláusulas contractuales tipo aprobadas por la Comisión Europea.</p>

<h2>7. Cuánto tiempo los conservamos</h2>
<ul>
<li>Mientras tengas tu cuenta activa.</li>
<li>Los recibos reenviados pendientes de importar: hasta que la app los importa, y como máximo 60 días.</li>
<li>Si borras tus recibos o eliminas tu cuenta desde Ajustes, los borramos de inmediato de la aplicación. Las copias de seguridad técnicas se eliminan solas en un máximo de 7 días.</li>
<li>Los datos de facturación se conservan el tiempo que exige la ley (normalmente 6 años, art. 30 del Código de Comercio).</li>
</ul>

<h2>8. Tus derechos</h2>
<p>Puedes ejercer en cualquier momento tus derechos de <b>acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad</b>, así como <b>retirar tu consentimiento</b>, escribiendo a <a class="link" href="mailto:${esc(L.email)}">${esc(L.email)}</a>. Muchas de estas acciones las puedes hacer tú mismo desde <b>Ajustes</b> (editar tu nombre, borrar tus recibos, eliminar tu cuenta, exportar tus datos en el plan Pro). En cualquier plan, también el Gratis, puedes pedirnos por correo una copia de tus datos en un formato estándar y te la enviaremos sin coste.</p>
<p>Si consideras que no hemos atendido bien tu solicitud, puedes reclamar ante la <a class="link" href="https://www.aepd.es" target="_blank" rel="noopener">Agencia Española de Protección de Datos</a>.</p>

<h2>9. Seguridad</h2>
<p>Aplicamos medidas técnicas y organizativas adecuadas al riesgo, como exige el artículo 32 del RGPD. Puedes ver un resumen visual en nuestra <a class="link" href="/seguridad/">página de seguridad</a>.</p>
<ul>
<li><b>Sin contraseñas de terceros:</b> nunca te pedimos la contraseña de tu banco ni de tu correo, y no tenemos acceso a tu bandeja de entrada. Solo recibimos los correos que tú decides reenviarnos.</li>
<li><b>Cifrado:</b> todas las conexiones van cifradas (HTTPS/TLS). Los datos guardados en nuestra base de datos y sus copias de seguridad están cifrados con AES-256.</li>
<li><b>Servidores en la Unión Europea:</b> tu cuenta y tus recibos se guardan en Frankfurt (Alemania).</li>
<li><b>Aislamiento por usuario:</b> reglas de seguridad en la propia base de datos impiden que una cuenta lea o modifique los datos de otra.</li>
<li><b>Mínimo de datos:</b> descartamos al momento lo que no es un recibo, guardamos solo un fragmento de cada recibo y borramos del servidor los recibos pendientes en cuanto la app los importa (máximo 60 días) y los PDF en cuanto los leemos.</li>
<li><b>Contraseñas protegidas:</b> tu contraseña de HorahFlow se guarda cifrada con un algoritmo de un solo sentido; nadie puede leerla, tampoco nosotros.</li>
<li><b>Pagos fuera de nuestros servidores:</b> los datos de tu tarjeta los gestiona Stripe; nosotros nunca los vemos. Tu plan solo puede cambiarlo nuestro servidor tras la confirmación de Stripe.</li>
<li><b>Claves fuera del navegador:</b> las claves de acceso a los servicios internos solo están en el servidor, nunca en la web.</li>
<li><b>Control total para ti:</b> puedes desactivar el reenvío cuando quieras, borrar tus recibos o eliminar tu cuenta desde Ajustes.</li>
</ul>
<p><b>Ningún sistema es invulnerable al 100 %.</b> Si alguna vez se produjera una brecha de seguridad que afectara a tus datos personales, la notificaremos a la Agencia Española de Protección de Datos en un plazo máximo de 72 horas y, si puede suponer un riesgo alto para ti, te avisaremos directamente y te diremos qué medidas tomar, como exigen los artículos 33 y 34 del RGPD.</p>
<p>La seguridad también depende de ti: usa una contraseña única para HorahFlow, no la compartas y protege el acceso a tu correo y a tus dispositivos. Si sospechas que alguien ha entrado en tu cuenta, cambia la contraseña y escríbenos.</p>

<h2>10. Edad mínima</h2>
<p>HorahFlow está dirigido a mayores de 18 años.</p>

<h2>11. Cambios en esta política</h2>
<p>Si hacemos cambios importantes te avisaremos por correo o en la propia app antes de que entren en vigor.</p>`; }
  },

  cookies: {
    title: 'Política de cookies',
    html: () => { const L = LG(); return `
<p>Esta política explica qué cookies y tecnologías similares usa horahflow.com, conforme al artículo 22.2 de la Ley 34/2002 (LSSI) y la guía sobre el uso de cookies de la Agencia Española de Protección de Datos.</p>

<h2>Resumen</h2>
<ul>
<li><b>Técnicas:</b> las imprescindibles para que la web y tu cuenta funcionen. No necesitan tu consentimiento.</li>
<li><b>Medición de anuncios (Meta):</b> solo se activan si las aceptas en el aviso de cookies. Si las rechazas o no contestas, no se cargan.</li>
<li><b>Dentro de tu cuenta nunca se usa nada publicitario</b>: el píxel de Meta no recibe tus recibos, tus importes ni tus datos personales.</li>
</ul>
<p>Puedes cambiar tu elección cuando quieras desde <a class="link" href="/cookies/" data-cookies>Configurar cookies</a> (también al pie de la web y en Ajustes).</p>

<h2>1. Técnicas (siempre activas)</h2>
<p>Usamos el almacenamiento local del navegador (<i>localStorage</i> y <i>sessionStorage</i>) para:</p>
<ul>
<li><b>Mantener tu sesión iniciada</b> de forma segura (token de acceso de Supabase).</li>
<li><b>Guardar una copia local de tus datos</b> para que la app cargue rápido y funcione aunque falle la conexión un momento.</li>
<li><b>Recordar tus preferencias</b> dentro de la app y tu elección sobre las cookies (<code>hf:consent</code>, 12 meses).</li>
<li><b>Recordar el origen de tu visita</b> durante la sesión (<code>hf:src</code>, se borra al cerrar el navegador): de qué campaña nuestra vienes, para saber qué anuncio trajo cada registro. No se comparte con nadie.</li>
</ul>

<h2>2. Medición de anuncios: píxel de Meta (solo con tu consentimiento)</h2>
<p>Si las aceptas, cargamos el píxel de Meta (Facebook e Instagram) para saber si nuestros anuncios funcionan: cuántas personas llegan desde ellos y cuántas acaban registrándose o contratando un plan. Le enviamos únicamente tres cosas: que has visitado una página pública de la web, que te has registrado y que has contratado un plan (solo el nombre del plan). Hemos desactivado la lectura automática de botones y textos de la página.</p>
<table style="width:100%;border-collapse:collapse;font-size:14px;margin:8px 0 14px">
<tr style="text-align:left;border-bottom:1px solid #e7e5ee"><th style="padding:6px 8px 6px 0">Cookie</th><th style="padding:6px 8px">De quién</th><th style="padding:6px 8px">Para qué</th><th style="padding:6px 0 6px 8px">Duración</th></tr>
<tr style="border-bottom:1px solid #f0eff4"><td style="padding:6px 8px 6px 0"><code>_fbp</code></td><td style="padding:6px 8px">Meta (en nuestro dominio)</td><td style="padding:6px 8px">Distinguir navegadores para medir los anuncios</td><td style="padding:6px 0 6px 8px">3 meses</td></tr>
<tr style="border-bottom:1px solid #f0eff4"><td style="padding:6px 8px 6px 0"><code>_fbc</code></td><td style="padding:6px 8px">Meta (en nuestro dominio)</td><td style="padding:6px 8px">Saber que llegaste tras pulsar un anuncio</td><td style="padding:6px 0 6px 8px">3 meses</td></tr>
<tr><td style="padding:6px 8px 6px 0"><code>fr</code> y otras</td><td style="padding:6px 8px">Meta (facebook.com)</td><td style="padding:6px 8px">Publicidad de Meta, si tienes sesión en Facebook o Instagram</td><td style="padding:6px 0 6px 8px">Hasta 3 meses</td></tr>
</table>
<p>Meta puede tratar estos datos fuera de la Unión Europea con las garantías del Marco de Privacidad de Datos UE-EE. UU. Más información en la <a class="link" href="https://www.facebook.com/privacy/policies/cookies/" target="_blank" rel="noopener">política de cookies de Meta</a>. Si retiras tu consentimiento, dejamos de cargar el píxel y borramos las cookies <code>_fbp</code> y <code>_fbc</code> de nuestro dominio; las de facebook.com solo puedes borrarlas tú desde tu navegador.</p>

<h2>3. Estadísticas de visitas sin cookies</h2>
<p>Para saber cuántas personas visitan la web y qué páginas leen usamos Vercel Web Analytics, que <b>no usa cookies</b>, no guarda tu dirección IP y no permite identificarte ni seguirte entre webs. Solo vemos datos agregados (por ejemplo, «120 visitas al blog hoy»).</p>

<h2>4. Servicios de terceros</h2>
<ul>
<li><b>Pago con Stripe:</b> cuando pulsas «Pasar a Pro» vas a una página de Stripe (stripe.com), que usa sus propias cookies necesarias para procesar el pago de forma segura y prevenir el fraude. Consulta la <a class="link" href="https://stripe.com/es/legal/cookies-policy" target="_blank" rel="noopener">política de cookies de Stripe</a>.</li>
<li><b>Tipografía:</b> la fuente de la web (Manrope) está alojada en nuestro propio servidor; no se conecta con Google ni con otros terceros para cargarla.</li>
</ul>

<h2>5. Cómo cambiar tu elección o borrar estos datos</h2>
<p>Pulsa <a class="link" href="/cookies/" data-cookies>Configurar cookies</a> para aceptar o rechazar la medición de anuncios cuando quieras. También puedes cerrar sesión, eliminar tu cuenta desde Ajustes o borrar los datos del sitio desde la configuración de tu navegador (Chrome, Safari, Firefox o Edge).</p>

<h2>Contacto</h2>
<p>Si tienes cualquier duda, escríbenos a <a class="link" href="mailto:${esc(L.email)}">${esc(L.email)}</a>.</p>`; }
  },

  terminos: {
    title: 'Condiciones de uso y contratación',
    html: () => { const L = LG(); return `
<p>Estas condiciones regulan el uso de HorahFlow (horahflow.com) y la contratación de sus planes. Al crear una cuenta las aceptas. Están escritas para que se entiendan; si algo no está claro, escríbenos.</p>

<h2>1. Quién presta el servicio</h2>
<p>HorahFlow es un servicio de ${esc(L.name)}${legalComplete() ? ` (NIF ${esc(L.nif)})` : ''}. Contacto: <a class="link" href="mailto:${esc(L.email)}">${esc(L.email)}</a>.${legalComplete() ? ' Más datos en el <a class="link" href="#aviso-legal">aviso legal</a>.' : ''}</p>

<h2>2. Qué es HorahFlow</h2>
<p>Una herramienta que analiza los recibos de tu correo para mostrarte tus suscripciones, tus cobros recurrentes y tus gastos, y darte ideas para ahorrar. Es <b>informativa</b>: no es un banco, no mueve dinero, no cancela servicios en tu nombre y <b>no constituye asesoramiento financiero</b>. Los importes son estimaciones a partir de los recibos que encontramos y pueden no recoger cobros que no te llegan por correo.</p>
<p>Los <b>avisos por correo</b> de los planes de pago se calculan a partir de tus recibos: son una ayuda, pueden llegar con retraso o no anticipar un cobro cuya fecha cambia, y no sustituyen a revisar tus cuentas.</p>

<h2>3. Tu cuenta</h2>
<ul>
<li>Debes ser mayor de 18 años y dar un correo válido que te pertenezca.</li>
<li>Eres responsable de mantener tu contraseña en secreto.</li>
<li>Solo puedes reenviar o subir correos de buzones que sean tuyos o que estés autorizado a gestionar.</li>
<li>Puedes eliminar tu cuenta cuando quieras desde Ajustes.</li>
</ul>

<h2>4. Planes y precios</h2>
<ul>
<li><b>Gratis:</b> sin coste y sin fecha de caducidad, con las funciones y límites indicados en la página de precios.</li>
<li><b>Pro y Empresas:</b> suscripción mensual o anual al precio mostrado en el momento de contratar. <b>Los precios incluyen IVA.</b></li>
<li>El pago se realiza con tarjeta a través de Stripe. La suscripción <b>se renueva automáticamente</b> al final de cada periodo hasta que la canceles.</li>
<li>Si cambiamos los precios, te avisaremos con al menos 30 días de antelación y el cambio se aplicará en tu siguiente renovación. Podrás cancelar antes si no estás de acuerdo.</li>
<li>Puedes descargar tus facturas desde «Gestionar suscripción y facturas» en Ajustes.</li>
</ul>

<h2>5. Cancelación</h2>
<p>Puedes cancelar tu suscripción en cualquier momento, en un clic, desde <b>Ajustes → Gestionar suscripción y facturas</b>. Seguirás teniendo el plan hasta el final del periodo ya pagado y después pasarás al plan Gratis, sin perder tus datos.</p>

<h2>6. Derecho de desistimiento y devoluciones</h2>
<p>Si eres consumidor, tienes <b>14 días naturales</b> desde la contratación para desistir sin dar explicaciones. En HorahFlow te devolvemos el <b>importe íntegro</b> aunque ya hayas empezado a usar el plan. Para ejercerlo, escríbenos a <a class="link" href="mailto:${esc(L.email)}">${esc(L.email)}</a> indicando el correo de tu cuenta; te devolveremos el dinero en un máximo de 14 días por el mismo medio de pago.</p>

<h2>7. Uso aceptable</h2>
<p>No está permitido usar HorahFlow para fines ilegales, intentar acceder a datos de otros usuarios, saturar o atacar el servicio, ni revender el acceso sin autorización. Podemos suspender cuentas que incumplan estas normas, avisándote siempre que sea posible.</p>

<h2>8. Disponibilidad, seguridad y responsabilidad</h2>
<p>Trabajamos para que HorahFlow esté siempre disponible y funcione correctamente, pero puede haber interrupciones puntuales por mantenimiento o causas ajenas. Las recomendaciones de ahorro, incluidas las generadas por IA, son orientativas: la decisión de cancelar o contratar cualquier servicio es siempre tuya.</p>
<p>Protegemos tus datos con las medidas que describimos en la <a class="link" href="#privacidad">política de privacidad</a> y en nuestra <a class="link" href="/seguridad/">página de seguridad</a>. Aun así, ningún servicio en internet puede garantizar una seguridad absoluta. En la medida en que lo permita la ley, HorahFlow no será responsable de:</p>
<ul>
<li>Accesos a tu cuenta causados por no custodiar tu contraseña, por compartirla o por el uso de tus dispositivos por terceros.</li>
<li>Incidentes de seguridad de tu proveedor de correo (por ejemplo, Gmail u Outlook) o de los servicios cuyos recibos recibes.</li>
<li>Ataques o fallos de terceros que no hayan podido evitarse aplicando las medidas de seguridad adecuadas, ni casos de fuerza mayor.</li>
<li>Decisiones que tomes a partir de la información de la app, que es orientativa.</li>
</ul>
<p>Si se produjera un incidente que afectara a tus datos, actuaremos como indica la política de privacidad: lo comunicaremos a la autoridad de control y, cuando corresponda, a ti, y pondremos todos los medios a nuestro alcance para limitar sus efectos. Nada de lo anterior limita los derechos que te reconocen la normativa de protección de datos y la de consumidores y usuarios.</p>

<h2>9. Propiedad intelectual</h2>
<p>La marca HorahFlow, el diseño y el software de la web pertenecen a su titular. Tus datos son tuyos: puedes exportarlos (plan Pro) o borrarlos cuando quieras.</p>

<h2>10. Cambios en estas condiciones</h2>
<p>Si cambiamos estas condiciones de forma relevante te avisaremos con antelación por correo o en la app.</p>

<h2>11. Ley aplicable</h2>
<p>Estas condiciones se rigen por la ley española. Si eres consumidor, podrás acudir a los tribunales de tu domicilio. Antes de cualquier reclamación, escríbenos: casi todo se soluciona hablando.</p>`; }
  },

  'aviso-legal': {
    title: 'Aviso legal',
    html: () => { const L = LG(); return `
<p>En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI), se informa de los datos del titular de este sitio web:</p>
<ul>
<li><b>Titular:</b> ${esc(L.name)}</li>
<li><b>NIF:</b> ${esc(L.nif)}</li>
<li><b>Domicilio:</b> ${esc(L.address)}</li>
<li><b>Correo electrónico:</b> <a class="link" href="mailto:${esc(L.email)}">${esc(L.email)}</a></li>
<li><b>Sitio web:</b> horahflow.com</li>
<li><b>Actividad:</b> servicio online de análisis de gastos y suscripciones a partir de recibos de correo electrónico.</li>
</ul>

<h2>Condiciones de uso del sitio</h2>
<p>El acceso a esta web atribuye la condición de usuario e implica la aceptación de este aviso legal, de la <a class="link" href="#privacidad">política de privacidad</a>, de la <a class="link" href="#cookies">política de cookies</a> y, si creas una cuenta, de las <a class="link" href="#terminos">condiciones de uso y contratación</a>.</p>

<h2>Propiedad intelectual e industrial</h2>
<p>Los contenidos, textos, diseño, logotipos y software de horahflow.com son titularidad de ${esc(L.name)} o se usan con autorización. No está permitida su reproducción con fines comerciales sin permiso expreso.</p>

<h2>Responsabilidad</h2>
<p>La información del blog y de la web tiene carácter divulgativo y no constituye asesoramiento financiero. El titular no se hace responsable del uso que se haga de ella ni del contenido de sitios web de terceros enlazados.</p>

<h2>Legislación aplicable</h2>
<p>Este aviso legal se rige por la legislación española.</p>`; }
  }
};

function renderLegal(which) {
  if (which === 'aviso-legal' && !legalComplete()) which = 'terminos';
  const doc = LEGAL[which] || LEGAL.privacidad;
  const others = Object.keys(LEGAL).filter(k => k !== which && (k !== 'aviso-legal' || legalComplete()));
  root.innerHTML = navHTML() + `<main><article class="article"><a class="back" href="#inicio">← Inicio</a>
    <h1>${doc.title}</h1><div class="meta">Última actualización: ${LEGAL_UPDATED}</div>
    <div class="content">${doc.html()}</div>
    <div style="margin-top:40px;padding-top:20px;border-top:1px solid var(--line);display:flex;gap:18px;flex-wrap:wrap;font-size:14px">${others.map(k => `<a class="link" href="#${k}">${LEGAL[k].title}</a>`).join('')}</div>
  </article></main>` + footerHTML();
  bindNav(); window.scrollTo(0, 0);
}

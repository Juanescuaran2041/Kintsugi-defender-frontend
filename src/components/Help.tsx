import { useRef } from 'react'

const SECCIONES: { titulo: string; puntos: [string, string][] }[] = [
  {
    titulo: 'Para empezar',
    puntos: [
      ['Token de operador', 'Sin él la API rechaza todo. Pégalo arriba a la derecha.'],
      ['Modo replay', 'Ataca el laboratorio y el defensor investiga registros grabados. Tarda menos.'],
      ['Modo live', 'El defensor espera los registros reales de CloudTrail, unos 5 minutos.'],
      ['Nuevo run', 'Inicia el ciclo. Hay un solo laboratorio: un run a la vez.'],
      ['Detener ejecución', 'Parada de emergencia: el atacante se detiene antes del siguiente paso.'],
    ],
  },
  {
    titulo: 'Qué muestra cada parte',
    puntos: [
      ['Antes y después', 'Puntaje de defensa de 0 a 100: técnicas cubiertas, alcance reducido y rapidez de detección.'],
      ['Cadena de ataque', 'Las cinco técnicas MITRE ATT&CK y su resultado. La costura de oro marca lo que se reparó.'],
      ['Consola', 'Cada decisión del atacante: qué vio, por qué, qué hizo y qué pasó. También las propuestas rechazadas.'],
      ['Veredicto', 'Conclusión del defensor, con los identificadores de los eventos que la prueban.'],
      ['Línea de tiempo', 'Los eventos de CloudTrail en orden, con su técnica.'],
      ['Recomendaciones', 'Correcciones propuestas. Nada se aplica sin que una persona apruebe; se ve el cambio exacto.'],
      ['Evidencia', 'Recalcula el hash SHA-256 del paquete sellado en S3 y avisa si alguien lo cambió.'],
    ],
  },
]

const COMANDO =
  'aws secretsmanager get-secret-value --secret-id kintsugi/operator-token --region us-east-1 --query SecretString --output text'

export function Help() {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button
        type="button"
        className="ml-auto h-8 rounded-lg border border-line bg-raised px-3"
        onClick={() => dialog.current?.showModal()}
      >
        Ayuda
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="ayuda-titulo"
        className="m-auto max-h-[85vh] w-180 overflow-auto rounded-xl border border-line bg-card p-6 text-ink backdrop:bg-sidebar/80"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="ayuda-titulo" className="text-base font-semibold">
            Cómo usar Kintsugi Defender
          </h2>
          <button type="button" className="h-8 rounded-lg border border-line bg-raised px-3" onClick={() => dialog.current?.close()}>
            Cerrar
          </button>
        </div>

        {SECCIONES.map((s) => (
          <section key={s.titulo} className="mb-4">
            <h3 className="mb-2 text-[13px] font-semibold text-gold">{s.titulo}</h3>
            <dl className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-2 text-[13px]">
              {s.puntos.map(([nombre, texto]) => (
                <div key={nombre} className="contents">
                  <dt>{nombre}</dt>
                  <dd className="text-ink-2">{texto}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}

        <section>
          <h3 className="mb-2 text-[13px] font-semibold text-gold">Cómo sacar el token de operador</h3>
          <p className="mb-2 text-[13px] text-ink-2">
            El jurado lo recibe en el formulario de entrega. El equipo lo lee con sus credenciales de la cuenta AWS del
            laboratorio (añade <code className="font-mono">--profile</code> si usas un perfil):
          </p>
          <pre className="rounded-lg bg-sidebar p-3 font-mono text-xs break-all whitespace-pre-wrap select-all">{COMANDO}</pre>
        </section>
      </dialog>
    </>
  )
}

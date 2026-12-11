"use client";

import { Input } from "@/components/ui/input";
import { SelectInput } from "@/components/ui/select-input";
import { Field } from "@/components/forms/field";
import { IndicadorRequerido } from "@/components/ui/indicador-requerido";
import type { CuestionarioPregunta } from "@/lib/api/brokers";
import { cn } from "@/lib/utils";

// Cuestionario del siniestro (Skipper, migración 152 — dic-2026).
// Las secciones, sus títulos, las preguntas condicionales y las obligatorias
// vienen de Skipper; esta misma lógica la aplica Skipper al validar
// (App\Support\CuestionarioBroker). La fecha y el número de siniestro viven en
// el caso (el form padre los pasa en `camposCaso`) y se muestran en la sección
// de la pregunta «¿Ya se reportó…?» (clave `ya_se_reporto`).

export type RespuestasCuestionario = Record<number, string>;
export type ErroresCuestionario = Record<string, string>;

/** Las respuestas de tipo `multiple` se guardan separadas por ", ". */
export const SEPARADOR_MULTIPLE = ", ";

function elegidos(p: CuestionarioPregunta, valor: string): string[] {
  const v = valor.trim();
  if (!v) return [];
  return p.tipo === "multiple"
    ? v
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
    : [v];
}

/**
 * ¿Se debe mostrar esta pregunta según las respuestas actuales? Si la
 * pregunta de la que depende está oculta, esta también.
 */
export function debeMostrarPregunta(
  pregunta: CuestionarioPregunta,
  respuestas: RespuestasCuestionario,
  preguntas: CuestionarioPregunta[],
  profundidad = 0,
): boolean {
  if (!pregunta.depende_clave || profundidad > 10) return true;
  const padre = preguntas.find((p) => p.clave === pregunta.depende_clave);
  if (!padre) return true;
  if (!debeMostrarPregunta(padre, respuestas, preguntas, profundidad + 1)) {
    return false;
  }
  const valor = (respuestas[padre.pregunta_id] ?? "").trim();
  const valores = pregunta.depende_valores ?? [];
  const coincide = elegidos(padre, valor).some((v) => valores.includes(v));
  // «Si NO es Reembolso»: mientras no contesten la de arriba, no se muestra.
  return pregunta.depende_negado ? valor !== "" && !coincide : coincide;
}

export function validarCuestionario(
  preguntas: CuestionarioPregunta[],
  respuestas: RespuestasCuestionario,
): ErroresCuestionario {
  const errores: ErroresCuestionario = {};
  for (const p of preguntas) {
    // Una pregunta oculta no se exige: el bróker no tiene cómo contestarla.
    if (!p.obligatoria || !debeMostrarPregunta(p, respuestas, preguntas)) {
      continue;
    }
    if (!respuestas[p.pregunta_id]?.trim()) {
      errores[String(p.pregunta_id)] =
        p.tipo === "aceptacion"
          ? "Debes marcar la autorización para continuar."
          : "Este campo es obligatorio.";
    }
  }
  // Formato de lo que sí se contestó, aunque sea opcional (mig 154).
  for (const p of preguntas) {
    const valor = respuestas[p.pregunta_id]?.trim();
    if (!valor || errores[String(p.pregunta_id)]) continue;
    if (!debeMostrarPregunta(p, respuestas, preguntas)) continue;
    if (p.tipo === "clabe" && !/^\d{18}$/.test(valor.replace(/\s+/g, ""))) {
      errores[String(p.pregunta_id)] = "La CLABE debe tener 18 dígitos.";
    } else if (
      p.tipo === "correo" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)
    ) {
      errores[String(p.pregunta_id)] = "Escribe un correo válido.";
    } else if (
      p.tipo === "telefono" &&
      !/^\d{10}$/.test(valor.replace(/[\s-]/g, ""))
    ) {
      errores[String(p.pregunta_id)] = "Debe tener exactamente 10 dígitos.";
    }
  }
  return errores;
}

/** Respuesta a «¿Ya se reportó a la aseguradora?» ("Sí" / "No" / null). */
export function respuestaYaSeReporto(
  preguntas: CuestionarioPregunta[],
  respuestas: RespuestasCuestionario,
): string | null {
  const pregunta =
    preguntas.find((p) => p.clave === "ya_se_reporto") ??
    preguntas.find(
      (p) => /report|notific/i.test(p.texto) && p.tipo === "si_no",
    );
  return pregunta ? (respuestas[pregunta.pregunta_id] ?? null) : null;
}

const ROMANOS = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

/** Secciones con su título, en orden. */
export function agruparSecciones(preguntas: CuestionarioPregunta[]) {
  const mapa = new Map<number, CuestionarioPregunta[]>();
  for (const p of preguntas) {
    const lista = mapa.get(p.seccion) ?? [];
    lista.push(p);
    mapa.set(p.seccion, lista);
  }
  return [...mapa.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([numero, lista]) => ({
      numero,
      romano: ROMANOS[numero] ?? String(numero),
      titulo:
        lista.find((p) => p.seccion_titulo)?.seccion_titulo ??
        (numero === 1 ? "Información del siniestro" : "Detalles del siniestro"),
      preguntas: lista,
    }));
}

/** Preguntas que van a lo ancho (texto largo, opciones múltiples, autorización). */
function anchoCompleto(p: CuestionarioPregunta) {
  return (
    p.tipo === "texto_largo" ||
    p.tipo === "multiple" ||
    p.tipo === "aceptacion" ||
    (p.tipo === "radio" && p.opciones.length > 3)
  );
}

function Radios({
  nombre,
  opciones,
  valor,
  onChange,
  disabled,
}: {
  nombre: string;
  opciones: string[];
  valor: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1" role="radiogroup">
      {opciones.map((opcion) => (
        <label
          key={opcion}
          className="text-brand-navy flex items-center gap-2 text-sm"
        >
          <input
            type="radio"
            name={nombre}
            checked={valor === opcion}
            disabled={disabled}
            onChange={() => onChange(opcion)}
          />
          {opcion}
        </label>
      ))}
    </div>
  );
}

export function PreguntaControl({
  pregunta,
  valor,
  onChange,
  disabled,
  error,
}: {
  pregunta: CuestionarioPregunta;
  valor: string;
  onChange: (valor: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  const inputId = `pregunta-${pregunta.pregunta_id}`;

  // Autorización: una casilla con el texto completo (sustituye la firma).
  if (pregunta.tipo === "aceptacion") {
    return (
      <div className="flex flex-col gap-1">
        <label
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-xl bg-neutral-100 p-4 text-sm leading-relaxed text-neutral-700",
            error && "ring-2 ring-red-400",
          )}
        >
          <input
            type="checkbox"
            className="mt-1"
            checked={valor === "Sí"}
            disabled={disabled}
            onChange={(e) => onChange(e.target.checked ? "Sí" : "")}
          />
          <span>
            {pregunta.texto}{" "}
            <IndicadorRequerido obligatorio={pregunta.obligatoria} size="sm" />
          </span>
        </label>
        {error ? <span className="text-xs text-red-600">{error}</span> : null}
      </div>
    );
  }

  const etiqueta = (
    <span className="flex flex-col gap-0.5">
      <span className="flex items-center gap-1.5">
        {pregunta.texto}
        <IndicadorRequerido obligatorio={pregunta.obligatoria} size="sm" />
      </span>
      {pregunta.ayuda ? (
        <span className="text-xs font-normal text-neutral-500">
          {pregunta.ayuda}
        </span>
      ) : null}
    </span>
  );

  let control: React.ReactNode;

  if (pregunta.tipo === "si_no" || pregunta.tipo === "radio") {
    control = (
      <Radios
        nombre={inputId}
        opciones={pregunta.tipo === "si_no" ? ["Sí", "No"] : pregunta.opciones}
        valor={valor}
        onChange={onChange}
        disabled={disabled}
      />
    );
  } else if (pregunta.tipo === "multiple") {
    const actuales = elegidos(pregunta, valor);
    control = (
      <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
        {pregunta.opciones.map((opcion) => (
          <label
            key={opcion}
            className="text-brand-navy flex items-center gap-2 text-sm"
          >
            <input
              type="checkbox"
              checked={actuales.includes(opcion)}
              disabled={disabled}
              onChange={(e) => {
                const siguiente = e.target.checked
                  ? [...actuales, opcion]
                  : actuales.filter((x) => x !== opcion);
                // Se guarda en el orden del catálogo.
                onChange(
                  pregunta.opciones
                    .filter((o) => siguiente.includes(o))
                    .join(SEPARADOR_MULTIPLE),
                );
              }}
            />
            {opcion}
          </label>
        ))}
      </div>
    );
  } else if (pregunta.tipo === "escala" || pregunta.tipo === "opciones") {
    control = (
      <SelectInput
        value={valor}
        onValueChange={onChange}
        disabled={disabled}
        invalid={!!error}
        placeholder="Selecciona una opción"
        options={pregunta.opciones.map((o) => ({ value: o, label: o }))}
      />
    );
  } else if (pregunta.tipo === "fecha" || pregunta.tipo === "hora") {
    control = (
      <Input
        id={inputId}
        type={pregunta.tipo === "fecha" ? "date" : "time"}
        value={valor}
        disabled={disabled}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  } else if (pregunta.tipo === "numero") {
    control = (
      <Input
        id={inputId}
        type="number"
        inputMode="numeric"
        min={0}
        placeholder="Tu respuesta"
        value={valor}
        disabled={disabled}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  } else if (pregunta.tipo === "texto_largo") {
    control = (
      <textarea
        id={inputId}
        rows={3}
        placeholder="Tu respuesta"
        value={valor}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "rounded-xl bg-neutral-200/90 px-4 py-3 text-sm shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)]",
          "focus:ring-brand-navy/30 placeholder:text-neutral-500 focus:bg-white focus:ring-2 focus:outline-none",
          "disabled:opacity-60",
          error && "ring-2 ring-red-400",
        )}
      />
    );
  } else {
    control = (
      <Input
        id={inputId}
        type={
          pregunta.tipo === "correo"
            ? "email"
            : pregunta.tipo === "telefono"
              ? "tel"
              : "text"
        }
        inputMode={
          pregunta.tipo === "telefono"
            ? "tel"
            : pregunta.tipo === "clabe"
              ? "numeric"
              : undefined
        }
        maxLength={pregunta.tipo === "clabe" ? 18 : undefined}
        placeholder="Tu respuesta"
        value={valor}
        disabled={disabled}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  return (
    <Field label={etiqueta} htmlFor={inputId} error={error}>
      {control}
    </Field>
  );
}

export function CuestionarioSecciones({
  preguntas,
  tipoSeguroNombre,
  respuestas,
  onRespuesta,
  errores,
  disabled,
  camposCaso,
}: {
  preguntas: CuestionarioPregunta[];
  tipoSeguroNombre: string | null;
  respuestas: RespuestasCuestionario;
  onRespuesta: (preguntaId: number, valor: string) => void;
  errores: ErroresCuestionario;
  disabled?: boolean;
  camposCaso?: React.ReactNode;
}) {
  if (preguntas.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        Selecciona el tipo de seguro para ver el cuestionario.
      </p>
    );
  }

  // Se filtra aquí (y no antes) para que al cambiar una respuesta aparezcan
  // o desaparezcan en vivo las preguntas que dependen de ella.
  const visibles = preguntas.filter((p) =>
    debeMostrarPregunta(p, respuestas, preguntas),
  );
  const secciones = agruparSecciones(visibles);
  const seccionCaso =
    preguntas.find((p) => p.clave === "ya_se_reporto")?.seccion ??
    secciones[0]?.numero;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
          Tipo de siniestro
        </span>
        <span className="bg-brand-navy rounded-full px-4 py-1 text-sm font-bold text-white">
          {tipoSeguroNombre ?? "—"}
        </span>
      </div>
      <p className="-mt-2 text-xs text-neutral-500">
        Los campos marcados como obligatorios se deben contestar para registrar
        el caso.
      </p>

      {secciones.map((s, i) => (
        <div
          key={s.numero}
          className={cn(
            "flex flex-col gap-4",
            i > 0 && "border-t border-neutral-200 pt-4",
          )}
        >
          <h3 className="text-brand-navy text-sm font-semibold">
            Sección {s.romano} · {s.titulo}
          </h3>
          {s.numero === seccionCaso ? camposCaso : null}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {s.preguntas.map((p) => (
              <div
                key={p.pregunta_id}
                className={anchoCompleto(p) ? "md:col-span-2" : undefined}
              >
                <PreguntaControl
                  pregunta={p}
                  valor={respuestas[p.pregunta_id] ?? ""}
                  onChange={(v) => onRespuesta(p.pregunta_id, v)}
                  disabled={disabled}
                  error={errores[String(p.pregunta_id)]}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

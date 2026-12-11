"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ClipboardList,
  Download,
  ExternalLink,
  File as FileIcon,
  FileImage,
  FileSpreadsheet,
  FileText,
  Pencil,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "@/lib/toast";
import {
  CalificacionGeneral,
  DesgloseEvaluacion,
} from "@/components/domain/calificacion-evaluacion";
import { EtapasCobertura } from "@/components/domain/etapas-cobertura";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { formatearFechaLarga } from "@/lib/fecha";
import type {
  CasoArchivo,
  CasoAsegurado,
  CasoDetalle,
  CuestionarioPregunta,
} from "@/lib/api/brokers";
import { borrarArchivoCasoAction, subirArchivoCasoAction } from "../_actions";
import { CompartirCasoModal } from "./compartir-caso-modal";
import {
  agruparSecciones,
  debeMostrarPregunta,
  type RespuestasCuestionario,
} from "../../_components/cuestionario-secciones";

const TAMANO_MAX = 10 * 1024 * 1024;

const ESTATUS_LABELS: Record<number, string> = {
  0: "En proceso",
  1: "Interrumpido",
  3: "Finalizado",
};

const ESTATUS_TONO: Record<number, string> = {
  0: "text-state-info",
  1: "text-state-error",
  3: "text-state-success",
};

export function CasoDetalleVista({
  caso,
  preguntas = [],
  anteriores = [],
}: {
  caso: CasoDetalle;
  preguntas?: CuestionarioPregunta[];
  /** Respuestas del cuestionario anterior (casos de antes de dic-2026). */
  anteriores?: CuestionarioPregunta[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Cuestionario por secciones (Skipper mig 152): solo las preguntas que
  // aplican con lo contestado; las secciones sin ninguna respuesta se omiten.
  // Al final, lo contestado con el cuestionario anterior.
  const respuestasCaso: RespuestasCuestionario = Object.fromEntries(
    preguntas.map((p) => [p.pregunta_id, p.respuesta ?? ""]),
  );
  const seccionesCuestionario = [
    ...agruparSecciones(
      preguntas.filter((p) =>
        debeMostrarPregunta(p, respuestasCaso, preguntas),
      ),
    )
      .filter((s) => s.preguntas.some((p) => p.respuesta?.trim()))
      .map((s) => ({
        clave: `s${s.numero}`,
        titulo: `Sección ${s.romano} · ${s.titulo}`,
        preguntas: s.preguntas,
      })),
    ...(anteriores.length > 0
      ? [
          {
            clave: "anterior",
            titulo: "Cuestionario anterior",
            preguntas: anteriores,
          },
        ]
      : []),
  ];
  const [borrandoId, setBorrandoId] = useState<number | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [descripcionArchivo, setDescripcionArchivo] = useState("");

  // Caso cerrado (interrumpido o finalizado): de solo lectura para el broker.
  // No puede editar el caso ni subir/borrar documentos.
  const casoCerrado = [1, 3].includes(caso.estatus_caso);

  const onSubirArchivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (casoCerrado) return;
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > TAMANO_MAX) {
      toast.error("El archivo supera el límite de 10 MB.");
      setFileInputKey((k) => k + 1);
      return;
    }
    const fd = new FormData();
    fd.append("archivo", f);
    if (descripcionArchivo.trim()) {
      fd.append("descripcion", descripcionArchivo.trim());
    }
    startTransition(async () => {
      const result = await subirArchivoCasoAction(caso.id, fd);
      setFileInputKey((k) => k + 1);
      if (result.ok) {
        toast.success("Archivo subido.");
        setDescripcionArchivo("");
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  };

  const onBorrarArchivo = (archivoId: number) => {
    if (casoCerrado) return;
    setBorrandoId(archivoId);
    startTransition(async () => {
      const result = await borrarArchivoCasoAction(caso.id, archivoId);
      setBorrandoId(null);
      if (result.ok) {
        toast.success("Archivo eliminado.");
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {/* Botón "regresar al listado" + folio.
            Alicia (jul-2026): al broker le hacía falta un atajo para volver
            a /casos sin depender del navegador. Se sirve como botón
            redondo con flecha izquierda antes del título. */}
        <div className="flex items-center gap-3">
          <Tooltip label="Regresar al listado">
            <Button
              variant="outline"
              aria-label="Regresar al listado de casos"
              className="text-brand-navy inline-flex size-9 items-center justify-center rounded-full bg-white p-0 ring-1 ring-neutral-200 hover:bg-neutral-50"
              render={<Link href="/casos" />}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Tooltip>
          <h1 className="text-brand-navy text-xl font-bold">
            {caso.folio ? `Folio ${caso.folio}` : `Caso #${caso.id}`}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`text-base font-semibold ${
              ESTATUS_TONO[caso.estatus_caso] ?? "text-state-info"
            }`}
          >
            {ESTATUS_LABELS[caso.estatus_caso] ??
              `Estatus ${caso.estatus_caso}`}
          </span>
          {!casoCerrado && (
            <Tooltip label="Editar">
              <Button
                variant="outline"
                aria-label="Editar"
                className="text-brand-navy inline-flex size-9 items-center justify-center rounded-full bg-white p-0 ring-1 ring-neutral-200 hover:bg-neutral-50"
                render={<Link href={`/casos/${caso.id}/editar`} />}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Tooltip>
          )}
          <CompartirCasoModal casoId={caso.id} correoCliente={caso.correo} />
        </div>
      </div>

      {caso.coberturas && caso.coberturas.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-brand-navy text-sm font-semibold">
              Avance del caso
            </span>
            <span className="text-brand-navy text-sm font-bold">
              {Math.round(caso.avance_general ?? 0)}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-200">
            <div
              className="bg-brand-yellow h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, Math.max(0, caso.avance_general ?? 0))}%`,
              }}
            />
          </div>
        </div>
      )}

      <dl className="grid grid-cols-1 gap-x-8 gap-y-3 border-y border-neutral-200 py-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <Dato label="Tipo de persona">
          {caso.tipo_persona === "fisica" ? "Persona física" : "Persona moral"}
        </Dato>
        <Dato label="Aseguradora">{caso.aseguradora ?? "—"}</Dato>
        <Dato label="Tipo de seguro">{caso.tipo_seguro ?? "—"}</Dato>
        <Dato label="Fecha del siniestro">
          {formatearFechaLarga(caso.fecha_siniestro)}
        </Dato>
        <Dato label="Número de siniestro">
          {caso.num_siniestro_poliza ?? "Aún no se reporta"}
        </Dato>
        <Dato label="Estado">{caso.estado ?? "—"}</Dato>
        <Dato label="Paquete">{caso.paquete?.descripcion ?? "—"}</Dato>
        <Dato label="Fecha de registro">
          {formatearFechaLarga(caso.created_at)}
        </Dato>
      </dl>

      {caso.polizas.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-brand-navy text-sm font-semibold">
            {caso.polizas.length === 1
              ? "Póliza"
              : `Pólizas (${caso.polizas.length})`}
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {caso.polizas.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-neutral-200 p-4"
              >
                <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  <Dato label="Número de póliza">{p.numero_poliza ?? "—"}</Dato>
                  <Dato label="Moneda">{p.moneda ?? "—"}</Dato>
                  <Dato label="Vigencia">
                    {p.vigencia_inicio || p.vigencia_fin
                      ? `${formatearFechaLarga(p.vigencia_inicio)} – ${formatearFechaLarga(p.vigencia_fin)}`
                      : "—"}
                  </Dato>
                  <Dato label="Archivo">
                    {p.archivo_url ? (
                      <a
                        href={p.archivo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-brand-navy inline-flex items-center gap-1 hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {p.archivo_nombre ?? "Descargar"}
                      </a>
                    ) : (
                      (p.archivo_nombre ?? "—")
                    )}
                  </Dato>
                </dl>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Etapas del proceso por cobertura (las planea el equipo de Total Claim Assist) */}
      <EtapasCobertura coberturas={caso.coberturas} />

      {caso.estatus_caso === 3 || caso.evaluacion ? (
        <EvaluacionDelCliente evaluacion={caso.evaluacion} />
      ) : null}

      {/* Cuestionario del siniestro: las respuestas se muestran aquí mismo (read-only);
          se editan con el botón de editar (lápiz) de la cabecera del caso. */}
      <section className="bg-brand-navy/[0.03] flex flex-col gap-4 rounded-xl border border-neutral-200 p-4">
        <div className="flex items-start gap-3">
          <ClipboardList className="text-brand-navy mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <h2 className="text-brand-navy text-base font-bold">
              Cuestionario del siniestro
            </h2>
            <p className="text-sm text-neutral-600">
              Los detalles del siniestro que capturaste al registrar el caso.
            </p>
          </div>
        </div>

        {seccionesCuestionario.length > 0 ? (
          <div className="flex flex-col gap-4">
            {seccionesCuestionario.map((s) => (
              <div key={s.clave} className="flex flex-col gap-2">
                <h3 className="text-brand-navy/70 text-xs font-semibold tracking-wide uppercase">
                  {s.titulo}
                </h3>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                  {s.preguntas.map((p) => (
                    <div
                      key={p.pregunta_id}
                      className={
                        p.tipo === "texto_largo" || p.tipo === "aceptacion"
                          ? "flex flex-col gap-0.5 border-b border-neutral-100 pb-2 sm:col-span-2"
                          : "flex flex-col gap-0.5 border-b border-neutral-100 pb-2"
                      }
                    >
                      <dt className="text-xs text-neutral-600">{p.texto}</dt>
                      <dd className="text-brand-navy text-sm font-medium whitespace-pre-wrap">
                        {p.tipo === "aceptacion" && p.respuesta === "Sí"
                          ? "Sí, autorizado"
                          : p.respuesta?.trim() || "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">
            Este caso aún no tiene cuestionario contestado.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-brand-navy text-base font-bold">Asegurados</h2>
        {caso.asegurados.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Sin asegurados registrados.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {caso.asegurados.map((a, i) => (
              <AseguradoDetalle key={a.id ?? i} asegurado={a} indice={i} />
            ))}
          </div>
        )}
      </section>

      {caso.beneficiarios.length > 0 && (
        <section className="flex flex-col gap-3 border-t border-neutral-200 pt-6">
          <h2 className="text-brand-navy text-base font-bold">Beneficiarios</h2>
          <ul className="flex flex-col gap-2">
            {caso.beneficiarios.map((b) => (
              <li
                key={b.id ?? b.nombre}
                className="rounded-md border border-neutral-200 px-4 py-2 text-sm"
              >
                <div className="text-brand-navy font-medium">{b.nombre}</div>
                <div className="text-xs text-neutral-600">
                  {[
                    b.parentesco,
                    b.porcentaje != null ? `${b.porcentaje}%` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Sin detalles"}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3 border-t border-neutral-200 pt-6">
        <h2 className="text-brand-navy text-base font-bold">Archivos</h2>
        {caso.archivos.length === 0 ? (
          <p className="text-sm text-neutral-500">Sin archivos cargados.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {caso.archivos.map((a) => (
              <ArchivoCard
                key={a.id}
                archivo={a}
                onBorrar={() => onBorrarArchivo(a.id)}
                borrando={borrandoId === a.id && isPending}
                bloqueado={casoCerrado}
              />
            ))}
          </div>
        )}

        {casoCerrado ? (
          <p className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
            El caso está cerrado. Los archivos quedan como constancia y ya no se
            pueden subir ni eliminar.
          </p>
        ) : (
          <>
            <input
              type="text"
              value={descripcionArchivo}
              onChange={(e) => setDescripcionArchivo(e.target.value)}
              disabled={isPending}
              maxLength={500}
              placeholder="Descripción (opcional)"
              className="text-brand-navy focus:ring-brand-navy/30 h-11 rounded-xl bg-neutral-200/90 px-4 text-sm shadow-inner placeholder:text-neutral-500 focus:ring-2 focus:outline-none"
            />

            <label className="flex h-24 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 text-sm text-neutral-600 hover:bg-neutral-50">
              <Upload className="mr-2 h-5 w-5" />
              <span>
                {isPending ? "Procesando…" : "Subir archivo (máx 10 MB)"}
              </span>
              <input
                key={fileInputKey}
                type="file"
                className="sr-only"
                disabled={isPending}
                onChange={onSubirArchivo}
              />
            </label>
            <p className="text-xs text-neutral-500">
              La descripción se aplica al archivo que subas a continuación.
            </p>
          </>
        )}
      </section>

      <div className="flex justify-end border-t border-neutral-200 pt-6">
        <Button
          variant="outline"
          className="bg-brand-navy hover:bg-brand-navy-hover h-11 rounded-full px-6 text-white hover:text-white"
          render={<Link href="/casos" />}
        >
          Volver a casos
        </Button>
      </div>
    </div>
  );
}

function Dato({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs text-neutral-500">{label}</dt>
      <dd className="text-brand-navy font-medium">{children}</dd>
    </div>
  );
}

function DireccionesDetalle({
  direcciones,
}: {
  direcciones: NonNullable<CasoAsegurado["direcciones"]>;
}) {
  if (direcciones.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
        Direcciones
      </p>
      <ul className="flex flex-col gap-1 text-sm text-neutral-700">
        {direcciones.map((d, i) => (
          <li key={d.id ?? i}>
            {[d.domicilio, d.ciudad, d.codigo_postal]
              .filter(Boolean)
              .join(", ") || "—"}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ContactosDetalle({
  contactos,
}: {
  contactos: NonNullable<CasoAsegurado["contactos_atencion"]>;
}) {
  if (contactos.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
        Contactos de atención
      </p>
      <ul className="flex flex-col gap-1 text-sm text-neutral-700">
        {contactos.map((c, i) => (
          <li key={c.id ?? i}>
            <span className="font-medium">{c.nombre}</span>
            {c.relacion_asegurado ? (
              <span className="text-xs text-neutral-500">
                {" "}
                ({c.relacion_asegurado})
              </span>
            ) : null}
            {[c.telefono, c.email].filter(Boolean).length > 0 ? (
              <span className="text-neutral-500">
                {" — "}
                {[c.telefono, c.email].filter(Boolean).join(" · ")}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AseguradoDetalle({
  asegurado,
  indice,
}: {
  asegurado: CasoAsegurado;
  indice: number;
}) {
  const a = asegurado;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 p-4">
      <div className="flex items-center justify-between">
        <span className="text-brand-navy text-sm font-bold">
          Asegurado {indice + 1}
        </span>
        <span className="text-xs text-neutral-500">
          {a.tipo_persona === "moral" ? "Persona moral" : "Persona física"}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {a.tipo_persona === "moral" ? (
          <>
            <Dato label="Razón social">{a.razon_social ?? "—"}</Dato>
            <Dato label="Nombre comercial">{a.nombre_comercial ?? "—"}</Dato>
          </>
        ) : (
          <Dato label="Nombre">{a.nombre ?? "—"}</Dato>
        )}
        <Dato label="RFC">{a.rfc ?? "—"}</Dato>
        <Dato label="Correo">{a.correo ?? "—"}</Dato>
        <Dato label="Teléfono">{a.telefono ?? "—"}</Dato>
      </div>
      {a.tipo_persona === "moral" ? (
        <div className="flex flex-col gap-3">
          <p className="text-brand-navy text-sm font-bold">
            Representantes / apoderados
          </p>
          {(a.representantes ?? []).map((r, j) => (
            <div
              key={r.id ?? j}
              className="flex flex-col gap-2 rounded-lg border border-neutral-200 bg-neutral-50/60 p-3"
            >
              <div className="text-sm font-medium text-neutral-700">
                {r.nombre}
                {r.cargo ? (
                  <span className="text-xs font-normal text-neutral-500">
                    {" "}
                    — {r.cargo}
                  </span>
                ) : null}
              </div>
              {[r.telefono, r.correo, r.rfc].filter(Boolean).length > 0 ? (
                <div className="text-xs text-neutral-500">
                  {[r.telefono, r.correo, r.rfc].filter(Boolean).join(" · ")}
                </div>
              ) : null}
              <DireccionesDetalle direcciones={r.direcciones ?? []} />
              <ContactosDetalle contactos={r.contactos_atencion ?? []} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <DireccionesDetalle direcciones={a.direcciones ?? []} />
          <ContactosDetalle contactos={a.contactos_atencion ?? []} />
        </>
      )}
    </div>
  );
}

type ArchivoCardProps = {
  archivo: CasoArchivo;
  onBorrar: () => void;
  borrando: boolean;
  bloqueado?: boolean;
};

function ArchivoCard({
  archivo,
  onBorrar,
  borrando,
  bloqueado = false,
}: ArchivoCardProps) {
  const [openVisor, setOpenVisor] = useState(false);
  const tipo = clasificarArchivo(archivo);
  const tamano = archivo.tamano
    ? archivo.tamano > 1024 * 1024
      ? `${(archivo.tamano / 1024 / 1024).toFixed(1)} MB`
      : `${(archivo.tamano / 1024).toFixed(0)} KB`
    : null;

  // Solo imagenes admiten lightbox interno. Dropbox bloquea iframe-embedding
  // de PDFs (X-Frame-Options) y los visores nativos del browser ya abren el
  // PDF en una pestaña nueva al usar el botón "Abrir".
  const sePuedeVisualizar = tipo === "imagen";
  const labelDescarga = tipo === "pdf" ? "Abrir" : "Descargar";

  return (
    <>
      <div className="flex flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <div className="relative flex h-32 items-center justify-center bg-neutral-50">
          {tipo === "imagen" && archivo.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={archivo.url}
              alt={archivo.nombre_original}
              className="h-full w-full cursor-zoom-in object-cover"
              onClick={() => setOpenVisor(true)}
            />
          ) : (
            <IconoTipo tipo={tipo} />
          )}
        </div>
        <div className="flex flex-col gap-2 p-3">
          <div className="text-brand-navy truncate text-sm font-medium">
            {archivo.nombre_original}
          </div>
          {archivo.descripcion && (
            <div className="text-xs text-neutral-600">
              {archivo.descripcion}
            </div>
          )}
          <div className="text-xs text-neutral-500">
            {labelTipo(tipo)}
            {tamano ? ` · ${tamano}` : ""}
          </div>
          <div className="mt-1 flex items-center gap-2">
            {sePuedeVisualizar && archivo.url && (
              <button
                type="button"
                onClick={() => setOpenVisor(true)}
                className="text-brand-navy inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium hover:bg-neutral-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Ver
              </button>
            )}
            {archivo.url && (
              <a
                href={archivo.url}
                target="_blank"
                rel="noreferrer"
                className="text-brand-navy inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium hover:bg-neutral-100"
                aria-label={labelDescarga}
              >
                <Download className="h-3.5 w-3.5" />
                {labelDescarga}
              </a>
            )}
            {!bloqueado && (
              <button
                type="button"
                onClick={onBorrar}
                disabled={borrando}
                className={cn(
                  "ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50",
                  borrando && "opacity-60",
                )}
                aria-label="Borrar"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {borrando ? "…" : "Borrar"}
              </button>
            )}
          </div>
        </div>
      </div>

      {openVisor && archivo.url && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setOpenVisor(false)}
        >
          <button
            type="button"
            onClick={() => setOpenVisor(false)}
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-neutral-700 hover:bg-neutral-100"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="relative max-h-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            {tipo === "imagen" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={archivo.url}
                alt={archivo.nombre_original}
                className="max-h-[85vh] max-w-full rounded-lg object-contain"
              />
            ) : tipo === "pdf" ? (
              <iframe
                src={archivo.url}
                title={archivo.nombre_original}
                className="h-[85vh] w-[90vw] max-w-5xl rounded-lg bg-white"
              />
            ) : null}
          </div>
        </div>
      )}
    </>
  );
}

type TipoArchivo =
  | "imagen"
  | "pdf"
  | "documento"
  | "hoja-calculo"
  | "texto"
  | "otro";

function clasificarArchivo(a: {
  mime_type: string | null;
  nombre_original: string;
}): TipoArchivo {
  const mime = (a.mime_type ?? "").toLowerCase();
  const ext = a.nombre_original.split(".").pop()?.toLowerCase() ?? "";

  if (
    mime.startsWith("image/") ||
    ["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg"].includes(ext)
  ) {
    return "imagen";
  }
  if (mime === "application/pdf" || ext === "pdf") return "pdf";
  if (
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    ["xls", "xlsx", "csv"].includes(ext)
  ) {
    return "hoja-calculo";
  }
  if (
    mime.includes("word") ||
    mime.includes("document") ||
    ["doc", "docx", "odt"].includes(ext)
  ) {
    return "documento";
  }
  if (mime.startsWith("text/") || ["txt", "md"].includes(ext)) return "texto";
  return "otro";
}

function labelTipo(tipo: TipoArchivo): string {
  switch (tipo) {
    case "imagen":
      return "Imagen";
    case "pdf":
      return "PDF";
    case "hoja-calculo":
      return "Hoja de cálculo";
    case "documento":
      return "Documento";
    case "texto":
      return "Texto";
    default:
      return "Archivo";
  }
}

function IconoTipo({ tipo }: { tipo: TipoArchivo }) {
  const Icon =
    tipo === "imagen"
      ? FileImage
      : tipo === "pdf" || tipo === "texto" || tipo === "documento"
        ? FileText
        : tipo === "hoja-calculo"
          ? FileSpreadsheet
          : FileIcon;

  const colorClass =
    tipo === "imagen"
      ? "text-emerald-500"
      : tipo === "pdf"
        ? "text-red-500"
        : tipo === "hoja-calculo"
          ? "text-green-600"
          : tipo === "documento"
            ? "text-blue-500"
            : "text-neutral-400";

  return <Icon className={cn("h-12 w-12", colorClass)} strokeWidth={1.25} />;
}

function EvaluacionDelCliente({
  evaluacion,
}: {
  evaluacion: CasoDetalle["evaluacion"];
}) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 p-4">
      <div className="flex items-center gap-2">
        <Star className="text-brand-navy h-5 w-5" />
        <h2 className="text-brand-navy text-base font-bold">
          Evaluación del cliente
        </h2>
      </div>
      {evaluacion ? (
        <>
          <CalificacionGeneral
            valor={evaluacion.calificacion}
            className="h-5 w-5"
          />
          <DesgloseEvaluacion evaluacion={evaluacion} />
          {evaluacion.comentarios ? (
            <p className="text-sm text-neutral-600 italic">
              &ldquo;{evaluacion.comentarios}&rdquo;
            </p>
          ) : (
            <p className="text-xs text-neutral-400">
              Sin comentario adicional.
            </p>
          )}
          <p className="text-xs text-neutral-500">
            {evaluacion.updated_at
              ? `Editada el ${formatearFechaLarga(evaluacion.updated_at)}`
              : `Enviada el ${formatearFechaLarga(evaluacion.created_at)}`}
          </p>
        </>
      ) : (
        <p className="text-sm text-neutral-600">
          Tu cliente aún no evalúa este caso. Compártele el enlace del caso para
          que pueda hacerlo.
        </p>
      )}
    </section>
  );
}

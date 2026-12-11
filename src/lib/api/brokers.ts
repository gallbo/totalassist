import { ApiError, type ApiErrorPayload, request } from "./client";

const baseURL =
  process.env.NEXT_PUBLIC_SKIPPER_API_URL ?? "http://localhost:8080";

export type RegistrarBrokerInput = {
  nombre: string;
  apellido_paterno: string;
  apellido_materno?: string | null;
  email: string;
  /** Migración 144: ya no se pide; la contraseña se define en la activación. */
  password?: string;
  cedula: string;
  telefono?: string;
  acepta_terminos: boolean;
  terminos_version: string;
  acepta_privacidad: boolean;
  privacidad_version: string;
};

export type BrokerConfig = {
  registro_casos_habilitado: boolean;
  perfil_completo?: boolean;
};

export type RegistrarBrokerResponse = {
  id: number;
  nombre: string;
  apellido_paterno: string;
  apellido_materno?: string | null;
  email: string;
  telefono?: string | null;
  cedula: string;
};

export type DireccionBroker = {
  id?: number;
  domicilio: string;
  estado: string;
  ciudad: string;
  codigo_postal: string;
  principal?: boolean;
};

export type ContactoAtencion = {
  id?: number;
  nombre: string;
  telefono: string;
};

export type Promotoria = {
  id?: number;
  nombre_promotor: string;
  nombre_promotoria: string;
  correo_promotor?: string | null;
  telefono_promotor?: string | null;
};

export const REDES_SOCIALES_VALORES = [
  "facebook",
  "instagram",
  "linkedin",
  "x",
  "tiktok",
  "youtube",
  "whatsapp",
  "sitio_web",
  "otra",
] as const;

export type RedSocialCodigo = (typeof REDES_SOCIALES_VALORES)[number];

export type RedSocial = {
  id?: number;
  red_social: RedSocialCodigo;
  usuario: string;
};

export type BrokerMe = {
  id: number;
  nombre: string;
  apellido_paterno: string;
  apellido_materno?: string | null;
  email: string;
  logo_url?: string | null;
  /** Domicilio y RFC capturados: puede registrar siniestros y consultas. */
  perfil_completo?: boolean;
  /** Ya terminó u omitió el recorrido guiado. */
  tutorial_visto?: boolean;
  tutorial_mostrado_hoy?: boolean;
};

export type ActivacionInfo = { nombre: string; email: string };

export type ActivarCuentaInput = {
  token: string;
  password: string;
  password_confirmation: string;
  rfc: string;
  domicilio: string;
  estado: string;
  ciudad: string;
  codigo_postal: string;
};

export type PerfilBroker = {
  id: number;
  nombre: string;
  apellido_paterno: string;
  apellido_materno?: string | null;
  email: string;
  telefono?: string | null;
  cedula: string;
  rfc?: string | null;
  logo_url?: string | null;
  direcciones: DireccionBroker[];
  contactos_atencion: ContactoAtencion[];
  promotorias: Promotoria[];
  redes_sociales: RedSocial[];
  perfil_completo?: boolean;
};

export type ActualizarPerfilInput = {
  nombre?: string;
  apellido_paterno?: string;
  apellido_materno?: string | null;
  telefono?: string | null;
  rfc?: string | null;
  direcciones?: DireccionBroker[];
  contactos_atencion?: ContactoAtencion[];
  promotorias?: Promotoria[];
  redes_sociales?: RedSocial[];
};

export type CambiarPasswordInput = {
  password_actual: string;
  password_nueva: string;
  password_nueva_confirmation: string;
};

export type MensajeResponse = { mensaje: string };

export type Aseguradora = { id: number; nombre: string };
export type TipoSeguro = { id: number; nombre: string };
export type Estado = { id: number; nombre: string };

export type PaqueteCatalogo = {
  id: number;
  descripcion: string;
  tipo: string;
  numero_casos: number;
  precio: string;
  vigencia_dias: number;
  fecha_fin: string | null;
  mensual: boolean;
};

export type PaqueteContratado = {
  id: number;
  paquete_id: number;
  descripcion: string | null;
  tipo: string | null;
  fecha_contratacion: string | null;
  fecha_expiracion: string | null;
  numero_casos: number;
  casos_consumidos: number;
  casos_restantes: number;
  vigente: boolean;
  activo: boolean;
};

export type CasoContactoAtencion = {
  id?: number;
  nombre: string;
  telefono?: string | null;
  email?: string | null;
  relacion_asegurado?: string | null;
};

export type CasoPoliza = {
  id: number;
  numero_poliza: string | null;
  moneda: string | null;
  fecha_expedicion: string | null;
  vigencia_inicio: string | null;
  vigencia_fin: string | null;
  archivo_nombre: string | null;
  tiene_archivo: boolean;
  archivo_url: string | null;
};

// Póliza tal como viaja en el alta/edición del caso. `id` solo en edición:
// identifica una póliza existente para conservarla (y su archivo).
export type PolizaInput = {
  id?: number;
  // Null en Gastos Médicos Mayores: va en la Sección I (Skipper mig 154).
  numero_poliza: string | null;
  moneda?: string | null;
  fecha_expedicion?: string | null;
  vigencia_inicio?: string | null;
  vigencia_fin?: string | null;
};

// Estructura de asegurados del caso. No-AUTO / AUTO física: N asegurados física,
// cada uno con direcciones y contactos. AUTO moral: un asegurado moral con N
// representantes, cada representante con sus direcciones y contactos.
export type CasoDireccion = {
  id?: number;
  domicilio?: string | null;
  estado_id?: number | null;
  ciudad?: string | null;
  codigo_postal?: string | null;
};

export type CasoContactoAsegurado = {
  id?: number;
  nombre?: string | null;
  telefono?: string | null;
  email?: string | null;
  relacion_asegurado?: string | null;
};

export type CasoRepresentante = {
  id?: number;
  nombre?: string | null;
  cargo?: string | null;
  rfc?: string | null;
  correo?: string | null;
  telefono?: string | null;
  direcciones?: CasoDireccion[];
  contactos_atencion?: CasoContactoAsegurado[];
};

export type CasoAsegurado = {
  id?: number;
  tipo_persona: "fisica" | "moral";
  nombre?: string | null;
  razon_social?: string | null;
  nombre_comercial?: string | null;
  rfc?: string | null;
  correo?: string | null;
  telefono?: string | null;
  direcciones?: CasoDireccion[];
  contactos_atencion?: CasoContactoAsegurado[];
  representantes?: CasoRepresentante[];
};

export type CasoBeneficiario = {
  id?: number;
  nombre: string;
  parentesco?: string | null;
  porcentaje?: number | null;
};

export type CasoArchivo = {
  id: number;
  nombre_original: string;
  descripcion: string | null;
  mime_type: string | null;
  tamano: number | null;
  url: string | null;
  created_at: string | null;
};

export type CasoResumen = {
  id: number;
  folio: string | null;
  folio_poliza: string | null;
  num_siniestro_poliza: string | null;
  nombre: string | null;
  aseguradora: string | null;
  aseguradora_id: number | null;
  tipo_seguro: string | null;
  tipo_seguro_id: number | null;
  estatus_caso: number;
  fecha_siniestro: string | null;
  monto_estimado: string | number | null;
  created_at: string | null;
};

export type EtapaCobertura = {
  nombre: string | null;
  estatus: "pendiente" | "activa" | "finalizada" | "cancelada";
  porcentaje?: number;
};

export type ResultadoCobertura = {
  tipo:
    | "con_pago"
    | "sin_pago"
    | "suma_agotada"
    | "no_indemnizado"
    | "interrumpida";
  descripcion: string;
  monto: number | null;
  fecha: string | null;
};

export type CoberturaCaso = {
  nombre: string | null;
  etapa_actual: string | null;
  ultima_actividad: string | null;
  avance?: number;
  resultado: ResultadoCobertura | null;
  etapas: EtapaCobertura[];
};

export type CasoDetalle = CasoResumen & {
  tipo_persona: "fisica" | "moral";
  nombre_empresa: string | null;
  nombre_comercial: string | null;
  nombre_representante: string | null;
  rfc: string | null;
  correo: string | null;
  telefono: string | null;
  celular: string | null;
  tipo_siniestro_id: number | null;
  estado_id: number | null;
  estado: string | null;
  ciudad: string | null;
  domicilio: string | null;
  polizas: CasoPoliza[];
  // Legacy: la primera póliza del caso. Usar `polizas`.
  poliza: CasoPoliza | null;
  asegurados: CasoAsegurado[];
  contactos_atencion: CasoContactoAtencion[];
  beneficiarios: CasoBeneficiario[];
  archivos: CasoArchivo[];
  coberturas: CoberturaCaso[];
  avance_general?: number;
  evaluacion: EvaluacionCaso | null;
  paquete: { id: number; descripcion: string | null } | null;
};

export type EvaluacionCaso = {
  calificacion: number | null;
  calificacion_plataforma: number | null;
  calificacion_atencion: number | null;
  comentarios: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type ListaCasos = {
  data: CasoResumen[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
};

export type RegistrarCasoInput = {
  // Campos planos legacy: el portal ahora manda `asegurados`; se conservan
  // opcionales por compatibilidad de tipos.
  tipo_persona?: "fisica" | "moral";
  nombre_asegurado?: string | null;
  nombre_empresa?: string | null;
  nombre_comercial?: string | null;
  nombre_representante?: string | null;
  rfc?: string | null;
  correo?: string | null;
  telefono?: string | null;
  celular?: string | null;
  aseguradora_id?: number | null;
  tipo_seguro_id?: number | null;
  tipo_siniestro_id?: number | null;
  num_siniestro_poliza?: string | null;
  fecha_siniestro?: string | null;
  // Pólizas del caso (tabla CasoPoliza en Skipper, 1:N). Un caso es de un solo
  // tipo de seguro pero puede tener varias pólizas del mismo siniestro. Los
  // campos planos de abajo quedan como legacy de una sola póliza.
  polizas?: PolizaInput[];
  numero_poliza?: string | null;
  moneda?: string | null;
  fecha_expedicion?: string | null;
  vigencia_inicio?: string | null;
  vigencia_fin?: string | null;
  estado_id?: number | null;
  ciudad?: string | null;
  domicilio?: string | null;
  codigo_postal?: string | null;
  asegurados?: CasoAsegurado[];
  contactos_atencion?: CasoContactoAtencion[];
  beneficiarios?: CasoBeneficiario[];
  // Respuestas del cuestionario del siniestro { pregunta_id: respuesta }.
  // Obligatorio al crear: Skipper exige las obligatorias que se ven (mig 152).
  cuestionario?: Record<string, string>;
};

export type ActualizarCasoInput = Partial<RegistrarCasoInput>;

export type CuestionarioTipoPregunta =
  | "si_no"
  | "escala"
  | "opciones"
  | "fecha"
  | "numero"
  | "texto"
  | "texto_largo"
  // Skipper, migración 152 (dic-2026):
  | "radio"
  | "multiple"
  | "hora"
  | "aceptacion"
  | "telefono"
  | "correo"
  // Skipper, migración 154: 18 dígitos.
  | "clabe";

export type CuestionarioPregunta = {
  pregunta_id: number;
  /** Identificador estable; las dependencias se ligan por clave (mig 152). */
  clave?: string | null;
  texto: string;
  /** Texto de apoyo debajo de la pregunta. */
  ayuda?: string | null;
  tipo: CuestionarioTipoPregunta;
  opciones: string[];
  seccion: number;
  seccion_titulo?: string | null;
  obligatoria: boolean;
  /** Solo se muestra si la respuesta de `depende_clave` es (o con negado, NO es) uno de estos valores. */
  depende_clave?: string | null;
  depende_valores?: string[];
  depende_negado?: boolean;
  respuesta: string | null;
  /** Pregunta del cuestionario anterior (ya desactivada) con respuesta. */
  historica?: boolean;
};

export type CuestionarioCaso = {
  cuestionario: CuestionarioPregunta[];
  /** Respuestas del cuestionario anterior (casos registrados antes de dic-2026). */
  anterior?: CuestionarioPregunta[];
};

export type RegistrarCasoResponse = {
  id: number;
  folio: string | null;
  nombre: string | null;
  empresa_id: number;
  broker_paquete_id: number;
  estatus: number;
  created_at: string | null;
  // Pólizas creadas (id + número) para subir el archivo de cada una.
  polizas: { id: number; numero_poliza: string | null }[];
  paquete: { id: number; casos_restantes: number };
};

export type CompartirCasoResponse = {
  url: string;
  expires_at: string | null;
  correo_enviado: boolean;
};

export type FeedbackResumen = {
  promedio: number;
  total: number;
};

export type FeedbackComentario = {
  id: number;
  calificacion: number | null;
  calificacion_plataforma: number | null;
  calificacion_atencion: number | null;
  comentarios: string | null;
  created_at: string | null;
  caso: {
    id: number;
    folio: string | null;
    nombre_asegurado_abreviado: string | null;
  };
};

export type FeedbackLista = {
  data: FeedbackComentario[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
};

export type ListarCasosParams = {
  page?: number;
  per_page?: number;
  q?: string;
  estatus_caso?: number;
};

export type NuevoCasoBootstrap = {
  aseguradoras: Aseguradora[];
  tipos_seguro: TipoSeguro[];
  estados: Estado[];
  paquete_activo: {
    id: number;
    numero_casos: number;
    casos_consumidos: number;
    casos_restantes: number;
    fecha_expiracion: string | null;
    descripcion: string | null;
  } | null;
  // Preguntas del cuestionario del broker por ramo (key = tipo_seguro_id).
  cuestionarios: Record<string, CuestionarioPregunta[]>;
};

export type DashboardData = {
  broker: {
    nombre: string;
    apellido_paterno: string;
    apellido_materno: string | null;
  };
  casos_counts: {
    en_proceso: number;
    interrumpido: number;
    finalizado: number;
    total: number;
  };
  paquete_activo: {
    id: number;
    casos_restantes: number;
    numero_casos: number;
    fecha_expiracion: string | null;
  } | null;
  registro_casos: {
    total: number;
    delta_porcentaje: number;
    serie: Array<{ mes: string; anio: number; valor: number }>;
  };
  favoritos: {
    aseguradora: string | null;
    tipo_seguro: string | null;
  };
};

export const brokerApi = {
  registrar(input: RegistrarBrokerInput) {
    return request<RegistrarBrokerResponse>({
      method: "POST",
      url: "/api/brokers/registro",
      data: input,
    });
  },

  recuperarAcceso(email: string) {
    return request<MensajeResponse>({
      method: "POST",
      url: "/api/brokers/recuperar",
      data: { email },
    });
  },

  // Registro en dos pasos (Skipper, migración 144).
  getActivacion(token: string) {
    return request<ActivacionInfo>({
      method: "GET",
      url: `/api/brokers/activacion/${encodeURIComponent(token)}`,
    });
  },

  activarCuenta(input: ActivarCuentaInput) {
    return request<MensajeResponse & { email: string }>({
      method: "POST",
      url: "/api/brokers/activacion",
      data: input,
    });
  },

  reenviarActivacion(email: string) {
    return request<MensajeResponse>({
      method: "POST",
      url: "/api/brokers/activacion/reenviar",
      data: { email },
    });
  },

  marcarTutorialMostrado(token: string) {
    return request<{ ok: boolean }>(
      { method: "POST", url: "/api/brokers/tutorial/mostrado" },
      token,
    );
  },

  marcarTutorialVisto(token: string) {
    return request<{ ok: boolean }>(
      { method: "POST", url: "/api/brokers/tutorial/visto" },
      token,
    );
  },

  resetearPassword(input: {
    token: string;
    password: string;
    password_confirmation: string;
  }) {
    return request<MensajeResponse>({
      method: "POST",
      url: "/api/brokers/resetear",
      data: input,
    });
  },

  getPerfil(token: string) {
    return request<PerfilBroker>(
      { method: "GET", url: "/api/brokers/perfil" },
      token,
    );
  },

  // Usa fetch nativo (en lugar de axios) para aprovechar el cache de Next con
  // tags. Se invalida con `revalidateTag("broker-me")` desde las server actions
  // que tocan nombre, apellidos o logo. Resultado: 1 fetch al primer render
  // post-login y 0 en navegaciones siguientes hasta que el broker cambie algo.
  async getMe(token: string): Promise<BrokerMe> {
    const res = await fetch(`${baseURL}/api/brokers/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      next: { tags: ["broker-me"], revalidate: 300 },
    });
    if (!res.ok) {
      throw new ApiError(
        "No pudimos cargar tu sesión. Intenta recargar la página.",
        res.status,
      );
    }
    return (await res.json()) as BrokerMe;
  },

  actualizarPerfil(token: string, cambios: ActualizarPerfilInput) {
    return request<PerfilBroker>(
      {
        method: "PUT",
        url: "/api/brokers/perfil",
        data: cambios,
      },
      token,
    );
  },

  cambiarPassword(token: string, input: CambiarPasswordInput) {
    return request<MensajeResponse>(
      {
        method: "PUT",
        url: "/api/brokers/perfil/password",
        data: input,
      },
      token,
    );
  },

  async subirLogo(token: string, logo: File): Promise<PerfilBroker> {
    // Mismo motivo que subirArchivoCaso: axios v1 en Node 18+ no arma el body
    // multipart de la FormData global. fetch nativo sí lo manda correcto.
    const form = new FormData();
    form.append("_method", "PUT");
    form.append("logo", logo);

    const res = await fetch(`${baseURL}/api/brokers/perfil`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      body: form,
    });

    if (!res.ok) {
      let payload: ApiErrorPayload | undefined;
      try {
        payload = (await res.json()) as ApiErrorPayload;
      } catch {
        // Sin JSON; nos quedamos con el status.
      }
      throw new ApiError(
        payload?.mensaje ??
          "No pudimos guardar la foto. Intenta de nuevo en unos segundos.",
        res.status,
        payload?.error,
        payload?.detalles ?? payload?.errors,
      );
    }

    return (await res.json()) as PerfilBroker;
  },

  eliminarLogo(token: string) {
    return request<PerfilBroker>(
      {
        method: "DELETE",
        url: "/api/brokers/perfil/logo",
      },
      token,
    );
  },

  logout(token: string) {
    return request<MensajeResponse>(
      { method: "POST", url: "/api/brokers/logout" },
      token,
    );
  },

  getAseguradoras(token: string) {
    return request<Aseguradora[]>(
      { method: "GET", url: "/api/brokers/catalogos/aseguradoras" },
      token,
    );
  },

  getTiposSeguro(token: string) {
    return request<TipoSeguro[]>(
      { method: "GET", url: "/api/brokers/catalogos/tipos-seguro" },
      token,
    );
  },

  getEstados(token: string) {
    return request<Estado[]>(
      { method: "GET", url: "/api/brokers/catalogos/estados" },
      token,
    );
  },

  getCatalogoPaquetes(token: string) {
    return request<PaqueteCatalogo[]>(
      { method: "GET", url: "/api/brokers/paquetes/catalogo" },
      token,
    );
  },

  getConfig(token: string) {
    return request<BrokerConfig>(
      { method: "GET", url: "/api/brokers/config" },
      token,
    );
  },

  getPaquetes(token: string) {
    return request<PaqueteContratado[]>(
      { method: "GET", url: "/api/brokers/paquetes" },
      token,
    );
  },

  contratarPaquete(token: string, paqueteId: number) {
    return request<PaqueteContratado>(
      {
        method: "POST",
        url: "/api/brokers/paquetes/contratar",
        data: { paquete_id: paqueteId },
      },
      token,
    );
  },

  getCasos(token: string, params: ListarCasosParams = {}) {
    return request<ListaCasos>(
      {
        method: "GET",
        url: "/api/brokers/casos",
        params,
      },
      token,
    );
  },

  getCaso(token: string, id: number) {
    return request<CasoDetalle>(
      { method: "GET", url: `/api/brokers/casos/${id}` },
      token,
    );
  },

  registrarCaso(token: string, input: RegistrarCasoInput) {
    return request<RegistrarCasoResponse>(
      {
        method: "POST",
        url: "/api/brokers/casos",
        data: input,
      },
      token,
    );
  },

  actualizarCaso(token: string, id: number, input: ActualizarCasoInput) {
    return request<CasoDetalle>(
      {
        method: "PUT",
        url: `/api/brokers/casos/${id}`,
        data: input,
      },
      token,
    );
  },

  getCuestionario(token: string, casoId: number) {
    return request<CuestionarioCaso>(
      { method: "GET", url: `/api/brokers/casos/${casoId}/cuestionario` },
      token,
    );
  },

  guardarCuestionario(
    token: string,
    casoId: number,
    respuestas: Record<string, string>,
  ) {
    return request<MensajeResponse>(
      {
        method: "POST",
        url: `/api/brokers/casos/${casoId}/cuestionario`,
        data: { respuestas },
      },
      token,
    );
  },

  async subirArchivoCaso(
    token: string,
    casoId: number,
    archivo: File,
    descripcion?: string | null,
  ): Promise<CasoArchivo> {
    // Usamos fetch directamente en lugar de axios porque axios v1 en Node 18+
    // no arma bien el body multipart cuando recibe la FormData global del runtime
    // (espera la lib form-data). El archivo terminaba viajando vacío y Skipper
    // respondía 422 archivo_requerido.
    const form = new FormData();
    form.append("archivo", archivo);
    if (descripcion && descripcion.trim()) {
      form.append("descripcion", descripcion.trim());
    }

    const res = await fetch(`${baseURL}/api/brokers/casos/${casoId}/archivos`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      body: form,
    });

    if (!res.ok) {
      let payload: ApiErrorPayload | undefined;
      try {
        payload = (await res.json()) as ApiErrorPayload;
      } catch {
        // Respuesta sin JSON; usamos el status para mapear el mensaje.
      }
      throw new ApiError(
        payload?.mensaje ??
          "No pudimos subir el archivo. Intenta de nuevo en unos segundos.",
        res.status,
        payload?.error,
        payload?.detalles ?? payload?.errors,
      );
    }

    return (await res.json()) as CasoArchivo;
  },

  async subirArchivoPoliza(
    token: string,
    casoId: number,
    polizaId: number,
    archivo: File,
  ): Promise<{ archivo_nombre: string | null; tiene_archivo: boolean }> {
    // Mismo motivo que subirArchivoCaso: fetch nativo para el multipart.
    const form = new FormData();
    form.append("archivo", archivo);

    const res = await fetch(
      `${baseURL}/api/brokers/casos/${casoId}/polizas/${polizaId}/archivo`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: form,
      },
    );

    if (!res.ok) {
      let payload: ApiErrorPayload | undefined;
      try {
        payload = (await res.json()) as ApiErrorPayload;
      } catch {
        // Respuesta sin JSON; usamos el status para mapear el mensaje.
      }
      throw new ApiError(
        payload?.mensaje ??
          "No pudimos subir el archivo de la póliza. Intenta de nuevo.",
        res.status,
        payload?.error,
        payload?.detalles ?? payload?.errors,
      );
    }

    return (await res.json()) as {
      archivo_nombre: string | null;
      tiene_archivo: boolean;
    };
  },

  getNuevoCasoBootstrap(token: string) {
    return request<NuevoCasoBootstrap>(
      { method: "GET", url: "/api/brokers/catalogos/nuevo-caso" },
      token,
    );
  },

  getDashboard(token: string) {
    return request<DashboardData>(
      { method: "GET", url: "/api/brokers/dashboard" },
      token,
    );
  },

  borrarArchivoCaso(token: string, casoId: number, archivoId: number) {
    return request<MensajeResponse>(
      {
        method: "DELETE",
        url: `/api/brokers/casos/${casoId}/archivos/${archivoId}`,
      },
      token,
    );
  },

  getFeedbackResumen(token: string) {
    return request<FeedbackResumen>(
      { method: "GET", url: "/api/brokers/feedback/resumen" },
      token,
    );
  },

  getFeedbackLista(
    token: string,
    params: { page?: number; per_page?: number } = {},
  ) {
    return request<FeedbackLista>(
      { method: "GET", url: "/api/brokers/feedback", params },
      token,
    );
  },

  compartirCaso(
    token: string,
    casoId: number,
    opts: { regenerar?: boolean; enviar_correo?: boolean } = {},
  ) {
    return request<CompartirCasoResponse>(
      {
        method: "POST",
        url: `/api/brokers/casos/${casoId}/compartir`,
        data: {
          regenerar: opts.regenerar ?? false,
          enviar_correo: opts.enviar_correo ?? false,
        },
      },
      token,
    );
  },
};

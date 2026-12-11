import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageCard } from "@/components/layout/page-card";
import { brokerApi, type FeedbackLista } from "@/lib/api/brokers";
import { ApiError } from "@/lib/api/client";
import { getServerAccessToken } from "@/lib/auth-tokens";
import { EvaluacionesLista } from "./_components/evaluaciones-lista";
import { ExportarExcelBoton } from "./_components/exportar-excel-boton";

type Props = {
  searchParams: Promise<{ page?: string }>;
};

export default async function EvaluacionesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const token = await getServerAccessToken();
  if (!token) {
    redirect("/login?expirada=1");
  }

  let lista: FeedbackLista | null = null;
  try {
    lista = await brokerApi.getFeedbackLista(token, { page, per_page: 20 });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect("/login?expirada=1");
    }
  }

  return (
    <PageCard>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-brand-navy inline-flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-neutral-200 hover:bg-neutral-50"
              aria-label="Volver al dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-brand-navy text-xl font-bold">
              Evaluaciones de tus clientes
            </h1>
          </div>
          {lista && lista.total > 0 ? <ExportarExcelBoton /> : null}
        </div>

        {!lista ? (
          <p className="text-sm text-neutral-600">
            No pudimos cargar las evaluaciones. Intenta de nuevo en unos
            segundos.
          </p>
        ) : (
          <EvaluacionesLista lista={lista} pageActual={page} />
        )}
      </div>
    </PageCard>
  );
}

"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Field, Msg, PageTitle, Portada } from "@/components/ui";
import { normalizarIsbn } from "@/lib/isbn";

type Libro = {
  id: number;
  total: number;
  isbn: string | null;
  titulo: string;
  subtitulo: string | null;
  autores: string | null;
  editorial: string | null;
  categoria: string | null;
  anioPublicacion: number | null;
  edicion: string | null;
  idioma: string;
  nivelEducativo: string | null;
  gradoRecomendado: number | null;
  descripcion: string | null;
  imagenUrl: string | null;
  observaciones: string | null;
};

type Formulario = {
  cantidad: string;
  isbn: string;
  titulo: string;
  subtitulo: string;
  autor: string;
  editorial: string;
  categoria: string;
  anioPublicacion: string;
  edicion: string;
  idioma: string;
  nivelEducativo: string;
  gradoRecomendado: string;
  descripcion: string;
  imagenUrl: string;
  observaciones: string;
};

const VACIO: Formulario = {
  cantidad: "0", isbn: "", titulo: "", subtitulo: "", autor: "", editorial: "", categoria: "",
  anioPublicacion: "", edicion: "", idioma: "es", nivelEducativo: "", gradoRecomendado: "",
  descripcion: "", imagenUrl: "", observaciones: "",
};

export default function EditarLibro({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const portadaInput = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [f, setF] = useState(VACIO);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [err, setErr] = useState("");
  const [escaneando, setEscaneando] = useState(false);
  const [errorEscaner, setErrorEscaner] = useState("");
  const [mensajeEscaner, setMensajeEscaner] = useState("");

  useEffect(() => {
    if (!escaneando) return;

    let vigente = true;
    let controles: { stop: () => void } | null = null;
    let detenerAlIniciar = false;

    async function iniciarEscaner() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorEscaner("No se puede acceder a la cámara desde este navegador o conexión.");
        return;
      }

      try {
        const video = videoRef.current;
        if (!video) return;
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        if (!vigente) return;
        const lector = new BrowserMultiFormatReader();
        const scannerControles = await lector.decodeFromConstraints(
          { video: { facingMode: { ideal: "environment" } }, audio: false },
          video,
          (resultado) => {
            if (!vigente || !resultado) return;
            const isbn = normalizarIsbn(resultado.getText());
            if (!isbn) return;
            setF((actual) => ({ ...actual, isbn }));
            setMensajeEscaner("ISBN escaneado. Guarda los cambios para registrarlo.");
            setEscaneando(false);
            if (controles) controles.stop();
            else detenerAlIniciar = true;
          }
        );
        controles = scannerControles;
        if (!vigente || detenerAlIniciar) scannerControles.stop();
      } catch (x) {
        if (vigente) {
          const error = x instanceof Error ? x : new Error("No se pudo iniciar el lector de ISBN.");
          setErrorEscaner(error.name === "NotAllowedError"
            ? "Se denegó el permiso para usar la cámara. Habilítalo en el navegador e inténtalo otra vez."
            : error.message || "No se pudo iniciar la cámara.");
        }
      }
    }

    void iniciarEscaner();
    return () => {
      vigente = false;
      controles?.stop();
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [escaneando]);

  useEffect(() => {
    let vigente = true;
    api<Libro>(`/libros/${id}`)
      .then((libro) => {
        if (!vigente) return;
        setF({
          cantidad: String(libro.total),
          isbn: libro.isbn ?? "",
          titulo: libro.titulo,
          subtitulo: libro.subtitulo ?? "",
          autor: libro.autores ?? "",
          editorial: libro.editorial ?? "",
          categoria: libro.categoria ?? "",
          anioPublicacion: libro.anioPublicacion == null ? "" : String(libro.anioPublicacion),
          edicion: libro.edicion ?? "",
          idioma: libro.idioma ?? "es",
          nivelEducativo: libro.nivelEducativo ?? "",
          gradoRecomendado: libro.gradoRecomendado == null ? "" : String(libro.gradoRecomendado),
          descripcion: libro.descripcion ?? "",
          imagenUrl: libro.imagenUrl ?? "",
          observaciones: libro.observaciones ?? "",
        });
      })
      .catch((e: Error) => { if (vigente) { setErr(e.message); setErrorCarga(true); } })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [id]);

  const set = (key: keyof Formulario) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setF((actual) => ({ ...actual, [key]: e.target.value }));

  async function subirPortada(file: File) {
    setSubiendo(true);
    setErr("");
    try {
      const firma = await api<{ cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string }>(
        "/imagenes/firma",
        { method: "POST", json: {} }
      );
      const datos = new FormData();
      datos.append("file", file);
      datos.append("api_key", firma.apiKey);
      datos.append("timestamp", String(firma.timestamp));
      datos.append("folder", firma.folder);
      datos.append("signature", firma.signature);
      const respuesta = await fetch(`https://api.cloudinary.com/v1_1/${firma.cloudName}/image/upload`, {
        method: "POST",
        body: datos,
      });
      const resultado: { secure_url?: string; error?: { message?: string } } = await respuesta.json();
      if (!respuesta.ok) throw new Error(resultado.error?.message ?? "No se pudo subir la imagen");
      const secureUrl = resultado.secure_url;
      if (!secureUrl) throw new Error("La carga no devolvió una URL de imagen válida");
      setF((actual) => ({ ...actual, imagenUrl: secureUrl }));
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setSubiendo(false);
    }
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setErr("");
    try {
      await api(`/libros/${id}`, {
        method: "PUT",
        json: { ...f, cantidad: Number(f.cantidad), nivelEducativo: f.nivelEducativo || null },
      });
      router.push(`/libros/${id}`);
    } catch (x) {
      setErr((x as Error).message);
      setGuardando(false);
    }
  }

  if (cargando) return <p className="text-sm text-slate-500">Cargando información del libro…</p>;
  if (errorCarga) {
    return (
      <>
        <PageTitle action={<Link href={`/libros/${id}`} className="btn-ghost">Volver</Link>}>Editar libro</PageTitle>
        <Msg type="error">{err}</Msg>
      </>
    );
  }

  return (
    <>
      <PageTitle action={<Link href={`/libros/${id}`} className="btn-ghost">Cancelar</Link>}>Editar libro</PageTitle>
      <form onSubmit={guardar} className="card grid max-w-4xl gap-4 sm:grid-cols-2">
        <Field label="Stock total">
          <input className="input" type="number" min={0} max={100000} required value={f.cantidad} onChange={set("cantidad")} />
          <span className="mt-1 block text-xs text-slate-500">Las reducciones solo se aplican a unidades disponibles.</span>
        </Field>
        <Field label="Título"><input className="input" required maxLength={300} value={f.titulo} onChange={set("titulo")} /></Field>
        <Field label="ISBN">
          <div className="flex gap-2">
            <input
              className="input min-w-0 flex-1"
              maxLength={20}
              value={f.isbn}
              onChange={(e) => {
                setF((actual) => ({ ...actual, isbn: e.target.value }));
                setMensajeEscaner("");
              }}
            />
            <button
              type="button"
              className="btn-ghost whitespace-nowrap"
              disabled={guardando || subiendo}
              onClick={() => {
                setErrorEscaner("");
                setMensajeEscaner("");
                setEscaneando(true);
              }}
            >
              Escanear ISBN
            </button>
          </div>
          {mensajeEscaner && <p role="status" className="mt-1 text-xs text-emerald-700">{mensajeEscaner}</p>}
        </Field>
        <Field label="Subtítulo"><input className="input" maxLength={300} value={f.subtitulo} onChange={set("subtitulo")} /></Field>
        <Field label="Autor(es) — separados por coma"><input className="input" maxLength={400} value={f.autor} onChange={set("autor")} /></Field>
        <Field label="Editorial"><input className="input" maxLength={200} value={f.editorial} onChange={set("editorial")} /></Field>
        <Field label="Categoría"><input className="input" maxLength={120} value={f.categoria} onChange={set("categoria")} /></Field>
        <Field label="Año de publicación"><input className="input" type="number" min={1400} max={2100} value={f.anioPublicacion} onChange={set("anioPublicacion")} /></Field>
        <Field label="Edición"><input className="input" maxLength={60} value={f.edicion} onChange={set("edicion")} /></Field>
        <Field label="Idioma"><input className="input" maxLength={10} value={f.idioma} onChange={set("idioma")} /></Field>
        <Field label="Nivel educativo">
          <select className="input" value={f.nivelEducativo} onChange={set("nivelEducativo")}>
            <option value="">—</option><option value="INICIAL">Inicial</option><option value="PRIMARIA">Primaria</option>
            <option value="SECUNDARIA">Secundaria</option><option value="GENERAL">General</option>
          </select>
        </Field>
        <Field label="Grado recomendado (1–6)"><input className="input" type="number" min={1} max={6} value={f.gradoRecomendado} onChange={set("gradoRecomendado")} /></Field>
        <div className="sm:col-span-2">
          <span className="label">Fotografía de portada</span>
          <div className="cover-upload flex flex-col gap-4 rounded-2xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="cover-preview grid h-36 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#e2e8f0] bg-white">
              <Portada src={f.imagenUrl} titulo={f.titulo} className="h-full w-full" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[#172b4d]">
                {f.imagenUrl ? "La portada está lista" : "Este libro no tiene portada"}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Selecciona una imagen de tu dispositivo o toma una fotografía para reemplazar la portada.
              </p>
              <input
                ref={portadaInput}
                type="file"
                accept="image/*"
                capture="environment"
                disabled={subiendo}
                onChange={async (e) => {
                  const archivo = e.target.files?.[0];
                  if (archivo) await subirPortada(archivo);
                  e.target.value = "";
                }}
                className="sr-only"
                aria-label="Seleccionar imagen de portada"
              />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={subiendo}
                  onClick={() => portadaInput.current?.click()}
                >
                  {f.imagenUrl ? "Cambiar portada" : "Seleccionar imagen"}
                </button>
                {f.imagenUrl && (
                  <button
                    type="button"
                    className="cover-remove rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                    disabled={subiendo}
                    onClick={() => setF((actual) => ({ ...actual, imagenUrl: "" }))}
                  >
                    Quitar portada
                  </button>
                )}
                {subiendo && (
                  <span role="status" className="inline-flex items-center gap-2 text-sm text-slate-500">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
                    Subiendo portada…
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-500">Formatos de imagen compatibles. La carga puede tardar unos segundos.</p>
            </div>
          </div>
        </div>
        <Field label="Descripción" className="sm:col-span-2"><textarea className="input" rows={3} maxLength={4000} value={f.descripcion} onChange={set("descripcion")} /></Field>
        <Field label="Observaciones" className="sm:col-span-2"><textarea className="input" rows={3} maxLength={2000} value={f.observaciones} onChange={set("observaciones")} /></Field>
        <div className="space-y-3 sm:col-span-2">
          <Msg type="error">{err}</Msg>
          <button className="btn" disabled={guardando || subiendo}>{guardando ? "Guardando…" : "Guardar cambios"}</button>
        </div>
      </form>
      {escaneando && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="titulo-escaner-isbn" className="card w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 id="titulo-escaner-isbn" className="text-lg font-semibold">Escanear ISBN</h2>
              <button type="button" className="btn-ghost" onClick={() => setEscaneando(false)}>Cerrar</button>
            </div>
            <p className="text-sm text-slate-600">Enfoca con la cámara trasera el código de barras del libro.</p>
            <video ref={videoRef} autoPlay muted playsInline className="aspect-video w-full rounded-xl bg-slate-950 object-cover" />
            {errorEscaner && <p role="alert" className="text-sm text-red-700">{errorEscaner}</p>}
          </section>
        </div>
      )}
    </>
  );
}

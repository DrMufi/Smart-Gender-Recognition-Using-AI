"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadModel, predictGender, type Prediction } from "../lib/predict";

type Status = "booting" | "ready" | "analyzing" | "error";

export default function ClassifierApp() {
  const inputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [status, setStatus] = useState<Status>("booting");
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<Prediction | null>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadModel();
        if (!cancelled) setStatus("ready");
      } catch (e) {
        if (!cancelled) {
          setStatus("error");
          setError(
            e instanceof Error
              ? e.message
              : "Model failed to load. Ensure /public/model is generated."
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const runPredict = useCallback(async () => {
    const img = imgRef.current;
    if (!img || !img.naturalWidth) return;
    setStatus("analyzing");
    setResult(null);
    setError(null);
    try {
      const prediction = await predictGender(img);
      setResult(prediction);
      setStatus("ready");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Prediction failed");
    }
  }, []);

  const handleFile = useCallback(
    (file: File | null) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        setError("Please choose an image file (JPG, PNG, WebP).");
        return;
      }
      if (preview) URL.revokeObjectURL(preview);
      const url = URL.createObjectURL(file);
      setPreview(url);
      setFileName(file.name);
      setResult(null);
      setError(null);
    },
    [preview]
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    void handleFile(file);
  };

  const malePct = result ? Math.round(result.maleScore * 100) : 0;
  const femalePct = result ? Math.round(result.femaleScore * 100) : 0;

  return (
    <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-5 pb-16 pt-8 sm:px-8 lg:px-10">
      <header className="animate-rise flex items-center justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[var(--paper)] sm:text-4xl">
            Gender Vision <span className="text-[var(--accent)]">AI</span>
          </p>
        </div>
        <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-[var(--mist)] sm:flex">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "booting"
                ? "bg-[var(--warn)]"
                : status === "error"
                  ? "bg-red-400"
                  : "bg-[var(--accent)]"
            }`}
          />
          {status === "booting" && "Loading ONNX model"}
          {status === "ready" && "Ready · private on-device"}
          {status === "analyzing" && "Analyzing face"}
          {status === "error" && "Needs attention"}
        </div>
      </header>

      <main className="mt-10 grid flex-1 items-start gap-10 lg:mt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <section className="animate-rise-delay">
          <h1 className="max-w-xl font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--paper)] sm:text-5xl lg:text-[3.35rem]">
            See the signal in a face.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-[var(--mist)] sm:text-lg">
            Drop a portrait. MobileNetV2 classifies male or female privately in
            your browser — nothing leaves this device.
          </p>

          <div
            className={`dropzone mt-9 rounded-2xl border border-dashed border-white/20 bg-white/[0.03] p-7 sm:p-9 ${
              dragOver ? "is-active" : ""
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
            />
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--paper)]">
                  Upload a face photo
                </p>
                <p className="mt-1 text-sm text-[var(--mist)]">
                  JPG, PNG, or WebP · clear frontal faces work best
                </p>
              </div>
              <button
                type="button"
                disabled={status === "booting"}
                onClick={() => inputRef.current?.click()}
                className="rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[var(--ink)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Choose image
              </button>
            </div>
            {fileName && (
              <p className="mt-4 truncate text-xs text-[var(--mist)]">Selected: {fileName}</p>
            )}
          </div>

          {error && (
            <p className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </p>
          )}

          <ul className="mt-8 grid gap-3 text-sm text-[var(--mist)] sm:grid-cols-3">
            <li className="border-l border-[var(--accent)]/40 pl-3">Transfer learning · MobileNetV2</li>
            <li className="border-l border-[var(--male)]/40 pl-3">Runs fully client-side</li>
            <li className="border-l border-[var(--female)]/40 pl-3">Deployed on Vercel</li>
          </ul>
        </section>

        <section className="animate-rise-delay-2">
          <div className="preview-frame relative overflow-hidden rounded-3xl bg-[var(--ink-soft)]">
            <div className="aspect-[4/5] w-full bg-[linear-gradient(145deg,#15202b,#0f1419)]">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  ref={imgRef}
                  src={preview}
                  alt="Uploaded face preview"
                  className="h-full w-full object-cover"
                  onLoad={() => void runPredict()}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
                  <div className="relative flex h-24 w-24 items-center justify-center">
                    <span className="absolute inset-0 rounded-full border border-[var(--accent)]/30" />
                    <span className="absolute inset-0 animate-[pulse-ring_2.4s_ease-out_infinite] rounded-full border border-[var(--accent)]/50" />
                    <span className="font-[family-name:var(--font-display)] text-sm tracking-wide text-[var(--mist)]">
                      Preview
                    </span>
                  </div>
                  <p className="max-w-xs text-sm text-[var(--mist)]">
                    Your image appears here. Results stream in as soon as the
                    model finishes.
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 p-5 sm:p-6">
              {status === "analyzing" && (
                <p className="text-sm text-[var(--accent)]">Reading facial features…</p>
              )}

              {result && status !== "analyzing" && (
                <div className="space-y-5">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-[var(--mist)]">
                        Prediction
                      </p>
                      <p
                        className="mt-1 font-[family-name:var(--font-display)] text-3xl font-semibold"
                        style={{
                          color: result.label === "Male" ? "var(--male)" : "var(--female)",
                        }}
                      >
                        {result.label}
                      </p>
                    </div>
                    <p className="text-right text-sm text-[var(--mist)]">
                      Confidence
                      <span className="mt-0.5 block font-[family-name:var(--font-display)] text-2xl font-semibold text-[var(--paper)]">
                        {Math.round(result.confidence * 100)}%
                      </span>
                    </p>
                  </div>

                  <div className="space-y-3">
                    <ScoreBar label="Male" pct={malePct} color="var(--male)" />
                    <ScoreBar label="Female" pct={femalePct} color="var(--female)" />
                  </div>
                </div>
              )}

              {!result && status !== "analyzing" && (
                <p className="text-sm text-[var(--mist)]">
                  Waiting for an image. Classification scores will show as dual
                  probability bars.
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[var(--mist)]">
        <span>Waqar Shireen · MobileNetV2 transfer learning</span>
        <span>Inference stays in your browser</span>
      </footer>
    </div>
  );
}

function ScoreBar({
  label,
  pct,
  color,
}: {
  label: string;
  pct: number;
  color: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-xs text-[var(--mist)]">
        <span>{label}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{
            width: `${pct}%`,
            background: color,
            animation: "bar-fill 0.8s ease-out both",
          }}
        />
      </div>
    </div>
  );
}

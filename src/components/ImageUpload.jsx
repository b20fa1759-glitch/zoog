import { useEffect, useState } from "react";

export const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2MB
export const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Зураг сонгоход төрөл, хэмжээг шалгаж, урьдчилан харуулна.
// Файлыг шууд upload хийхгүй — форм хадгалах үед upload хийнэ.
export default function ImageUpload({ currentUrl, file, onFileChange, label = "Зураг" }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");

  // Сонгосон файлаас түр URL үүсгэж урьдчилан харуулна
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url); // санах ой чөлөөлнө
  }, [file]);

  function handleChange(e) {
    const selected = e.target.files?.[0];
    e.target.value = ""; // ижил файлыг дахин сонгох боломжтой болгоно
    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError("Зөвхөн JPG, PNG, WEBP зураг оруулна уу.");
      return;
    }
    if (selected.size > MAX_IMAGE_SIZE) {
      setError("Зургийн хэмжээ 2MB-аас бага байх ёстой.");
      return;
    }
    setError("");
    onFileChange(selected);
  }

  const shown = preview || currentUrl;

  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-dashed border-stone-300 bg-stone-100 sm:w-56">
          {shown ? (
            <img src={shown} alt="Урьдчилан харах" className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center text-sm text-stone-400">Зураггүй</div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label className="btn-secondary cursor-pointer">
            Зураг сонгох
            <input type="file" accept={ALLOWED_TYPES.join(",")} onChange={handleChange} className="hidden" />
          </label>
          {file && (
            <button type="button" className="text-sm text-stone-500 hover:underline" onClick={() => onFileChange(null)}>
              Сонголтыг цуцлах
            </button>
          )}
          <p className="text-xs text-stone-500">JPG, PNG, WEBP · 2MB хүртэл</p>
        </div>
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

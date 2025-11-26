import React, { useRef, useState } from "react";
import { Button } from "@mui/material";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import UploadIcon from "@mui/icons-material/Upload";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DocumentScannerIcon from "@mui/icons-material/DocumentScanner";
import { analyzeScorecardDirect, type ScorecardExtraction } from "../../services/analyzeScorecardDirect";
import { compressImage } from "../../utils/imageCompress";

type Props = {
  onSubmit?: (data: ScorecardExtraction) => void;
  onImageChange?: (file: File | null, previewUrl: string | null) => void;
};

export default function ScorecardCapture({ onSubmit, onImageChange }: Props) {
  const camInputRef = useRef<HTMLInputElement | null>(null);   // camera-hint input (mobile)
  const fileInputRef = useRef<HTMLInputElement | null>(null);  // plain upload input
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCameraPicker = () => camInputRef.current?.click();
  const openFilePicker = () => fileInputRef.current?.click();

  async function handleSelectedFile(file: File) {
    if (!file.type.startsWith("image/")) return setError("Please choose an image.");
    if (file.size > 12 * 1024 * 1024) return setError("Max 12MB.");

    setError(null);

    const { file: optimized, previewDataUrl } = await compressImage(file, {
      maxSide: 1500,        // 1400–1800 keeps digits crisp
      quality: 0.78,
      minQuality: 0.68,
      maxBytes: 240_000,    // ~240 KB target; tweak as needed
      preferWebP: true,
    });

    // Build local preview (auto-rotates in many browsers if EXIF is honored)
    setFile(optimized);
    setPreview(previewDataUrl);
    onImageChange?.(optimized, previewDataUrl);
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) await handleSelectedFile(f);
  }

  function clearPhoto() {
    setFile(null);
    setPreview(null);
    setError(null);
    if (camInputRef.current) camInputRef.current.value = "";
    if (fileInputRef.current) fileInputRef.current.value = "";
    onImageChange?.(null, null);
  }

  async function analyze() {
    if (!file) return;
    try {
      setLoading(true);
      setError(null);

      const result = await analyzeScorecardDirect(file, "gptapikey");
      onSubmit?.(result);
    } catch (e: any) {
      console.error(e);
      setError(e?.message ?? "Failed to analyze");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h2 className="font-semibold">Scorecard Capture</h2>
      <p className="text-sm opacity-80 mb-2">Take a photo or upload an image of the scorecard.</p>

      {/* Hidden inputs */}
      {/* Mobile: hints rear camera; desktop ignores capture and opens file picker */}
      <input
        ref={camInputRef}
        type="file"
        accept="image/*,.heic,.heif"
        capture="environment"
        className="hidden"
        onChange={onPickFile}
      />
      {/* Plain uploader (good default for PC/Mac) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.heic,.heif"
        className="hidden"
        onChange={onPickFile}
      />

      <div className="flex gap-3 mb-3">
        {!file && (
          <>
            <Button variant="outlined" startIcon={<PhotoCameraIcon />} onClick={openCameraPicker}>
              Take Photo
            </Button>
            <Button variant="outlined" startIcon={<UploadIcon />} onClick={openFilePicker}>
              Upload Image
            </Button>
          </>
        )}
        {file && (
          <>
            <Button variant="outlined" startIcon={<DeleteOutlineIcon />} onClick={clearPhoto}>
              Remove Photo
            </Button>
            <Button disabled={loading} variant="outlined" startIcon={<DocumentScannerIcon />} onClick={analyze}>
              {loading ? "Scanning…" : "Scan Scorecard"}
            </Button>
          </>
        )}
      </div>

      {preview && (
        <div className="mb-3">
          <img
            src={preview}
            alt="Selected preview"
            className="w-56 sm:w-64 md:w-80 lg:w-96 max-w-full h-auto rounded-xl mx-auto"
            // Helps EXIF rotation on some browsers:
            style={{ imageOrientation: "from-image" as any }}
          />
        </div>
      )}

      {error && <div className="mb-4 text-red-600">{error}</div>}

      <div className="mt-2 text-xs opacity-70 leading-relaxed">
        Tips: good lighting, flat angle, and bold pen marks improve recognition.
      </div>
    </div>
  );
}

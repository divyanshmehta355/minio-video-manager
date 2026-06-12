"use client";

import { useState } from "react";

const CHUNK_SIZE = 100 * 1024 * 1024; // 100MB

export default function UploadZone() {
  const [progress, setProgress] = useState(0);

  const [uploading, setUploading] = useState(false);

  async function uploadFile(file: File) {
    try {
      setUploading(true);

      const createResponse = await fetch("/api/multipart/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          size: file.size,
        }),
      });

      const createData = await createResponse.json();

      const { uploadId, objectKey } = createData;

      const totalParts = Math.ceil(file.size / CHUNK_SIZE);

      const uploadedParts = [];

      for (let partNumber = 1; partNumber <= totalParts; partNumber++) {
        const start = (partNumber - 1) * CHUNK_SIZE;

        const end = Math.min(start + CHUNK_SIZE, file.size);

        const chunk = file.slice(start, end);

        const presignResponse = await fetch("/api/multipart/presign", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            uploadId,
            objectKey,
            partNumber,
          }),
        });

        const { url } = await presignResponse.json();

        const uploadResponse = await fetch(url, {
          method: "PUT",
          body: chunk,
        });

        const etag = uploadResponse.headers.get("ETag");

        uploadedParts.push({
          ETag: etag,
          PartNumber: partNumber,
        });

        setProgress(Math.round((partNumber / totalParts) * 100));
      }

      await fetch("/api/multipart/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uploadId,
          objectKey,

          filename: file.name,

          mimeType: file.type,

          size: file.size,

          parts: uploadedParts,
        }),
      });

      alert("Upload Complete");
    } catch (err) {
      console.error(err);

      alert("Upload Failed");
    } finally {
      setUploading(false);
    }
  }

  function handleFile(file: File) {
    uploadFile(file);
  }

  return (
    <div className="space-y-4">
      <label
        className="
          flex
          h-64
          cursor-pointer
          items-center
          justify-center
          rounded-xl
          border-2
          border-dashed
        "
      >
        <input
          type="file"
          className="hidden"
          accept="video/*"
          onChange={(e) => {
            const file = e.target.files?.[0];

            if (file) handleFile(file);
          }}
        />

        <span>Select Video</span>
      </label>

      {uploading && (
        <div>
          <div>Progress: {progress}%</div>

          <progress value={progress} max={100} className="w-full" />
        </div>
      )}
    </div>
  );
}

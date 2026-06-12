import { NextRequest, NextResponse } from "next/server";

import { CompleteMultipartUploadCommand } from "@aws-sdk/client-s3";

import { s3 } from "@/lib/s3";
import { connectDB } from "@/lib/mongodb";

import UploadSession from "@/models/UploadSession";
import Video from "@/models/Video";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { uploadId, objectKey, parts, filename, mimeType, size } = body;

    if (!uploadId) {
      return NextResponse.json({ error: "uploadId required" }, { status: 400 });
    }

    if (!objectKey) {
      return NextResponse.json(
        { error: "objectKey required" },
        { status: 400 },
      );
    }

    if (!Array.isArray(parts) || parts.length === 0) {
      return NextResponse.json({ error: "parts required" }, { status: 400 });
    }

    await connectDB();

    const session = await UploadSession.findOne({
      uploadId,
    });

    if (!session) {
      return NextResponse.json(
        {
          error: "Upload session not found",
        },
        {
          status: 404,
        },
      );
    }

    const sortedParts = [...parts].sort((a, b) => a.PartNumber - b.PartNumber);

    const command = new CompleteMultipartUploadCommand({
      Bucket: process.env.MINIO_BUCKET!,
      Key: objectKey,
      UploadId: uploadId,

      MultipartUpload: {
        Parts: sortedParts,
      },
    });

    const result = await s3.send(command);

    const video = await Video.create({
      objectKey,
      filename,
      mimeType,
      size,
    });

    await UploadSession.updateOne(
      {
        uploadId,
      },
      {
        status: "completed",
      },
    );

    return NextResponse.json({
      success: true,

      videoId: video._id,

      objectKey,

      location: result.Location,

      etag: result.ETag,
    });
  } catch (error) {
    console.error("[COMPLETE_UPLOAD_ERROR]", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      },
      {
        status: 500,
      },
    );
  }
}

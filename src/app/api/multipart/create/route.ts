import { NextRequest, NextResponse } from "next/server";
import { CreateMultipartUploadCommand } from "@aws-sdk/client-s3";

import { s3 } from "@/lib/s3";
import { connectDB } from "@/lib/mongodb";
import UploadSession from "@/models/UploadSession";

const MAX_FILE_SIZE = 15 * 1024 * 1024 * 1024; // 15GB

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { filename, mimeType, size } = body;

    // Validation
    if (!filename) {
      return NextResponse.json(
        {
          error: "Filename is required",
        },
        {
          status: 400,
        },
      );
    }

    if (!mimeType) {
      return NextResponse.json(
        {
          error: "Mime type is required",
        },
        {
          status: 400,
        },
      );
    }

    if (typeof size !== "number" || size <= 0) {
      return NextResponse.json(
        {
          error: "Invalid file size",
        },
        {
          status: 400,
        },
      );
    }

    if (size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: "Maximum upload size is 15GB",
        },
        {
          status: 400,
        },
      );
    }

    await connectDB();

    const sanitizedFilename = filename.replace(/[^\w.-]/g, "_");

    const objectKey = `videos/${crypto.randomUUID()}-${sanitizedFilename}`;

    const command = new CreateMultipartUploadCommand({
      Bucket: process.env.MINIO_BUCKET!,
      Key: objectKey,
      ContentType: mimeType,
    });

    const result = await s3.send(command);

    if (!result.UploadId) {
      throw new Error("Failed to create multipart upload");
    }

    await UploadSession.create({
      uploadId: result.UploadId,
      objectKey,
      filename,
      mimeType,
      size,
      status: "created",
      uploadedParts: [],
    });

    return NextResponse.json({
      success: true,
      uploadId: result.UploadId,
      objectKey,
    });
  } catch (error) {
    console.error("[MULTIPART_CREATE_ERROR]", error);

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

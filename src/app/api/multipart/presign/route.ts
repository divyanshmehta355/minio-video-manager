import { NextRequest, NextResponse } from "next/server";
import { UploadPartCommand } from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { s3 } from "@/lib/s3";
import { connectDB } from "@/lib/mongodb";
import UploadSession from "@/models/UploadSession";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { uploadId, objectKey, partNumber } = body;

    if (!uploadId) {
      return NextResponse.json({ error: "uploadId required" }, { status: 400 });
    }

    if (!objectKey) {
      return NextResponse.json(
        { error: "objectKey required" },
        { status: 400 },
      );
    }

    if (!partNumber || typeof partNumber !== "number") {
      return NextResponse.json(
        { error: "invalid partNumber" },
        { status: 400 },
      );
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

    const command = new UploadPartCommand({
      Bucket: process.env.MINIO_BUCKET!,
      Key: objectKey,
      UploadId: uploadId,
      PartNumber: partNumber,
    });

    const url = await getSignedUrl(s3, command, {
      expiresIn: 3600,
    });

    return NextResponse.json({
      success: true,
      url,
      partNumber,
    });
  } catch (error) {
    console.error("[PRESIGN_PART_ERROR]", error);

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

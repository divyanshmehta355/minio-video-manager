import { NextResponse } from "next/server";

import { GetObjectCommand } from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { connectDB } from "@/lib/mongodb";
import Video from "@/models/Video";
import { s3 } from "@/lib/s3";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await connectDB();

  const { id } = await params;

  const video = await Video.findById(id);

  if (!video) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const command = new GetObjectCommand({
    Bucket: process.env.MINIO_BUCKET!,
    Key: video.objectKey,
  });

  const watchUrl = await getSignedUrl(s3, command, {
    expiresIn: 3600,
  });

  return NextResponse.json({
    ...video.toObject(),
    watchUrl,
  });
}

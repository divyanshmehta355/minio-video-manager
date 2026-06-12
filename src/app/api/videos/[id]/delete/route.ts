import { NextResponse } from "next/server";

import { DeleteObjectCommand } from "@aws-sdk/client-s3";

import { connectDB } from "@/lib/mongodb";
import Video from "@/models/Video";
import { s3 } from "@/lib/s3";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await connectDB();

  const { id } = await params;

  const video = await Video.findById(id);

  if (!video) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await s3.send(
    new DeleteObjectCommand({
      Bucket: process.env.MINIO_BUCKET!,
      Key: video.objectKey,
    }),
  );

  await Video.deleteOne({
    _id: id,
  });

  return NextResponse.json({
    success: true,
  });
}

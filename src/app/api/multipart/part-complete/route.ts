import { NextResponse } from "next/server";

import { connectDB } from "@/lib/mongodb";
import UploadSession from "@/models/UploadSession";

export async function POST(req: Request) {
  await connectDB();

  const { uploadId, partNumber, etag } = await req.json();

  await UploadSession.updateOne(
    { uploadId },
    {
      $push: {
        uploadedParts: {
          partNumber,
          etag,
        },
      },
      $set: {
        status: "uploading",
      },
    },
  );

  return NextResponse.json({
    success: true,
  });
}

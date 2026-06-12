import { NextResponse } from "next/server";

import { connectDB } from "@/lib/mongodb";
import Video from "@/models/Video";

export async function GET() {
  await connectDB();

  const videos = await Video.find()
    .sort({
      createdAt: -1,
    })
    .lean();

  return NextResponse.json(videos);
}

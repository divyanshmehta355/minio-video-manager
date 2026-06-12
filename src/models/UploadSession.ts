import mongoose from "mongoose";

const UploadSessionSchema = new mongoose.Schema(
  {
    uploadId: {
      type: String,
      required: true,
    },

    objectKey: {
      type: String,
      required: true,
    },

    filename: String,

    mimeType: String,

    size: Number,

    status: {
      type: String,
      enum: ["created", "uploading", "completed", "aborted"],
      default: "created",
    },

    uploadedParts: [
      {
        partNumber: Number,
        etag: String,
      },
    ],
  },
  {
    timestamps: true,
  },
);

export default mongoose.models.UploadSession ||
  mongoose.model("UploadSession", UploadSessionSchema);

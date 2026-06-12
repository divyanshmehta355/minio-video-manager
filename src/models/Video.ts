import mongoose from "mongoose";

const VideoSchema = new mongoose.Schema(
  {
    objectKey: {
      type: String,
      required: true,
      unique: true,
    },

    filename: {
      type: String,
      required: true,
    },

    mimeType: {
      type: String,
      required: true,
    },

    size: {
      type: Number,
      required: true,
    },

    thumbnail: {
      type: String,
      default: null,
    },

    duration: {
      type: Number,
      default: 0,
    },

    views: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
);

VideoSchema.index({
  createdAt: -1,
});

export default mongoose.models.Video || mongoose.model("Video", VideoSchema);

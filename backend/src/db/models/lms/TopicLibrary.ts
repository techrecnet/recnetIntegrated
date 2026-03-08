import { Schema, model, Document } from 'mongoose';

export interface ITopicLibrary extends Document {
  title: string;
  description?: string;
  content: string;
  contentType: 'text' | 'video';
  pdf?: string;
  videoUrl?: string;
  duration?: number;
  institute?: string;
  tags?: string[];
  courseIds?: Schema.Types.ObjectId[];
  audio?: string;
  aiSummary?: string;
  createdAt: Date;
  updatedAt: Date;
}

const topicLibrarySchema = new Schema<ITopicLibrary>(
  {
    title: { type: String, required: true },
    description: String,
    content: { type: String, default: '' },
    contentType: {
      type: String,
      enum: ['text', 'video'],
      default: 'text'
    },
    pdf: String,
    videoUrl: String,
    duration: Number, // in minutes
    institute: {
      type: Schema.Types.ObjectId,
      ref: 'Institute'
    },
    tags: [String],
    courseIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Course'
      }
    ],
    audio: String,
    aiSummary: String
  },
  { timestamps: true }
);

// Index for common queries
topicLibrarySchema.index({ title: 1 });
topicLibrarySchema.index({ institute: 1 });
topicLibrarySchema.index({ courseIds: 1 });

export const TopicLibrary = model<ITopicLibrary>('TopicLibrary', topicLibrarySchema);

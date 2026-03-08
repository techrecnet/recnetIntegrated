import { Schema, model, Document } from 'mongoose';

export interface ITopic extends Document {
  section: Schema.Types.ObjectId;
  title: string;
  order: number;
  contentType: 'text' | 'video';
  content: string;
  pdf?: string;
  videoUrl?: string;
  duration?: number;
  createdAt: Date;
  updatedAt: Date;
}

const topicSchema = new Schema<ITopic>(
  {
    section: {
      type: Schema.Types.ObjectId,
      ref: 'Section',
      required: true
    },
    title: { type: String, required: true },
    order: { type: Number, default: 0 },
    contentType: {
      type: String,
      enum: ['text', 'video'],
      default: 'text'
    },
    content: { type: String, default: '' },
    pdf: String,
    videoUrl: String,
    duration: Number // in minutes
  },
  { timestamps: true }
);

// Index for common queries
topicSchema.index({ section: 1 });

export const Topic = model<ITopic>('Topic', topicSchema);

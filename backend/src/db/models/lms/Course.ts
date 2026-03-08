import { Schema, model, Document } from 'mongoose';

export interface ICourse extends Document {
  title: string;
  description?: string;
  imageUrl?: string;
  duration?: string;
  prerequisites?: string;
  outcomes?: string;
  sections?: string[];
  isLockedSequentially: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourse>(
  {
    title: { type: String, required: true },
    description: String,
    imageUrl: String,
    duration: String,
    prerequisites: String,
    outcomes: String,
    sections: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Section'
      }
    ],
    isLockedSequentially: { type: Boolean, default: false }
  },
  { timestamps: true }
);

// Index for common queries
courseSchema.index({ title: 1 });

export const Course = model<ICourse>('Course', courseSchema);

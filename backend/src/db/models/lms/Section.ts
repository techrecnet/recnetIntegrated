import { Schema, model, Document } from 'mongoose';

export interface ISection extends Document {
  course: Schema.Types.ObjectId;
  title: string;
  order: number;
  topics?: Schema.Types.ObjectId[];
  libraryTopics?: Schema.Types.ObjectId[];
  questions?: Schema.Types.ObjectId[];
  quizRequired: boolean;
  completionRequired: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const sectionSchema = new Schema<ISection>(
  {
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true
    },
    title: { type: String, required: true },
    order: { type: Number, default: 0 },
    topics: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Topic'
      }
    ],
    libraryTopics: [
      {
        type: Schema.Types.ObjectId,
        ref: 'TopicLibrary'
      }
    ],
    questions: [
      {
        type: Schema.Types.ObjectId,
        ref: 'QuestionBank'
      }
    ],
    quizRequired: { type: Boolean, default: false },
    completionRequired: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Index for common queries
sectionSchema.index({ course: 1 });

export const Section = model<ISection>('Section', sectionSchema);

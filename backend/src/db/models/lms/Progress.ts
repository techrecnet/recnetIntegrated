import { Schema, model, Document } from 'mongoose';

export interface IQuizResult {
  section: string;
  score: number;
  passed: boolean;
}

export interface IProgress extends Document {
  user: Schema.Types.ObjectId;
  course: Schema.Types.ObjectId;
  batch?: Schema.Types.ObjectId;
  completedTopics?: Schema.Types.ObjectId[];
  completedLibraryTopics?: Schema.Types.ObjectId[];
  completedQuestions?: Schema.Types.ObjectId[];
  completedSections?: Schema.Types.ObjectId[];
  lastCheckedIn: Date;
  quizResults?: IQuizResult[];
  totalProgress: number; // percentage
  createdAt: Date;
  updatedAt: Date;
}

const progressSchema = new Schema<IProgress>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true
    },
    batch: {
      type: Schema.Types.ObjectId,
      ref: 'Batch'
    },
    completedTopics: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Topic'
      }
    ],
    completedLibraryTopics: [
      {
        type: Schema.Types.ObjectId,
        ref: 'TopicLibrary'
      }
    ],
    completedQuestions: [
      {
        type: Schema.Types.ObjectId,
        ref: 'QuestionBank'
      }
    ],
    completedSections: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Section'
      }
    ],
    lastCheckedIn: { type: Date, default: Date.now },
    quizResults: [
      {
        section: Schema.Types.ObjectId,
        score: Number,
        passed: Boolean
      }
    ],
    totalProgress: { type: Number, default: 0 } // percentage
  },
  { timestamps: true }
);

// Unique index: one progress record per user per course
progressSchema.index({ user: 1, course: 1 }, { unique: true });

export const Progress = model<IProgress>('Progress', progressSchema);

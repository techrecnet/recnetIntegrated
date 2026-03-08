import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IReport extends Document {
  _id: Types.ObjectId;
  testId: Types.ObjectId;
  batchId: Types.ObjectId;
  studentId?: Types.ObjectId; // If null, it's a batch report
  totalAttempts: number;
  submittedAttempts: number;
  totalScore: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  rank: number;
  percentile: number;
  topicWisePerformance: Array<{
    topic: string;
    correctCount: number;
    totalCount: number;
    percentage: number;
  }>;
  difficultyWisePerformance: Array<{
    difficulty: 'easy' | 'medium' | 'hard';
    correctCount: number;
    totalCount: number;
    percentage: number;
  }>;
  timeAnalysis: {
    averageTimePerQuestion: number;
    totalTimeSpent: number;
  };
  questionWiseAnalysis: Array<{
    questionId: Types.ObjectId;
    attempts: number;
    correct: number;
    percentage: number;
  }>;
  generatedAt: Date;
  generatedBy: Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    testId: {
      type: Schema.Types.ObjectId,
      ref: 'Test',
      required: true,
    },
    batchId: {
      type: Schema.Types.ObjectId,
      ref: 'Batch',
      required: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    totalAttempts: {
      type: Number,
      default: 0,
    },
    submittedAttempts: {
      type: Number,
      default: 0,
    },
    totalScore: {
      type: Number,
      default: 0,
    },
    averageScore: {
      type: Number,
      default: 0,
    },
    highestScore: {
      type: Number,
      default: 0,
    },
    lowestScore: {
      type: Number,
      default: 0,
    },
    rank: Number,
    percentile: Number,
    topicWisePerformance: [
      {
        topic: String,
        correctCount: Number,
        totalCount: Number,
        percentage: Number,
      },
    ],
    difficultyWisePerformance: [
      {
        difficulty: {
          type: String,
          enum: ['easy', 'medium', 'hard'],
        },
        correctCount: Number,
        totalCount: Number,
        percentage: Number,
      },
    ],
    timeAnalysis: {
      averageTimePerQuestion: Number,
      totalTimeSpent: Number,
    },
    questionWiseAnalysis: [
      {
        questionId: {
          type: Schema.Types.ObjectId,
          ref: 'Question',
        },
        attempts: Number,
        correct: Number,
        percentage: Number,
      },
    ],
    generatedAt: {
      type: Date,
      default: () => new Date(),
    },
    generatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

reportSchema.index({ testId: 1, batchId: 1 });
reportSchema.index({ studentId: 1, testId: 1 });

export const Report = mongoose.model<IReport>('Report', reportSchema);

import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISection {
  _id?: Types.ObjectId;
  title: string;
  description?: string;
  questions: Types.ObjectId[];
  duration: number; // in minutes
  marksPerQuestion?: number;
  totalMarks: number;
  totalQuestions: number;
  order: number;
  shuffleQuestions: boolean;
  randomSelect?: {
    enabled: boolean;
    count: number;
  };
}

export interface ITest extends Document {
  _id: Types.ObjectId;
  title: string;
  description?: string;
  startDateTime: Date;
  endDateTime: Date;
  duration: number; // total duration in minutes
  shortLink: string;
  sections: ISection[];
  allowedBatchIds: Types.ObjectId[];
  totalMarks: number;
  totalQuestions: number;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  isPublished: boolean;
  isDeleted: boolean;
  settings: {
    enableFullscreenOnly: boolean;
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
    enableNegativeMarking: boolean;
    enableSectionTimer: boolean;
    enableReview: boolean;
    enableMarkForReview: boolean;
    allowReattempt: boolean;
    reattemptLimit?: number;
    gracePeriodMinutes: number;
    allowExtraTimeRequest: boolean;
  };
  statistics?: {
    totalAttempts: number;
    totalSubmitted: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const sectionSchema = new Schema<ISection>(
  {
    title: {
      type: String,
      required: true,
    },
    description: String,
    questions: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Question',
      },
    ],
    duration: {
      type: Number,
      required: true,
    },
    marksPerQuestion: Number,
    totalMarks: {
      type: Number,
      required: true,
    },
    totalQuestions: {
      type: Number,
      default: 0,
    },
    order: {
      type: Number,
      required: true,
    },
    shuffleQuestions: {
      type: Boolean,
      default: false,
    },
    randomSelect: {
      enabled: Boolean,
      count: Number,
    },
  },
  { _id: true },
);

const testSchema = new Schema<ITest>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: String,
    startDateTime: {
      type: Date,
      required: true,
    },
    endDateTime: {
      type: Date,
      required: true,
    },
    duration: {
      type: Number,
      required: true,
    },
    shortLink: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    sections: [sectionSchema],
    allowedBatchIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Batch',
      },
    ],
    totalMarks: {
      type: Number,
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    settings: {
      enableFullscreenOnly: {
        type: Boolean,
        default: true,
      },
      shuffleQuestions: {
        type: Boolean,
        default: false,
      },
      shuffleOptions: {
        type: Boolean,
        default: false,
      },
      resumeAllowed: {
        type: Boolean,
        default: true,
      },
      enableNegativeMarking: {
        type: Boolean,
        default: false,
      },
      enableSectionTimer: {
        type: Boolean,
        default: false,
      },
      autoSubmit: {
        type: Boolean,
        default: false,
      },
      enableReview: {
        type: Boolean,
        default: true,
      },
      enableMarkForReview: {
        type: Boolean,
        default: true,
      },
      allowReattempt: {
        type: Boolean,
        default: false,
      },
      reattemptLimit: Number,
      gracePeriodMinutes: {
        type: Number,
        default: 5,
      },
      allowExtraTimeRequest: {
        type: Boolean,
        default: false,
      },
    },
    statistics: {
      totalAttempts: {
        type: Number,
        default: 0,
      },
      totalSubmitted: {
        type: Number,
        default: 0,
      },
    },
  },
  {
    timestamps: true,
  },
);

testSchema.index({ shortLink: 1, isDeleted: 1 });
testSchema.index({ createdBy: 1, isPublished: 1 });
testSchema.index({ startDateTime: 1, endDateTime: 1 });

export const Test = mongoose.model<ITest>('Test', testSchema);

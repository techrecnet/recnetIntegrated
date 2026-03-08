import { Schema, model, Document } from 'mongoose';

export interface IQuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
}

export interface IQuiz extends Document {
  section: Schema.Types.ObjectId;
  questions: IQuizQuestion[];
  passingMarks: number;
  createdAt: Date;
  updatedAt: Date;
}

const quizSchema = new Schema<IQuiz>(
  {
    section: {
      type: Schema.Types.ObjectId,
      ref: 'Section',
      required: true
    },
    questions: [
      {
        question: String,
        options: [String],
        correctAnswer: Number
      }
    ],
    passingMarks: { type: Number, default: 0 }
  },
  { timestamps: true }
);

// Index for common queries
quizSchema.index({ section: 1 });

export const Quiz = model<IQuiz>('Quiz', quizSchema);

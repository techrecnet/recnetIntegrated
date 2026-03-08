import { Schema, model, Document } from 'mongoose';

export interface IChapter extends Document {
  section: Schema.Types.ObjectId;
  title: string;
  order: number;
  topics?: Schema.Types.ObjectId[];
  libraryTopics?: Schema.Types.ObjectId[];
  questions?: Schema.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const chapterSchema = new Schema<IChapter>(
  {
    section: {
      type: Schema.Types.ObjectId,
      ref: 'Section',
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
    ]
  },
  { timestamps: true }
);

// Index for common queries
chapterSchema.index({ section: 1 });

export const Chapter = model<IChapter>('Chapter', chapterSchema);

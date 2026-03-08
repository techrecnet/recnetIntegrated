import { Schema, model, Document } from 'mongoose';

export interface IInstitute extends Document {
  name: string;
  logoUrl?: string;
  address?: string;
  state?: string;
  city?: string;
  type?: string;
  typeOther?: string;
  phone?: string;
  email?: string;
  website?: string;
  courses?: string[];
  admin?: string;
  mentors?: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const instituteSchema = new Schema<IInstitute>(
  {
    name: { type: String, required: true, unique: true },
    logoUrl: String,
    address: String,
    state: String,
    city: String,
    type: String,
    typeOther: String,
    phone: String,
    email: String,
    website: String,
    courses: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Course'
      }
    ],
    admin: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    mentors: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Index for common queries
instituteSchema.index({ name: 1 });

export const Institute = model<IInstitute>('Institute', instituteSchema);

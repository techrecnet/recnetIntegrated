import { Schema, model, Document, Types } from 'mongoose';

export interface IBatch extends Document {
  _id: Types.ObjectId;
  
  // LMS Fields
  name: string;
  instituteId?: Types.ObjectId;
  students?: Types.ObjectId[];
  courses?: Types.ObjectId[];
  mentor?: Types.ObjectId;
  certificateAllowed?: boolean;
  
  // TestPad Fields
  description?: string;
  code: string;
  startDate: Date;
  endDate: Date;
  studentIds?: Types.ObjectId[];
  mentorId?: Types.ObjectId;
  course?: string;
  capacity?: number;
  
  // Status
  isActive: boolean;
  isArchived?: boolean;
  isDeleted: boolean;
  isPublic?: boolean;
  
  // Audit
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const batchSchema = new Schema<IBatch>(
  {
    // LMS Fields
    name: { type: String, required: true, trim: true },
    instituteId: {
      type: Schema.Types.ObjectId,
      ref: 'Institute'
    },
    students: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    courses: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Course'
      }
    ],
    mentor: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    certificateAllowed: { type: Boolean, default: false },
    
    // TestPad Fields
    description: String,
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      match: /^[A-Z0-9]{6,10}$/
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    studentIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    mentorId: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    course: String,
    capacity: Number,
    
    // Status
    isActive: { type: Boolean, default: true },
    isArchived: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false, index: true },
    isPublic: { type: Boolean, default: false },
    
    // Audit
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

// Indexes for common queries
batchSchema.index({ code: 1, isDeleted: 1 });
batchSchema.index({ mentorId: 1, isActive: 1 });
batchSchema.index({ instituteId: 1 });

export const Batch = model<IBatch>('Batch', batchSchema);

import { Schema, model, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IMentor extends Document {
  name: string;
  email: string;
  password: string;
  doj: Date;
  gender?: 'Male' | 'Female' | 'Other';
  isActive: boolean;
  phone?: string;
  profileImage?: string;
  institute?: string;
  batches?: string[];
  createdAt: Date;
  updatedAt: Date;
  verifyPassword(password: string): Promise<boolean>;
}

const mentorSchema = new Schema<IMentor>(
  {
    name: { type: String, required: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true
    },
    password: { type: String, required: true },
    doj: { type: Date, default: Date.now },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other']
    },
    isActive: { type: Boolean, default: true },
    phone: String,
    profileImage: String,
    institute: {
      type: Schema.Types.ObjectId,
      ref: 'Institute'
    },
    batches: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Batch'
      }
    ]
  },
  { timestamps: true }
);

// Hash password before saving
mentorSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as any);
  }
});

// Method to verify password
mentorSchema.methods.verifyPassword = async function (password: string): Promise<boolean> {
  return bcrypt.compare(password, this.password);
};

// Index for common queries
mentorSchema.index({ email: 1 });
mentorSchema.index({ institute: 1 });

export const Mentor = model<IMentor>('Mentor', mentorSchema);

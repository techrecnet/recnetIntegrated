import { Schema, model, Document, Types } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  _id: Types.ObjectId;
  // Personal Info
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  profileImage?: string;
  
  // Role & Permissions
  role: 'admin' | 'user' | 'mentor' | 'student';
  isActive: boolean;
  isDeleted: boolean;
  isVerified?: boolean;
  
  // LMS Fields
  name?: string; // combined firstName + lastName for compatibility
  rollNo?: string;
  rollNumber?: string; // TestPad field
  registrationNo?: string;
  batchSession?: string;
  studentImage?: string;
  institute?: string;
  instituteId?: string;
  instituteType?: string;
  assignedCourses?: Types.ObjectId[];
  
  // TestPad Fields
  batchIds?: Types.ObjectId[];
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  
  // Tracking
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
  
  // Methods
  verifyPassword(password: string): Promise<boolean>;
  getPublicProfile(): Omit<IUser, 'password'>;
}

const userSchema = new Schema<IUser>(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    name: String, // Computed field: firstName + lastName
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false
    },
    phone: { type: String, trim: true },
    profileImage: String,
    
    // Role & Status
    role: {
      type: String,
      enum: ['admin', 'user', 'mentor', 'student'],
      default: 'user'
    },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false, index: true },
    isVerified: { type: Boolean, default: false },
    
    // LMS Fields
    rollNo: String,
    rollNumber: { type: String, unique: true, sparse: true, trim: true },
    registrationNo: String,
    batchSession: String,
    studentImage: String,
    instituteId: {
      type: Schema.Types.ObjectId,
      ref: 'Institute'
    },
    institute: String,
    instituteType: String,
    assignedCourses: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Course'
      }
    ],
    
    // TestPad Fields
    batchIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Batch'
      }
    ],
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    
    // Tracking
    lastLogin: { type: Date }
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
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
userSchema.methods.verifyPassword = async function (password: string): Promise<boolean> {
  return bcrypt.compare(password, this.password);
};

// Method to get public profile (without password)
userSchema.methods.getPublicProfile = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

// Index for common queries
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ instituteId: 1 });

export const User = model<IUser>('User', userSchema);

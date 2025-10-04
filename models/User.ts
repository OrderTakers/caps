// models/User.ts
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    schoolID: { type: String, required: true, unique: true, trim: true },
    schoolYear: { type: String, required: true, trim: true },
    section: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    profileImage: { 
      type: String, 
      default: "",
    },
    role: { type: String, enum: ["admin", "student", "faculty"], default: "student" },
    status: { type: String, enum: ["active", "inactive", "suspended"], default: "inactive" },
    lastLogin: { type: Date, default: null },
    loginCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);
export default User;
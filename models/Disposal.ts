import mongoose from "mongoose";

const disposalSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true }, // Unique disposal ID
    type: { 
      type: String, 
      required: true, 
      trim: true, 
      enum: ["Fish Waste", "Equipment", "Chemicals"] // Matches DisposalTracking.tsx options
    },
    quantity: { type: Number, required: true, min: 0 }, // Quantity in kg
    location: { type: String, required: true, trim: true }, // Disposal location
    date: { type: Date, default: Date.now }, // Date of disposal
    status: {
      type: String,
      enum: ["Pending", "Processed", "Disposed"],
      default: "Pending",
    },
    userId: { type: String, required: true }, // References User.id (student who logged it)
  },
  { timestamps: true } // Adds createdAt and updatedAt
);

const Disposal = mongoose.models.Disposal || mongoose.model("Disposal", disposalSchema);
export default Disposal;
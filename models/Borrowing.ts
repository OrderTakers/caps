import mongoose, { Schema, Document } from "mongoose";

export interface IBorrowing extends Document {
  item: mongoose.Types.ObjectId;   // Reference to inventory item
  borrower: mongoose.Types.ObjectId; // Reference to User
  status: "pending" | "approved" | "declined" | "returned";
  dateBorrowed: Date;
  dateReturned?: Date;
  remarks?: string;
}

const borrowingSchema = new Schema<IBorrowing>(
  {
    item: { type: Schema.Types.ObjectId, ref: "Inventory", required: true },
    borrower: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "declined", "returned"],
      default: "pending",
    },
    dateBorrowed: { type: Date, default: Date.now },
    dateReturned: { type: Date, default: null },
    remarks: { type: String, trim: true },
  },
  { timestamps: true }
);

const Borrowing =
  mongoose.models.Borrowing || mongoose.model<IBorrowing>("Borrowing", borrowingSchema);

export default Borrowing;

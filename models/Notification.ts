import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        "NEW_USER_REGISTRATION",
        "BORROWING_REQUEST",
        "RETURN_REQUEST",
        "MAINTENANCE_DUE",
        "SCHEDULE_UPDATE",
        "SYSTEM_ALERT"
      ],
      required: true
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    recipient: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "User",
      required: true 
    },
    relatedEntity: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "relatedEntityModel"
    },
    relatedEntityModel: {
      type: String,
      enum: ["User", "Equipment", "Borrowing", "Schedule", "Maintenance"]
    },
    isRead: { type: Boolean, default: false },
    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      default: "MEDIUM"
    },
    actionUrl: { type: String } // URL to navigate when notification is clicked
  },
  { timestamps: true }
);

// Index for efficient queries
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ createdAt: -1 });

const Notification = mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
export default Notification;
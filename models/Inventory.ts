// models/Inventory.ts
import mongoose, { Document, Model, Schema } from "mongoose";
import { randomBytes } from "crypto";

export interface MaintenanceHistory {
  date: string;
  action: string;
  performedBy: string;
  notes?: string;
}

export interface CalibrationHistory {
  date: string;
  performedBy: string;
  calibrator: string;
  notes?: string;
}

export interface Specification {
  name: string;
  value: string;
  unit?: string;
}

export interface IInventory extends Document {
  itemId: string;
  name: string;
  description?: string;
  specifications: Specification[];
  condition: string;
  category: string;
  cost: number;
  yearPurchased: Date;
  maintenanceNeeds: string;
  calibration: string;
  roomAssigned: string;
  calibrator: string;
  image?: string; // Base64 string for image
  maintenanceHistory: MaintenanceHistory[];
  calibrationHistory: CalibrationHistory[];
  createdAt: Date;
  updatedAt: Date;
}

const specificationSchema = new Schema({
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  value: { 
    type: String, 
    required: true,
    trim: true
  },
  unit: { 
    type: String, 
    trim: true
  }
}, {
  _id: false // Don't create _id for subdocuments
});

const maintenanceHistorySchema = new Schema({
  date: { 
    type: String, 
    required: true 
  },
  action: { 
    type: String, 
    required: true,
    trim: true
  },
  performedBy: { 
    type: String, 
    required: true,
    trim: true
  },
  notes: { 
    type: String,
    trim: true
  },
}, {
  _id: false
});

const calibrationHistorySchema = new Schema({
  date: { 
    type: String, 
    required: true 
  },
  performedBy: { 
    type: String, 
    required: true,
    trim: true
  },
  calibrator: { 
    type: String, 
    required: true,
    trim: true
  },
  notes: { 
    type: String,
    trim: true
  },
}, {
  _id: false
});

const inventorySchema = new Schema({
  itemId: { 
    type: String, 
    required: true, 
    unique: true,
    index: true,
    default: () => `INV-${randomBytes(4).toString('hex').toUpperCase()}-${Date.now().toString().slice(-4)}`,
  },
  name: { 
    type: String, 
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  specifications: [specificationSchema],
  condition: { 
    type: String, 
    required: true, 
    enum: ["Good", "Needs Repair", "Out of Stock", "Under Maintenance"],
    default: "Good",
  },
  category: { 
    type: String, 
    required: true,
    enum: ["Equipment", "Consumable", "Materials", "Instrument", "Furniture"],
    default: "Equipment",
  },
  cost: { 
    type: Number, 
    required: true, 
    min: 0,
    max: 100000000 // 100 million maximum cost
  },
  yearPurchased: { 
    type: Date, 
    default: Date.now,
    validate: {
      validator: function(this: IInventory, value: Date) {
        return value <= new Date();
      },
      message: "Purchase date cannot be in the future"
    }
  },
  maintenanceNeeds: { 
    type: String, 
    required: true,
    enum: ["Yes", "No", "Scheduled"],
    default: "No",
  },
  calibration: { 
    type: String, 
    required: true,
    enum: ["Yes", "No", "Due Soon"],
    default: "No",
  },
  roomAssigned: { 
    type: String, 
    default: "",
    trim: true,
    maxlength: 100
  },
  calibrator: { 
    type: String, 
    default: "",
    trim: true,
    maxlength: 100
  },
  image: { 
    type: String, 
    default: "",
    validate: {
      validator: function(value: string) {
        // Allow empty string or base64 image data
        if (!value) return true;
        return value.startsWith('data:image/') || value.startsWith('https://');
      },
      message: "Image must be a valid base64 string or URL"
    }
  },
  maintenanceHistory: [maintenanceHistorySchema],
  calibrationHistory: [calibrationHistorySchema],
}, {
  timestamps: true, // This automatically adds createdAt and updatedAt
});

// Compound indexes for better query performance
inventorySchema.index({ category: 1, condition: 1 });
inventorySchema.index({ maintenanceNeeds: 1, calibration: 1 });
inventorySchema.index({ roomAssigned: 1 });
inventorySchema.index({ createdAt: -1 });

// Virtual for formatted purchase year
inventorySchema.virtual('purchaseYear').get(function(this: IInventory) {
  return this.yearPurchased.getFullYear();
});

// Instance method to check if item needs attention
inventorySchema.methods.needsAttention = function(): boolean {
  return this.condition === "Needs Repair" || 
         this.maintenanceNeeds === "Yes" || 
         this.calibration === "Yes";
};

// Static method to find items by condition
inventorySchema.statics.findByCondition = function(condition: string) {
  return this.find({ condition });
};

// Static method to find items needing maintenance
inventorySchema.statics.findNeedingMaintenance = function() {
  return this.find({ maintenanceNeeds: "Yes" });
};

// Static method to find items needing calibration
inventorySchema.statics.findNeedingCalibration = function() {
  return this.find({ calibration: "Yes" });
};

// Middleware to update maintenance needs based on condition
inventorySchema.pre('save', function(next) {
  if (this.condition === "Needs Repair" && this.maintenanceNeeds === "No") {
    this.maintenanceNeeds = "Yes";
  }
  next();
});

const Inventory: Model<IInventory> = mongoose.models.Inventory || mongoose.model("Inventory", inventorySchema);

export default Inventory;
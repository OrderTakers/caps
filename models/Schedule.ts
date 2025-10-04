// models/Schedule.ts
import { Schema, model, models, Document } from 'mongoose';

export interface IScheduleEvent extends Document {
  subjectName: string;
  yearSection: string;
  teacher?: string;
  laboratoryId: Schema.Types.ObjectId;
  roomId: Schema.Types.ObjectId;
  day: string;
  time: string;
  duration: number;
  timeSlot: string;
}

const scheduleSchema = new Schema<IScheduleEvent>({
  subjectName: { type: String, required: true, trim: true },
  yearSection: { type: String, required: true, trim: true },
  teacher: { type: String, trim: true },
  laboratoryId: { type: Schema.Types.ObjectId, required: true, ref: 'Laboratory' },
  roomId: { type: Schema.Types.ObjectId, required: true, ref: 'Room' },
  day: { type: String, required: true, enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
  time: { type: String, required: true },
  duration: { type: Number, required: true, min: 1 },
  timeSlot: { type: String, required: true },
}, { timestamps: true });

export const Schedule = models.Schedule || model<IScheduleEvent>('Schedule', scheduleSchema);
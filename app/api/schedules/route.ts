// api/schedules/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { Schedule, IScheduleEvent } from '@/models/Schedule'; // Adjust path

// DTO for Schedule
interface ScheduleDTO {
  id: string;
  subjectName: string;
  yearSection: string;
  teacher?: string;
  laboratoryId: string;
  roomId: string;
  day: string;
  time: string;
  duration: number;
  timeSlot?: string;
  laboratory?: { id: string; name: string; location?: string; };
  room?: { id: string; name: string; location?: string; metadata?: any; };
}

// Helper: Transform to DTO
const transformToScheduleDTO = (doc: any): ScheduleDTO => ({
  id: doc._id.toString(),
  subjectName: doc.subjectName,
  yearSection: doc.yearSection,
  teacher: doc.teacher,
  laboratoryId: doc.laboratoryId?._id?.toString() ?? doc.laboratoryId.toString(),
  roomId: doc.roomId?._id?.toString() ?? doc.roomId.toString(),
  day: doc.day,
  time: doc.time,
  duration: doc.duration,
  timeSlot: doc.timeSlot,
  laboratory: doc.laboratoryId ? {
    id: doc.laboratoryId._id?.toString() ?? doc.laboratoryId.toString(),
    name: doc.laboratoryId.name,
    location: doc.laboratoryId.location,
  } : undefined,
  room: doc.roomId ? {
    id: doc.roomId._id?.toString() ?? doc.roomId.toString(),
    name: doc.roomId.name,
    location: doc.roomId.location,
    metadata: doc.roomId.metadata,
  } : undefined,
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const laboratoryId = searchParams.get('laboratoryId');
    const roomId = searchParams.get('roomId');
    const conditions: any = {};
    if (laboratoryId) conditions.laboratoryId = laboratoryId;
    if (roomId) conditions.roomId = roomId;
    const rawSchedules: any[] = await Schedule.find(conditions)
      .populate('laboratoryId', 'name location')
      .populate('roomId', 'name location metadata')
      .lean();
    const schedules: ScheduleDTO[] = rawSchedules.map(transformToScheduleDTO).filter(s => s.id && s.subjectName);
    return NextResponse.json(schedules);
  } catch (error) {
    console.error('Fetch schedules error:', error);
    return NextResponse.json({ error: 'Failed to fetch schedules' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: Partial<IScheduleEvent> = await request.json();
    // TODO: Auth check + check for slot conflicts (e.g., find existing?)
    const newSchedule = new Schedule(body);
    const savedSchedule = await newSchedule.save();
    const populatedSchedule = await Schedule.findById(savedSchedule._id)
      .populate('laboratoryId', 'name location')
      .populate('roomId', 'name location metadata');
    const scheduleDTO = transformToScheduleDTO(populatedSchedule);
    return NextResponse.json(scheduleDTO, { status: 201 });
  } catch (error: any) {
    console.error('Create schedule error:', error);
    if (error.name === 'ValidationError') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create schedule' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Schedule ID required' }, { status: 400 });
    }
    const body: Partial<IScheduleEvent> = await request.json();
    // TODO: Auth check
    const updatedSchedule = await Schedule.findByIdAndUpdate(id, body, { 
      new: true, 
      runValidators: true 
    })
      .populate('laboratoryId', 'name location')
      .populate('roomId', 'name location metadata');
    if (!updatedSchedule) {
      return NextResponse.json({ error: 'Schedule not found' }, { status: 404 });
    }
    const scheduleDTO = transformToScheduleDTO(updatedSchedule);
    return NextResponse.json(scheduleDTO);
  } catch (error: any) {
    console.error('Update schedule error:', error);
    if (error.name === 'ValidationError') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to update schedule' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const roomId = searchParams.get('roomId');
    if (id) {
      const deletedSchedule = await Schedule.findByIdAndDelete(id);
      if (!deletedSchedule) {
        return NextResponse.json({ error: 'Schedule not found' }, { status: 404 });
      }
      return NextResponse.json({ message: 'Schedule deleted successfully' });
    } else if (roomId) {
      const result = await Schedule.deleteMany({ roomId });
      return NextResponse.json({ message: `Cleared ${result.deletedCount} events` });
    } else {
      return NextResponse.json({ error: 'Schedule ID or Room ID required' }, { status: 400 });
    }
  } catch (error) {
    console.error('Delete schedule error:', error);
    return NextResponse.json({ error: 'Failed to delete schedule' }, { status: 500 });
  }
}
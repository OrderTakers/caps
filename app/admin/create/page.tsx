"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useCallback } from "react";
import { Toaster, toast } from "sonner";
import { Plus, Edit, Trash2, Building2, Microscope } from "lucide-react";
import { useAuthStore } from "@/lib/stores";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { AddFacilityDialog } from "@/components/public/AddFacilityDialog";
import { Badge } from "@/components/ui/badge";

// Simplified interfaces
interface Laboratory { id: string; name: string; location?: string; }
interface Room { id: string; name: string; location?: string; laboratoryId?: string; }
interface Faculty { id: string; name: string; email?: string; }
interface ScheduleEvent {
  id: string;
  subjectName: string;
  yearSection: string;
  teacher?: string;
  laboratoryId: string;
  roomId: string;
  day: string;
  time: string; // e.g., "08:30" (24-hour format)
  duration: number; // in minutes, default 60
  timeSlot?: string;
}

interface NewLaboratory {
  labType: "Fish Capture Lab" | "Aquaculture Lab" | "Fish Processing Lab" | "General Lab";
  location: string;
}

interface NewRoom {
  laboratoryId: string;
  roomNumber: string;
  building: string;
  floor: string;
  capacity: string;
  location: string;
}

const days = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;

// Mock data fallbacks
const mockFaculty: Faculty[] = [
  { id: "mock1", name: "Dr. Finley Fish", email: "finley@chmsu.edu" },
  { id: "mock2", name: "Prof. Aqua Lee", email: "aqua@chmsu.edu" },
  { id: "mock3", name: "Ms. Coral Reef", email: "coral@chmsu.edu" },
];

const mockLaboratories: Laboratory[] = [
  { id: "507f1f77bcf86cd799439011", name: "Fish Capture Lab", location: "Building A, Floor 1" },
  { id: "507f1f77bcf86cd799439012", name: "Aquaculture Lab", location: "Building B, Floor 2" },
  { id: "507f1f77bcf86cd799439013", name: "Fish Processing Lab", location: "Building C, Floor 1" },
];

const mockRooms: Room[] = [
  { id: "507f1f77bcf86cd799439014", name: "Room 101 - Building A, 1st Floor", location: "East Wing", laboratoryId: "507f1f77bcf86cd799439011" },
  { id: "507f1f77bcf86cd799439015", name: "Room 201 - Building B, 2nd Floor", location: "West Wing", laboratoryId: "507f1f77bcf86cd799439012" },
  { id: "507f1f77bcf86cd799439016", name: "Room 102 - Building C, 1st Floor", location: "North Wing", laboratoryId: "507f1f77bcf86cd799439013" },
];

// Data transformation utility
const transformData = <T extends { _id?: string | object; id?: string }>(data: T[]): T[] =>
  data.map(item => {
    const id = item.id || (typeof item._id === 'string' ? item._id : item._id?.toString()) || `temp-${Date.now()}`;
    const transformed = { ...item, id } as T;
    delete (transformed as any)._id;
    return transformed;
  }).filter((item): item is T & { id: string } => item.id !== undefined && item.id.length > 0);

// Validation utilities
const validateLaboratory = (lab: any): lab is Laboratory =>
  typeof lab.id === 'string' && lab.id.length > 0 && typeof lab.name === 'string' && lab.name.length > 0;

const validateRoom = (room: any): room is Room =>
  typeof room.id === 'string' && room.id.length > 0 && typeof room.name === 'string' && room.name.length > 0;

const validateFaculty = (faculty: any): faculty is Faculty =>
  typeof faculty.id === 'string' && faculty.id.length > 0 && typeof faculty.name === 'string' && faculty.name.length > 0;

const validateScheduleEvent = (event: any): event is ScheduleEvent =>
  typeof event.id === 'string' && event.id.length > 0 &&
  typeof event.subjectName === 'string' && event.subjectName.length > 0 &&
  typeof event.yearSection === 'string' && event.yearSection.length > 0 &&
  typeof event.day === 'string' && days.includes(event.day as any) &&
  typeof event.time === 'string' && /^\d{2}:\d{2}$/.test(event.time) &&
  typeof event.laboratoryId === 'string' && event.laboratoryId.length > 0 &&
  typeof event.roomId === 'string' && event.roomId.length > 0 &&
  typeof event.duration === 'number' && event.duration > 0;

// Generate unique key
const generateUniqueKey = (prefix: string, id?: string, index?: number): string =>
  id ? `${prefix}-${id}` : `${prefix}-temp-${index ?? Math.random().toString(36).substr(2, 9)}`;

// Helper function to calculate duration from start and end time
const calculateDuration = (startTime: string, endTime: string): number => {
  const [startHours, startMinutes] = startTime.split(':').map(Number);
  const [endHours, endMinutes] = endTime.split(':').map(Number);
  
  const startTotalMinutes = startHours * 60 + startMinutes;
  const endTotalMinutes = endHours * 60 + endMinutes;
  
  return endTotalMinutes - startTotalMinutes;
};

// Helper function to get end time from start time and duration
const getEndTime = (startTime: string, duration: number): string => {
  const [hours, minutes] = startTime.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes + duration;
  
  const endHours = Math.floor(totalMinutes / 60);
  const endMinutes = totalMinutes % 60;
  
  return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
};

// Helper function to generate time options in 15-minute increments from 7:00 AM to 5:00 PM
const generateTimeOptions = (startHour: number, endHour: number, interval: number = 15): string[] => {
  const times: string[] = [];
  for (let hour = startHour; hour <= endHour; hour++) {
    for (let minute = 0; minute < 60; minute += interval) {
      if (hour === endHour && minute > 0) continue;
      const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      times.push(time);
    }
  }
  return times;
};

// Helper function to format time for display
const formatDisplayTime = (time: string): string => {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date(0, 0, 0, hours, minutes);
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
};

export default function ScheduleMaker({ pageTitle = "Schedule Maker - CHMSU Fisheries System" }: { pageTitle?: string }) {
  const { user } = useAuthStore();
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [allRooms, setAllRooms] = useState<Room[]>([]);
  const [filteredRooms, setFilteredRooms] = useState<Room[]>([]);
  const [facultyUsers, setFacultyUsers] = useState<Faculty[]>([]);
  const [selectedLaboratory, setSelectedLaboratory] = useState<Laboratory | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [schedules, setSchedules] = useState<ScheduleEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isGlobalLoading, setIsGlobalLoading] = useState(true);
  const [newEvent, setNewEvent] = useState({
    subjectName: "",
    yearSection: "",
    teacher: "",
    day: "",
    time: "07:00",
    endTime: "08:00",
    laboratoryId: "",
    roomId: "",
  });
  const [newLaboratory, setNewLaboratory] = useState<NewLaboratory>({ labType: "Fish Capture Lab", location: "" });
  const [newRoom, setNewRoom] = useState<NewRoom>({ laboratoryId: "", roomNumber: "", building: "", floor: "", capacity: "", location: "" });
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isClearScheduleDialogOpen, setIsClearScheduleDialogOpen] = useState(false);
  const [isAddFacilityDialogOpen, setIsAddFacilityDialogOpen] = useState(false);
  const [facilityType, setFacilityType] = useState<"laboratory" | "room">("laboratory");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Data fetching functions with mock fallbacks
  const fetchLaboratories = useCallback(async (): Promise<Laboratory[]> => {
    try {
      const res = await fetch("/api/laboratories");
      if (!res.ok) {
        toast.warning("Failed to fetch laboratories - using mock data");
        return mockLaboratories;
      }
      const data = transformData(await res.json());
      const validData = data.filter(validateLaboratory);
      return validData.length > 0 ? validData : mockLaboratories;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load laboratories - using mock data");
      return mockLaboratories;
    }
  }, []);

  const fetchAllRooms = useCallback(async (): Promise<Room[]> => {
    try {
      const res = await fetch("/api/rooms");
      if (!res.ok) {
        toast.warning("Failed to fetch rooms - using mock data");
        return mockRooms;
      }
      const data = transformData(await res.json());
      const validData = data.filter(validateRoom);
      return validData.length > 0 ? validData : mockRooms;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load rooms - using mock data");
      return mockRooms;
    }
  }, []);

  const fetchFacultyUsers = useCallback(async (): Promise<Faculty[]> => {
    try {
      const res = await fetch("/api/users?role=faculty");
      if (!res.ok) return mockFaculty;
      let data = await res.json();
      data = data.filter((user: any) => user.role === "faculty");
      data = data.map((user: any) => ({
        ...user,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      }));
      const transformed = transformData(data);
      const valid = transformed.filter(validateFaculty);
      return valid.length > 0 ? valid : mockFaculty;
    } catch (err) {
      toast.warning("Failed to load faculty—using mock data");
      return mockFaculty;
    }
  }, []);

  const fetchSchedules = useCallback(async (labId: string, roomId: string): Promise<ScheduleEvent[]> => {
    try {
      const res = await fetch(`/api/schedules?laboratoryId=${labId}&roomId=${roomId}`);
      if (!res.ok) {
        toast.warning("Failed to fetch schedules - using empty list");
        return [];
      }
      const data = transformData(await res.json());
      return data.filter(validateScheduleEvent);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load schedules");
      return [];
    }
  }, []);

  // Initialization effect
  useEffect(() => {
    const init = async () => {
      setIsGlobalLoading(true);
      try {
        const [labs, rooms, faculty] = await Promise.all([fetchLaboratories(), fetchAllRooms(), fetchFacultyUsers()]);
        setLaboratories(labs);
        setAllRooms(rooms);
        setFacultyUsers(faculty);
        if (labs.length) setSelectedLaboratory(labs[0]);
      } catch (err) {
        toast.error("Failed to initialize data");
      } finally {
        setIsGlobalLoading(false);
      }
    };
    init();
  }, [fetchLaboratories, fetchAllRooms, fetchFacultyUsers]);

  // Room filtering effect
  useEffect(() => {
    if (selectedLaboratory?.id) {
      const labRooms = allRooms.filter(r => 
        (r.laboratoryId && r.laboratoryId === selectedLaboratory.id) || r.name.startsWith(selectedLaboratory.name)
      );
      setFilteredRooms(labRooms);
      if (labRooms.length && !selectedRoom) setSelectedRoom(labRooms[0]);
      else if (!labRooms.length) setSelectedRoom(null);
    } else {
      setFilteredRooms([]);
      setSelectedRoom(null);
    }
  }, [selectedLaboratory, allRooms]);

  // Schedules fetching effect
  useEffect(() => {
    if (selectedLaboratory?.id && selectedRoom?.id) {
      setIsLoading(true);
      fetchSchedules(selectedLaboratory.id, selectedRoom.id).then(s => {
        setSchedules(s);
        setIsLoading(false);
      });
    } else setSchedules([]);
  }, [selectedLaboratory, selectedRoom, fetchSchedules]);

  // Handler functions
  const handleAddLaboratory = async () => {
    setIsLoading(true);
    try {
      if (newLaboratory.location.length > 50) throw new Error("Location must be 50 characters or less");
      const payload = { name: newLaboratory.labType, location: newLaboratory.location?.trim() || undefined };
      const res = await fetch("/api/laboratories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error((await res.json()).error || res.statusText);
      const newLab = transformData([await res.json()])[0] as Laboratory;
      if (!validateLaboratory(newLab)) throw new Error("Invalid laboratory response");
      toast.success("Laboratory added successfully!");
      setNewLaboratory({ labType: "Fish Capture Lab", location: "" });
      setIsAddFacilityDialogOpen(false);
      const updatedLabs = await fetchLaboratories();
      setLaboratories(updatedLabs);
      setSelectedLaboratory(newLab);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add laboratory");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddRoom = async () => {
    setIsLoading(true);
    try {
      if (!newRoom.laboratoryId || !newRoom.roomNumber.trim() || !/^\d+$/.test(newRoom.roomNumber) ||
          !newRoom.building.trim() || !newRoom.floor.trim() || (newRoom.capacity && !/^\d+$/.test(newRoom.capacity)) ||
          (newRoom.location && newRoom.location.length > 50)) {
        throw new Error("Invalid room details");
      }
      const lab = laboratories.find(l => l.id === newRoom.laboratoryId);
      if (!lab) throw new Error("Laboratory not found");
      const floorNum = parseInt(newRoom.floor) || 1;
      const ordinal = (n: number) => { const s = ["th", "st", "nd", "rd"]; const v = n % 100; return s[(v - 20) % 10] || s[v] || s[0]; };
      const floorDisplay = newRoom.floor.includes('Floor') ? newRoom.floor : `${newRoom.floor}${ordinal(floorNum)} Floor`;
      const roomName = `${lab.name} - Room ${newRoom.roomNumber} - ${newRoom.building}, ${floorDisplay}`;
      const roomLocation = `${newRoom.building} Building, ${floorDisplay}${newRoom.location ? ` - ${newRoom.location}` : ''}`.trim();
      const payload = {
        name: roomName, laboratoryId: newRoom.laboratoryId, location: roomLocation,
        metadata: { roomNumber: newRoom.roomNumber, building: newRoom.building.trim(), floor: newRoom.floor.trim(), capacity: newRoom.capacity ? parseInt(newRoom.capacity) : undefined },
      };
      const res = await fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error((await res.json()).error || res.statusText);
      const newRoomEntity = transformData([await res.json()])[0] as Room;
      if (!validateRoom(newRoomEntity)) throw new Error("Invalid room response");
      toast.success("Room added successfully!");
      setNewRoom({ laboratoryId: "", roomNumber: "", building: "", floor: "", capacity: "", location: "" });
      setIsAddFacilityDialogOpen(false);
      const updatedRooms = await fetchAllRooms();
      setAllRooms(updatedRooms);
      if (selectedLaboratory?.id === newRoom.laboratoryId) setSelectedRoom(newRoomEntity);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add room");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddFacility = () => facilityType === "laboratory" ? handleAddLaboratory() : handleAddRoom();

  const handleSaveEvent = async () => {
    setIsLoading(true);
    try {
      const { subjectName, yearSection, day, time, endTime, laboratoryId, roomId, teacher } = newEvent;
      if (!subjectName.trim() || !yearSection.trim() || !day || !time || !endTime || !laboratoryId || !roomId) throw new Error("Missing required fields");
      if (!days.includes(day as any)) throw new Error("Invalid day selected");
      if (!/^\d{2}:\d{2}$/.test(time)) throw new Error("Invalid time format (use HH:mm)");
      if (!/^\d{2}:\d{2}$/.test(endTime)) throw new Error("Invalid end time format (use HH:mm)");
      if (teacher && !facultyUsers.find(f => f.id === teacher)) throw new Error("Invalid faculty selected");

      const [startHours, startMinutes] = time.split(':').map(Number);
      const [endHours, endMinutes] = endTime.split(':').map(Number);
      const startTimeInMinutes = startHours * 60 + startMinutes;
      const endTimeInMinutes = endHours * 60 + endMinutes;

      if (startTimeInMinutes < 7 * 60 || startTimeInMinutes > 17 * 60) throw new Error("Start time must be between 7:00 AM and 5:00 PM");
      if (endTimeInMinutes < 7 * 60 || endTimeInMinutes > 17 * 60) throw new Error("End time must be between 7:00 AM and 5:00 PM");

      const duration = calculateDuration(time, endTime);
      if (duration <= 0) throw new Error("End time must be after start time");

      const conflict = schedules.find(s =>
        s.roomId === roomId && s.day === day && s.id !== selectedEventId && (
          () => {
            const [hours, minutes] = s.time.split(':').map(Number);
            const sTimeInMinutes = hours * 60 + minutes;
            const sEndTime = sTimeInMinutes + s.duration;
            return (startTimeInMinutes >= sTimeInMinutes && startTimeInMinutes < sEndTime) ||
                   (endTimeInMinutes > sTimeInMinutes && endTimeInMinutes <= sEndTime) ||
                   (startTimeInMinutes <= sTimeInMinutes && endTimeInMinutes >= sEndTime);
          }
        )()
      );
      if (conflict) throw new Error(`Time ${time} on ${day} overlaps with an existing event`);

      const payload = {
        subjectName: subjectName.trim(),
        yearSection: yearSection.trim(),
        teacher: teacher || undefined,
        day,
        time,
        duration: duration,
        laboratoryId,
        roomId,
        timeSlot: `${time}-${endTime}`,
      };

      const method = selectedEventId ? "PUT" : "POST";
      const url = selectedEventId ? `/api/schedules?id=${selectedEventId}` : "/api/schedules";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error((await res.json()).error || res.statusText);
      const savedEvent = transformData([await res.json()])[0] as ScheduleEvent;
      if (!validateScheduleEvent(savedEvent)) throw new Error("Invalid event response");
      toast.success(selectedEventId ? "Event updated!" : "Event added!");
      setIsEditDialogOpen(false);
      setSelectedEventId(null);
      setNewEvent({ subjectName: "", yearSection: "", teacher: "", day: "", time: "07:00", endTime: "08:00", laboratoryId: "", roomId: "" });
      if (selectedLaboratory?.id && selectedRoom?.id) setSchedules(await fetchSchedules(selectedLaboratory.id, selectedRoom.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save event");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!selectedEventId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/schedules?id=${selectedEventId}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error || res.statusText);
      toast.success("Event deleted!");
      setIsDeleteDialogOpen(false);
      setSelectedEventId(null);
      if (selectedLaboratory?.id && selectedRoom?.id) setSchedules(await fetchSchedules(selectedLaboratory.id, selectedRoom.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete event");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearSchedule = async () => {
    if (!selectedRoom?.id) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/schedules?roomId=${selectedRoom.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error || res.statusText);
      toast.success("Schedule cleared!");
      setIsClearScheduleDialogOpen(false);
      if (selectedLaboratory?.id && selectedRoom?.id) setSchedules(await fetchSchedules(selectedLaboratory.id, selectedRoom.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to clear schedule");
    } finally {
      setIsLoading(false);
    }
  };

  const openEditDialog = useCallback((day: string, event?: ScheduleEvent) => {
    const endTime = event ? getEndTime(event.time, event.duration) : "08:00";
    
    setNewEvent({
      subjectName: event?.subjectName || "",
      yearSection: event?.yearSection || "",
      teacher: event?.teacher || (facultyUsers[0]?.id || ""),
      day: event?.day || day,
      time: event?.time || "07:00",
      endTime: endTime,
      laboratoryId: event?.laboratoryId || selectedLaboratory?.id || "",
      roomId: event?.roomId || selectedRoom?.id || "",
    });
    setSelectedEventId(event?.id || null);
    setIsEditDialogOpen(true);
  }, [selectedLaboratory, selectedRoom, facultyUsers]);

  const openDeleteDialog = (eventId: string) => {
    setSelectedEventId(eventId);
    setIsDeleteDialogOpen(true);
  };

  const formatTime = (time: string, duration: number) => {
    const [hours, minutes] = time.split(':').map(Number);
    const start = new Date(0, 0, 0, hours, minutes);
    const end = new Date(start.getTime() + duration * 60 * 1000);
    const format = (date: Date) => date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `${format(start)} - ${format(end)}`;
  };

  const LabSelectItem = ({ lab, index }: { lab: Laboratory; index: number }) => (
    <SelectItem key={generateUniqueKey('lab', lab.id, index)} value={lab.id}>
      <div className="flex items-center gap-2">
        <Microscope className="w-4 h-4 text-blue-500" />
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{lab.name}</span>
          {lab.location && <span className="text-xs text-muted-foreground">{lab.location}</span>}
        </div>
      </div>
    </SelectItem>
  );

  const RoomSelectItem = ({ room, index }: { room: Room; index: number }) => (
    <SelectItem key={generateUniqueKey('room', room.id, index)} value={room.id}>
      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-green-500" />
          {room.name}
        </div>
        {room.location && <span className="text-xs text-muted-foreground ml-6">{room.location}</span>}
      </div>
    </SelectItem>
  );

  const FacultySelectItem = ({ faculty, index }: { faculty: Faculty; index: number }) => (
    <SelectItem key={generateUniqueKey('faculty', faculty.id, index)} value={faculty.id}>
      {faculty.name}
    </SelectItem>
  );

  const timeOptions = generateTimeOptions(7, 17, 15);

  if (isGlobalLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto w-full">
          <Skeleton className="h-16 w-full bg-gray-100/50 rounded-lg mb-6" />
          <Skeleton className="h-24 w-full bg-gray-100/50 rounded-lg mb-4" />
          <Skeleton className="h-96 w-full bg-gray-100/50 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Toaster position="top-right" richColors />
      <header className="bg-card shadow-sm border-b border-border sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-4 gap-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 min-w-0">
              <Select value={selectedLaboratory?.id || ""} onValueChange={v => setSelectedLaboratory(laboratories.find(l => l.id === v) || null)} disabled={isLoading || !laboratories.length}>
                <SelectTrigger className="w-full sm:w-64 border-border focus-visible:ring-blue-500 shadow-sm">
                  <SelectValue placeholder="Select Laboratory" />
                </SelectTrigger>
                <SelectContent>
                  {!laboratories.length ? <SelectItem value="none" disabled>No laboratories available</SelectItem> : laboratories.map((lab, i) => <LabSelectItem key={i} lab={lab} index={i} />)}
                </SelectContent>
              </Select>
              <Select value={selectedRoom?.id || ""} onValueChange={v => setSelectedRoom(filteredRooms.find(r => r.id === v) || null)} disabled={isLoading || !filteredRooms.length}>
                <SelectTrigger className="w-full sm:w-64 border-border focus-visible:ring-blue-500 shadow-sm">
                  <SelectValue placeholder={selectedLaboratory ? `Select Room in ${selectedLaboratory.name}` : "Select Laboratory first"} />
                </SelectTrigger>
                <SelectContent>
                  {!filteredRooms.length ? <SelectItem value="none" disabled>{selectedLaboratory ? `No rooms in ${selectedLaboratory.name}` : "No laboratory selected"}</SelectItem> : filteredRooms.map((room, i) => <RoomSelectItem key={i} room={room} index={i} />)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-md transition-shadow" onClick={() => { setFacilityType("laboratory"); setIsAddFacilityDialogOpen(true); }} size="sm" disabled={isLoading}>
                <Plus className="mr-2 h-4 w-4" /> Add Facility
              </Button>
              <div className="text-right">
                <h1 className="text-xl font-bold text-foreground">{pageTitle}</h1>
                <p className="text-xs text-muted-foreground">
                  {user?.role || 'Admin'}
                  {selectedLaboratory && ` • ${selectedLaboratory.name}`}
                  {selectedRoom && ` • ${selectedRoom.name}`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="p-6 flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {selectedLaboratory && selectedRoom ? (
            <motion.div key="schedule" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
              <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <CardTitle className="text-2xl font-bold text-foreground flex items-center gap-3">📅 Schedule</CardTitle>
                      <p className="text-muted-foreground">
                        <span className="font-medium">{selectedLaboratory.name}</span> • <span className="font-medium">{selectedRoom.name}</span>
                        {selectedLaboratory.location && ` • ${selectedLaboratory.location}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Badge className="bg-blue-600 hover:bg-blue-700 text-white">{schedules.length} events • {filteredRooms.length} rooms</Badge>
                    </div>
                  </div>
                </CardHeader>
              </Card>
              <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-blue-50">
                          <TableHead className="w-32 text-foreground font-semibold py-4 text-left">Events</TableHead>
                          {days.map((day, i) => (
                            <TableHead key={generateUniqueKey('day', undefined, i)} className="text-center font-semibold py-4 text-foreground border-l border-border">
                              <div className="flex flex-col items-center">
                                <span className="text-sm font-bold uppercase tracking-wide text-foreground">{day}</span>
                                <span className="text-xs text-muted-foreground mt-1">{day === 'Mon' ? 'Monday' : day === 'Tue' ? 'Tuesday' : day === 'Wed' ? 'Wednesday' : day === 'Thu' ? 'Thursday' : 'Friday'}</span>
                              </div>
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow className={schedules.length % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-blue-50/50 hover:bg-blue-100/50 transition-colors"}>
                          <TableCell className="font-semibold text-foreground bg-card py-3 px-4 sticky left-0 z-10">
                            <div className="flex items-center gap-2"><span className="w-2 h-2 bg-blue-500 rounded-full" />Schedule</div>
                          </TableCell>
                          {days.map((day, di) => {
                            const dayEvents = schedules.filter(s => s.day === day).sort((a, b) => a.time.localeCompare(b.time));
                            return (
                              <TableCell key={generateUniqueKey('cell', undefined, di)} className="text-center py-3 px-2 border-l border-border group hover:bg-blue-100/50 transition-colors" onClick={() => !isLoading && openEditDialog(day)}>
                                {isLoading ? (
                                  <div className="flex flex-col items-center space-y-2 p-2 rounded-lg w-full h-full min-h-[200px]">
                                    <Skeleton className="h-16 w-full bg-gray-100/50 rounded-lg" />
                                    <Skeleton className="h-16 w-full bg-gray-100/50 rounded-lg" />
                                  </div>
                                ) : (
                                  <motion.div className="flex flex-col items-center space-y-2 p-2 rounded-lg w-full h-full bg-card hover:bg-blue-100 min-h-[200px]">
                                    {dayEvents.map((event, ei) => (
                                      <motion.div key={generateUniqueKey('event', event.id, ei)} className="flex flex-col items-center space-y-1 p-2 rounded-lg w-full bg-card border border-border">
                                        <div className="flex items-center gap-1">
                                          <span className="font-semibold text-sm text-foreground truncate max-w-[100px]">{event.subjectName}</span>
                                        </div>
                                        <span className="text-xs text-muted-foreground">{event.yearSection}</span>
                                        <span className="text-xs text-muted-foreground">{formatTime(event.time, event.duration)}</span>
                                        {event.teacher && <span className="text-xs text-muted-foreground truncate max-w-[100px]">{facultyUsers.find(f => f.id === event.teacher)?.name || 'Unknown'}</span>}
                                        <motion.div initial={{ opacity: 0 }} whileHover={{ opacity: 1 }} className="flex gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-all">
                                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-blue-100 rounded-full" onClick={e => { e.stopPropagation(); openEditDialog(day, event); }} disabled={isLoading}><Edit className="h-3 w-3 text-blue-600" /></Button>
                                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-red-100 rounded-full" onClick={e => { e.stopPropagation(); openDeleteDialog(event.id); }} disabled={isLoading}><Trash2 className="h-3 w-3 text-red-600" /></Button>
                                        </motion.div>
                                      </motion.div>
                                    ))}
                                    <motion.div whileHover={{ scale: 1.1, rotate: 8 }} className="flex items-center justify-center p-2"><Plus className="h-5 w-5 text-muted-foreground group-hover:text-blue-500" /></motion.div>
                                  </motion.div>
                                )}
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
                {schedules.length > 0 && (
                  <div className="px-6 py-4 bg-muted border-t border-border">
                    <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2"><Microscope className="w-4 h-4 text-blue-500" /><span className="text-muted-foreground">{selectedLaboratory.name}</span></div>
                        <div className="flex items-center gap-2"><Building2 className="w-4 h-4 text-green-500" /><span className="text-muted-foreground">{selectedRoom.name}</span></div>
                      </div>
                      <Button variant="destructive" size="sm" onClick={() => setIsClearScheduleDialogOpen(true)} disabled={isLoading || schedules.length === 0}>
                        <Trash2 className="mr-2 h-4 w-4" /> Clear Schedule
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
              {error && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-red-400 rounded-full animate-pulse" />
                    <div className="flex-1"><p className="text-sm font-medium text-red-800">Error</p><p className="text-sm text-red-700 mt-1">{error}</p></div>
                    <Button variant="ghost" size="sm" onClick={() => setError(null)} className="h-8 w-8 p-0 text-red-600 hover:text-red-800">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </Button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex justify-center items-center h-96 bg-card rounded-xl shadow-sm border border-dashed border-border">
              <div className="text-center p-8 max-w-md">
                <Microscope className="h-16 w-16 text-blue-500 mx-auto mb-6" />
                <h2 className="text-2xl font-bold text-foreground mb-2">Ready to Schedule?</h2>
                <p className="text-muted-foreground mb-6">{laboratories.length === 0 ? "Create a laboratory first!" : "Add rooms to your laboratory."}</p>
                <div className="space-y-2">
                  {!laboratories.length && <Button onClick={() => { setFacilityType("laboratory"); setIsAddFacilityDialogOpen(true); }} className="bg-blue-600 hover:bg-blue-700 text-white w-full mb-2" size="sm"><Plus className="mr-2 h-4 w-4" />Create First Laboratory</Button>}
                  {selectedLaboratory && !filteredRooms.length && <Button onClick={() => { setFacilityType("room"); setNewRoom({ ...newRoom, laboratoryId: selectedLaboratory.id }); setIsAddFacilityDialogOpen(true); }} variant="outline" className="border-border text-foreground hover:bg-gray-100 w-full" size="sm"><Plus className="mr-2 h-4 w-4" />Add First Room to {selectedLaboratory.name}</Button>}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <AddFacilityDialog
        open={isAddFacilityDialogOpen}
        onOpenChange={open => { setIsAddFacilityDialogOpen(open); if (!open) { setNewLaboratory({ labType: "Fish Capture Lab", location: "" }); setNewRoom({ laboratoryId: "", roomNumber: "", building: "", floor: "", capacity: "", location: "" }); setError(null); } }}
        facilityType={facilityType}
        setFacilityType={setFacilityType}
        newLaboratory={newLaboratory}
        setNewLaboratory={setNewLaboratory}
        newRoom={newRoom}
        setNewRoom={setNewRoom}
        laboratories={laboratories}
        isLoading={isLoading}
        onAddFacility={handleAddFacility}
        error={error}
        setError={setError}
        selectedLaboratory={selectedLaboratory}
      />

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-lg bg-background border-border shadow-sm max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-foreground text-xl">{selectedEventId ? "✏️ Edit Event" : "➕ Add New Event"}</DialogTitle>
            <DialogDescription className="text-muted-foreground">Schedule a teaching session between 7:00 AM and 5:00 PM. * required.</DialogDescription>
          </DialogHeader>
          {error && <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-50 border border-red-200 rounded-md p-3 mb-4"><p className="text-sm text-red-700">{error}</p></motion.div>}
          {newEvent.day && newEvent.time && newEvent.endTime && newEvent.roomId && schedules.some(s => 
            s.roomId === newEvent.roomId && s.day === newEvent.day && s.id !== selectedEventId && (
              () => {
                const [hours, minutes] = s.time.split(':').map(Number);
                const sTimeInMinutes = hours * 60 + minutes;
                const sEndTime = sTimeInMinutes + s.duration;
                const [newHours, newMinutes] = newEvent.time.split(':').map(Number);
                const newTimeInMinutes = newHours * 60 + newMinutes;
                const [newEndHours, newEndMinutes] = newEvent.endTime.split(':').map(Number);
                const newEndTimeInMinutes = newEndHours * 60 + newEndMinutes;
                return (newTimeInMinutes >= sTimeInMinutes && newTimeInMinutes < sEndTime) ||
                       (newEndTimeInMinutes > sTimeInMinutes && newEndTimeInMinutes <= sEndTime) ||
                       (newTimeInMinutes <= sTimeInMinutes && newEndTimeInMinutes >= sEndTime);
              }
            )()
          ) && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-yellow-50 border border-yellow-200 rounded-md p-3 mb-4">
              <p className="text-sm text-yellow-700">Warning: This time overlaps with an existing event on {newEvent.day}.</p>
            </motion.div>
          )}
          <div className="space-y-4">
            <div>
              <Label htmlFor="laboratory" className="text-foreground font-medium">Laboratory *</Label>
              <Select value={newEvent.laboratoryId} onValueChange={v => setNewEvent({ ...newEvent, laboratoryId: v, roomId: "" })} disabled={isLoading}>
                <SelectTrigger className="border-border focus-visible:ring-blue-500"><SelectValue placeholder="Select laboratory" /></SelectTrigger>
                <SelectContent>{!laboratories.length ? <SelectItem value="none" disabled>No laboratories</SelectItem> : laboratories.map((lab, i) => <LabSelectItem key={i} lab={lab} index={i} />)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="room" className="text-foreground font-medium">Room *</Label>
              <Select value={newEvent.roomId} onValueChange={v => setNewEvent({ ...newEvent, roomId: v })} disabled={isLoading || !newEvent.laboratoryId}>
                <SelectTrigger className="border-border focus-visible:ring-blue-500"><SelectValue placeholder={newEvent.laboratoryId ? "Select room" : "Select laboratory first"} /></SelectTrigger>
                <SelectContent>
                  {(() => {
                    const dialogLab = laboratories.find(l => l.id === newEvent.laboratoryId);
                    const dialogRooms = dialogLab ? allRooms.filter(r => (r.laboratoryId && r.laboratoryId === dialogLab.id) || r.name.startsWith(dialogLab.name)) : [];
                    return !dialogRooms.length ? <SelectItem value="none" disabled>{newEvent.laboratoryId ? "No rooms yet" : "Select laboratory first"}</SelectItem> : dialogRooms.map((room, i) => <RoomSelectItem key={i} room={room} index={i} />);
                  })()}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="subjectName" className="text-foreground font-medium">Subject Name *</Label>
              <Input id="subjectName" value={newEvent.subjectName} onChange={e => setNewEvent({ ...newEvent, subjectName: e.target.value })} placeholder="e.g., Fish Processing" className="border-border focus-visible:ring-blue-500" disabled={isLoading} maxLength={100} />
            </div>
            <div>
              <Label htmlFor="yearSection" className="text-foreground font-medium">Year and Section *</Label>
              <Input id="yearSection" value={newEvent.yearSection} onChange={e => setNewEvent({ ...newEvent, yearSection: e.target.value })} placeholder="e.g., 2nd Year Section A" className="border-border focus-visible:ring-blue-500" disabled={isLoading} maxLength={50} />
            </div>
            <div>
              <Label htmlFor="faculty" className="text-foreground font-medium">Faculty (Optional)</Label>
              <Select value={newEvent.teacher} onValueChange={v => setNewEvent({ ...newEvent, teacher: v === "no-faculty" ? "" : v })} disabled={isLoading}>
                <SelectTrigger className="border-border focus-visible:ring-blue-500"><SelectValue placeholder="Select faculty (optional)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="no-faculty">No faculty</SelectItem>
                  {!facultyUsers.length ? <SelectItem value="none" disabled>No faculty available</SelectItem> : facultyUsers.map((f, i) => <FacultySelectItem key={i} faculty={f} index={i} />)}
                </SelectContent>
              </Select>
              {newEvent.teacher && (
                <p className="text-xs text-muted-foreground mt-1">
                  Selected: {facultyUsers.find(f => f.id === newEvent.teacher)?.name} {facultyUsers.find(f => f.id === newEvent.teacher)?.email ? `(${facultyUsers.find(f => f.id === newEvent.teacher)?.email})` : ''}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="day" className="text-foreground font-medium">Day *</Label>
                <Select value={newEvent.day} onValueChange={v => setNewEvent({ ...newEvent, day: v })} disabled={isLoading}>
                  <SelectTrigger className="border-border focus-visible:ring-blue-500"><SelectValue placeholder="Select day" /></SelectTrigger>
                  <SelectContent>{days.map((d, i) => <SelectItem key={i} value={d}><div className="flex items-center gap-2 capitalize"><span className="w-2 h-2 bg-purple-500 rounded-full" />{d}</div></SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="time" className="text-foreground font-medium">Start Time * (7:00 AM - 5:00 PM)</Label>
                <Select
                  value={newEvent.time}
                  onValueChange={v => {
                    const newStartTime = v;
                    setNewEvent({ 
                      ...newEvent, 
                      time: newStartTime,
                      endTime: newStartTime ? getEndTime(newStartTime, 60) : newEvent.endTime
                    });
                  }}
                  disabled={isLoading}
                >
                  <SelectTrigger className="border-border focus-visible:ring-blue-500">
                    <SelectValue placeholder="Select start time" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64 overflow-y-auto">
                    {timeOptions.map((time, i) => (
                      <SelectItem key={i} value={time}>
                        {formatDisplayTime(time)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="endTime" className="text-foreground font-medium">End Time * (7:00 AM - 5:00 PM)</Label>
              <Select
                value={newEvent.endTime}
                onValueChange={v => setNewEvent({ ...newEvent, endTime: v })}
                disabled={isLoading || !newEvent.time}
              >
                <SelectTrigger className="border-border focus-visible:ring-blue-500">
                  <SelectValue placeholder="Select end time" />
                </SelectTrigger>
                <SelectContent className="max-h-64 overflow-y-auto">
                  {timeOptions
                    .filter(time => {
                      if (!newEvent.time) return false;
                      const [startHours, startMinutes] = newEvent.time.split(':').map(Number);
                      const [endHours, endMinutes] = time.split(':').map(Number);
                      const startTimeInMinutes = startHours * 60 + startMinutes;
                      const endTimeInMinutes = endHours * 60 + endMinutes;
                      return endTimeInMinutes > startTimeInMinutes;
                    })
                    .map((time, i) => (
                      <SelectItem key={i} value={time}>
                        {formatDisplayTime(time)}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {newEvent.time && newEvent.endTime && (
                <p className="text-xs text-muted-foreground mt-1">
                  Duration: {calculateDuration(newEvent.time, newEvent.endTime)} minutes
                  {calculateDuration(newEvent.time, newEvent.endTime) <= 0 && (
                    <span className="text-red-500 ml-2">(End time must be after start time)</span>
                  )}
                </p>
              )}
            </div>
          </div>
          <DialogFooter className="gap-2 pt-4">
            <DialogClose asChild><Button variant="outline" className="border-border text-foreground hover:bg-gray-100 flex-1" disabled={isLoading}>Cancel</Button></DialogClose>
            <Button 
              onClick={handleSaveEvent} 
              className="bg-green-600 hover:bg-green-700 text-white shadow-sm flex-1" 
              disabled={isLoading || !newEvent.subjectName.trim() || !newEvent.yearSection.trim() || !newEvent.day || !newEvent.time || !newEvent.endTime || !newEvent.laboratoryId || !newEvent.roomId || calculateDuration(newEvent.time, newEvent.endTime) <= 0}
            >
              {isLoading ? <Skeleton className="h-4 w-4 mr-2 bg-gray-100/50 rounded-full" /> : selectedEventId ? <Edit className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
              {isLoading ? "Saving..." : selectedEventId ? "Update Event" : "Add Event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md bg-background border-border shadow-sm">
          <DialogHeader>
            <DialogTitle className="text-foreground flex items-center gap-2 text-xl"><Trash2 className="h-5 w-5" />Delete Event?</DialogTitle>
            <DialogDescription className="text-muted-foreground">This cannot be undone.</DialogDescription>
          </DialogHeader>
          {error && <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-50 border border-red-200 rounded-md p-3 mb-4"><p className="text-sm text-red-700">{error}</p></motion.div>}
          <div className="space-y-4 text-center py-4">
            <div className="bg-red-50 rounded-lg p-4 border border-red-200"><p className="text-sm text-red-800 font-medium">Are you sure?</p><p className="text-sm text-red-700 mt-1">Event will be removed.</p></div>
          </div>
          <DialogFooter className="gap-2">
            <DialogClose asChild><Button variant="outline" className="border-border text-foreground hover:bg-gray-100 flex-1" disabled={isLoading}>{isLoading ? "Wait..." : "Keep Event"}</Button></DialogClose>
            <Button onClick={handleDeleteEvent} className="bg-red-600 hover:bg-red-700 text-white shadow-sm flex-1" disabled={isLoading}>
              {isLoading ? <Skeleton className="h-4 w-4 mr-2 bg-gray-100/50 rounded-full" /> : <Trash2 className="mr-2 h-4 w-4" />}
              {isLoading ? "Deleting..." : "Delete Event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isClearScheduleDialogOpen} onOpenChange={setIsClearScheduleDialogOpen}>
        <DialogContent className="sm:max-w-md bg-background border-border shadow-sm">
          <DialogHeader>
            <DialogTitle className="text-foreground flex items-center gap-2 text-xl"><Trash2 className="h-5 w-5" />Clear Schedule?</DialogTitle>
            <DialogDescription className="text-muted-foreground">This will delete all events in the current schedule. This cannot be undone.</DialogDescription>
          </DialogHeader>
          {error && <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-50 border border-red-200 rounded-md p-3 mb-4"><p className="text-sm text-red-700">{error}</p></motion.div>}
          <div className="space-y-4 text-center py-4">
            <div className="bg-red-50 rounded-lg p-4 border border-red-200"><p className="text-sm text-red-800 font-medium">Are you sure?</p><p className="text-sm text-red-700 mt-1">All events will be removed.</p></div>
          </div>
          <DialogFooter className="gap-2">
            <DialogClose asChild><Button variant="outline" className="border-border text-foreground hover:bg-gray-100 flex-1" disabled={isLoading}>{isLoading ? "Wait..." : "Cancel"}</Button></DialogClose>
            <Button onClick={handleClearSchedule} className="bg-red-600 hover:bg-red-700 text-white shadow-sm flex-1" disabled={isLoading}>
              {isLoading ? <Skeleton className="h-4 w-4 mr-2 bg-gray-100/50 rounded-full" /> : <Trash2 className="mr-2 h-4 w-4" />}
              {isLoading ? "Clearing..." : "Clear Schedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <footer className="bg-muted border-t border-border py-4 px-6 mt-auto">
        <div className="container mx-auto flex flex-col md:flex-row justify-between items-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Fisheries Lab Management System. All rights reserved.
          </p>
          <div className="flex items-center space-x-4 mt-2 md:mt-0">
            <span className="text-sm text-muted-foreground">Schedule Maker v1.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
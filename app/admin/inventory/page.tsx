"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/lib/stores";
import { useEffect, useState } from "react";
import { Plus, History, Trash2, Search, Filter, QrCode, Image, MoreHorizontal, Calendar as CalendarIcon, Edit, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { QRCodeCanvas } from "qrcode.react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { uploadImageToSupabase } from '@/lib/image-upload';

// Pagination components
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

// Define types
interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

interface ILaboratory {
  _id: string;
  name: string;
  location?: string;
}

interface IRoom {
  _id: string;
  name: string;
  laboratoryId: string;
  location?: string;
  metadata?: {
    roomNumber: string;
    building: string;
    floor: string;
    capacity?: number;
  };
}

interface RoomOption {
  value: string;
  label: string;
}

interface MaintenanceHistory {
  date: string;
  action: string;
  performedBy: string;
  notes?: string;
}

interface CalibrationHistory {
  date: string;
  performedBy: string;
  calibrator: string;
  notes?: string;
}

interface Specification {
  name: string;
  value: string;
  unit?: string;
}

interface InventoryItem {
  _id: string;
  itemId: string;
  name: string;
  description?: string;
  specifications: Specification[];
  condition: string;
  category: string;
  cost: number;
  yearPurchased: string;
  maintenanceNeeds: string;
  calibration: string;
  roomAssigned: string;
  calibrator: string;
  image?: string;
  maintenanceHistory: MaintenanceHistory[];
  calibrationHistory: CalibrationHistory[];
}

// Skeleton Components
const SkeletonTableRow = () => (
  <TableRow>
    <TableCell><div className="h-4 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-32 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-40 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-20 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-24 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-20 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-24 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-28 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell className="text-right">
      <div className="h-8 w-8 bg-muted rounded animate-pulse ml-auto"></div>
    </TableCell>
  </TableRow>
);

const SkeletonFilterCard = () => (
  <Card className="border-border bg-card">
    <CardHeader className="pb-3">
      <div className="h-6 w-32 bg-muted rounded animate-pulse"></div>
      <div className="h-4 w-48 bg-muted rounded animate-pulse mt-1"></div>
    </CardHeader>
    <CardContent>
      <div className="space-y-4">
        <div className="relative">
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 bg-muted rounded animate-pulse"></div>
          <div className="h-10 w-full bg-muted rounded animate-pulse pl-10"></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-20 bg-muted rounded animate-pulse"></div>
              <div className="h-10 w-full bg-muted rounded animate-pulse"></div>
            </div>
          ))}
        </div>
      </div>
    </CardContent>
  </Card>
);

const SkeletonHeader = () => (
  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
    <div className="space-y-2">
      <div className="h-8 w-64 bg-muted rounded animate-pulse"></div>
      <div className="h-4 w-48 bg-muted rounded animate-pulse"></div>
    </div>
    <div className="h-10 w-32 bg-muted rounded animate-pulse"></div>
  </div>
);

export default function InventoryPage() {
  const { user } = useAuthStore();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [filteredInventory, setFilteredInventory] = useState<InventoryItem[]>([]);
  const [facultyUsers, setFacultyUsers] = useState<User[]>([]);
  const [laboratories, setLaboratories] = useState<ILaboratory[]>([]);
  const [rooms, setRooms] = useState<IRoom[]>([]);
  const [roomOptions, setRoomOptions] = useState<RoomOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [labsLoading, setLabsLoading] = useState(true);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [newItem, setNewItem] = useState<Partial<InventoryItem>>({
    name: "",
    description: "",
    specifications: [],
    condition: "Good",
    category: "Equipment",
    cost: 0,
    yearPurchased: format(new Date(), "yyyy-MM-dd"),
    maintenanceNeeds: "No",
    calibration: "No",
    roomAssigned: "",
    calibrator: "",
    image: "",
  });
  const [newSpecification, setNewSpecification] = useState<Specification>({ name: "", value: "", unit: "" });
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<Partial<InventoryItem>>({});
  const [editSpecification, setEditSpecification] = useState<Specification>({ name: "", value: "", unit: "" });
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [qrDialogOpen, setQRDialogOpen] = useState(false);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [selectedImageItem, setSelectedImageItem] = useState<InventoryItem | null>(null);
  const [selectedQRItem, setSelectedQRItem] = useState<InventoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [maintenanceFilter, setMaintenanceFilter] = useState("all");
  const [calibrationFilter, setCalibrationFilter] = useState("all");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    fetchInventory();
    fetchFacultyUsers();
    fetchLaboratories();
    fetchRooms();
  }, []);

  useEffect(() => {
    let result = inventory;

    if (searchTerm) {
      result = result.filter(
        (item) =>
          item.itemId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (categoryFilter !== "all") {
      result = result.filter((item) => item.category === categoryFilter);
    }

    if (conditionFilter !== "all") {
      result = result.filter((item) => item.condition === conditionFilter);
    }

    if (maintenanceFilter !== "all") {
      result = result.filter((item) => item.maintenanceNeeds === maintenanceFilter);
    }

    if (calibrationFilter !== "all") {
      result = result.filter((item) => item.calibration === calibrationFilter);
    }

    setFilteredInventory(result);
    setCurrentPage(1);
  }, [inventory, searchTerm, categoryFilter, conditionFilter, maintenanceFilter, calibrationFilter]);

  useEffect(() => {
    if (laboratories.length > 0 && rooms.length > 0) {
      const options = rooms.map((room) => {
        const lab = laboratories.find((l) => l._id === room.laboratoryId);
        return {
          value: room.name,
          label: lab ? `${lab.name} - ${room.name}` : room.name,
        };
      });
      setRoomOptions(options);
    }
  }, [laboratories, rooms]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredInventory.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filteredInventory.slice(startIndex, endIndex);

  const parseLocalDate = (dateString: string): Date | undefined => {
    if (!dateString) return undefined;
    const [year, month, day] = dateString.split('-').map(Number);
    if (isNaN(year) || isNaN(month) || isNaN(day)) return undefined;
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() + 1 !== month || date.getDate() !== day) {
      return undefined;
    }
    return date;
  };

  const safeFormat = (dateString: string): string => {
    const date = parseLocalDate(dateString);
    return date ? format(date, "PPP") : "Invalid Date";
  };

  const getConditionBadge = (condition: string) => {
    switch (condition) {
      case "Good":
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Good</Badge>;
      case "Needs Repair":
        return <Badge className="bg-red-600 text-white hover:bg-red-700">Needs Repair</Badge>;
      case "Out of Stock":
        return <Badge className="bg-gray-500 text-white hover:bg-gray-600">Out of Stock</Badge>;
      case "Under Maintenance":
        return <Badge className="bg-yellow-600 text-white hover:bg-yellow-700">Under Maintenance</Badge>;
      default:
        return <Badge variant="outline">{condition}</Badge>;
    }
  };

  const getMaintenanceBadge = (needs: string) => {
    const variant = needs === "Yes" ? "destructive" : needs === "Scheduled" ? "secondary" : "default";
    return <Badge variant={variant}>{needs}</Badge>;
  };

  const getCalibrationBadge = (needs: string) => {
    const variant = needs === "Yes" ? "destructive" : needs === "Due Soon" ? "secondary" : "default";
    return <Badge variant={variant}>{needs}</Badge>;
  };

  const fetchInventory = async () => {
    try {
      const response = await fetch("/api/inventory", { cache: "no-store" });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch inventory: ${response.status} ${errorText}`);
      }
      const data = await response.json();
      const validatedData: InventoryItem[] = data.map((item: any) => ({
        _id: item._id || "",
        itemId: item.itemId || "",
        name: item.name || "",
        description: item.description || "",
        specifications: item.specifications || [],
        condition: item.condition || "Good",
        category: item.category || "Equipment",
        cost: item.cost || 0,
        yearPurchased: item.yearPurchased ? (parseLocalDate(item.yearPurchased) ? item.yearPurchased : format(new Date(), "yyyy-MM-dd")) : format(new Date(), "yyyy-MM-dd"),
        maintenanceNeeds: item.maintenanceNeeds || "No",
        calibration: item.calibration || "No",
        roomAssigned: item.roomAssigned || "",
        calibrator: item.calibrator || "",
        image: item.image || "",
        maintenanceHistory: item.maintenanceHistory || [],
        calibrationHistory: item.calibrationHistory || [],
      }));
      setInventory(validatedData);
      setFilteredInventory(validatedData);
    } catch (error: any) {
      console.error("Error fetching inventory:", error);
      setError(`Failed to load inventory: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchFacultyUsers = async () => {
    try {
      const response = await fetch("/api/users", { cache: "no-store" });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch users: ${response.status} ${errorText}`);
      }
      const data = await response.json();
      const facultyUsers = data.filter((u: any) => u.role === "faculty");
      const validatedUsers: User[] = facultyUsers.map((u: any) => ({
        _id: u._id || "",
        firstName: u.firstName || "",
        lastName: u.lastName || "",
        email: u.email || "",
        role: u.role || "faculty",
      }));
      setFacultyUsers(validatedUsers);
    } catch (error: any) {
      console.error("Error fetching faculty users:", error);
      setError(`Failed to load users: ${error.message}`);
    } finally {
      setUsersLoading(false);
    }
  };

  const fetchLaboratories = async () => {
    try {
      const response = await fetch("/api/laboratories", { cache: "no-store" });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch laboratories: ${response.status} ${errorText}`);
      }
      const data = await response.json();
      setLaboratories(data);
    } catch (error: any) {
      console.error("Error fetching laboratories:", error);
      setError(`Failed to load laboratories: ${error.message}`);
    } finally {
      setLabsLoading(false);
    }
  };

  const fetchRooms = async () => {
    try {
      const response = await fetch("/api/rooms", { cache: "no-store" });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch rooms: ${response.status} ${errorText}`);
      }
      const data = await response.json();
      setRooms(data);
    } catch (error: any) {
      console.error("Error fetching rooms:", error);
      setError(`Failed to load rooms: ${error.message}`);
    } finally {
      setRoomsLoading(false);
    }
  };

  const handleInputChange = (name: string, value: string | number) => {
    setNewItem((prev) => ({
      ...prev,
      [name]: name === "cost" 
        ? parseFloat(value as string) || 0 
        : value === "none" 
        ? "" 
        : value,
    }));
  };

  const handleEditInputChange = (name: string, value: string | number) => {
    setEditItem((prev) => ({
      ...prev,
      [name]: name === "cost" 
        ? parseFloat(value as string) || 0 
        : value === "none" 
        ? "" 
        : value,
    }));
  };

  const addSpecification = () => {
    if (newSpecification.name && newSpecification.value) {
      setNewItem(prev => ({
        ...prev,
        specifications: [...(prev.specifications || []), { ...newSpecification }]
      }));
      setNewSpecification({ name: "", value: "", unit: "" });
    }
  };

  const removeSpecification = (index: number) => {
    setNewItem(prev => ({
      ...prev,
      specifications: prev.specifications?.filter((_, i) => i !== index) || []
    }));
  };

  const addEditSpecification = () => {
    if (editSpecification.name && editSpecification.value) {
      setEditItem(prev => ({
        ...prev,
        specifications: [...(prev.specifications || []), { ...editSpecification }]
      }));
      setEditSpecification({ name: "", value: "", unit: "" });
    }
  };

  const removeEditSpecification = (index: number) => {
    setEditItem(prev => ({
      ...prev,
      specifications: prev.specifications?.filter((_, i) => i !== index) || []
    }));
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setNewItem(prev => ({ ...prev, image: "uploading..." }));

    const result = await uploadImageToSupabase(file);
    
    if (result.success && result.imageUrl) {
      setNewItem((prev) => ({
        ...prev,
        image: result.imageUrl,
      }));
      setSuccess("Image uploaded successfully!");
    } else {
      setError(result.error || "Failed to upload image");
      setNewItem(prev => ({ ...prev, image: "" }));
    }
  };

  const handleEditImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setEditItem(prev => ({ ...prev, image: "uploading..." }));

    const result = await uploadImageToSupabase(file);
    
    if (result.success && result.imageUrl) {
      setEditItem((prev) => ({
        ...prev,
        image: result.imageUrl,
      }));
      setSuccess("Image uploaded successfully!");
    } else {
      setError(result.error || "Failed to upload image");
      setEditItem(prev => ({ ...prev, image: editItem.image || "" }));
    }
  };

  const addItem = async () => {
    setError(null);
    setSuccess(null);

    if (!newItem.name?.trim()) {
      setError("Item name is required");
      return;
    }
    if (newItem.cost === undefined || newItem.cost < 0) {
      setError("Cost must be a non-negative number");
      return;
    }
    if (newItem.yearPurchased) {
      const parsedDate = new Date(newItem.yearPurchased as string);
      if (isNaN(parsedDate.getTime())) {
        setError("Invalid date format for purchase date");
        return;
      }
      const currentYear = new Date().getFullYear();
      if (parsedDate.getFullYear() < 1900 || parsedDate.getFullYear() > currentYear + 1) {
        setError("Purchase date must be between 1900 and current year +1");
        return;
      }
    }
    if (newItem.roomAssigned && newItem.roomAssigned.length > 50) {
      setError("Room assigned must be 50 characters or less");
      return;
    }
    if (newItem.image && newItem.image !== "uploading..." && 
        !newItem.image.startsWith("https://") && 
        !newItem.image.startsWith("data:image/")) {
      setError("Invalid image format");
      return;
    }

    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newItem),
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.error || `Failed to add item: ${response.status}`);
      }

      await fetchInventory();
      setNewItem({
        name: "",
        description: "",
        specifications: [],
        condition: "Good",
        category: "Equipment",
        cost: 0,
        yearPurchased: format(new Date(), "yyyy-MM-dd"),
        maintenanceNeeds: "No",
        calibration: "No",
        roomAssigned: "",
        calibrator: "",
        image: "",
      });
      setNewSpecification({ name: "", value: "", unit: "" });
      setSuccess("Item added successfully!");
      setIsDialogOpen(false);
    } catch (error: any) {
      console.error("Error adding item:", error);
      setError(error.message || "Failed to add item");
    }
  };

  const editItemFunc = async () => {
    setError(null);
    setSuccess(null);

    if (!editItem.name?.trim()) {
      setError("Item name is required");
      return;
    }
    if (editItem.cost === undefined || editItem.cost < 0) {
      setError("Cost must be a non-negative number");
      return;
    }
    if (editItem.yearPurchased) {
      const parsedDate = new Date(editItem.yearPurchased as string);
      if (isNaN(parsedDate.getTime())) {
        setError("Invalid date format for purchase date");
        return;
      }
      const currentYear = new Date().getFullYear();
      if (parsedDate.getFullYear() < 1900 || parsedDate.getFullYear() > currentYear + 1) {
        setError("Purchase date must be between 1900 and current year +1");
        return;
      }
    }
    if (editItem.roomAssigned && editItem.roomAssigned.length > 50) {
      setError("Room assigned must be 50 characters or less");
      return;
    }
    if (editItem.image && editItem.image !== "uploading..." && 
        !editItem.image.startsWith("https://") && 
        !editItem.image.startsWith("data:image/")) {
      setError("Invalid image format");
      return;
    }

    try {
      const itemId = editItem._id as string;
      const response = await fetch(`/api/inventory/${itemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editItem),
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.error || `Failed to update item: ${response.status}`);
      }

      await fetchInventory();
      setEditItem({});
      setEditSpecification({ name: "", value: "", unit: "" });
      setSuccess("Item updated successfully!");
      setIsEditDialogOpen(false);
    } catch (error: any) {
      console.error("Error updating item:", error);
      setError(error.message || "Failed to update item");
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) {
      return;
    }

    try {
      const response = await fetch(`/api/inventory/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to delete item: ${response.status}`);
      }

      await fetchInventory();
      setSuccess("Item deleted successfully!");
    } catch (error: any) {
      console.error("Error deleting item:", error);
      setError(error.message || "Failed to delete item");
    }
  };

  const openEditDialog = (item: InventoryItem) => {
    setEditItem({
      ...item,
      yearPurchased: item.yearPurchased.split('T')[0],
    });
    setEditSpecification({ name: "", value: "", unit: "" });
    setIsEditDialogOpen(true);
  };

  const viewHistory = (item: InventoryItem) => {
    setSelectedItem(item);
    setHistoryDialogOpen(true);
  };

  const viewQRCode = (item: InventoryItem) => {
    setSelectedQRItem(item);
    setQRDialogOpen(true);
  };

  const viewImage = (item: InventoryItem) => {
    setSelectedImageItem(item);
    setImageDialogOpen(true);
  };

  const printQRCode = () => {
    if (!selectedQRItem) return;
    const qrCanvas = document.getElementById("qrCode") as HTMLCanvasElement;
    if (!qrCanvas) {
      setError("QR code not found");
      return;
    }
    const qrDataUrl = qrCanvas.toDataURL("image/png");
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setError("Failed to open print window");
      return;
    }
    printWindow.document.write(`
      <html>
        <head>
          <title>QR Code for ${selectedQRItem.name}</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 20px; }
            img { max-width: 200px; margin: 10px; }
            .qr-container { margin-top: 20px; }
          </style>
        </head>
        <body>
          <h2>${selectedQRItem.name}</h2>
          <p>Item ID: ${selectedQRItem.itemId}</p>
          <p>Category: ${selectedQRItem.category}</p>
          <p>Purchase Date: ${safeFormat(selectedQRItem.yearPurchased)}</p>
          ${selectedQRItem.image && (selectedQRItem.image.startsWith("https://") || selectedQRItem.image.startsWith("data:image/")) ? `<img src="${selectedQRItem.image}" alt="${selectedQRItem.name}" />` : ""}
          <div class="qr-container">
            <img src="${qrDataUrl}" alt="QR Code" />
          </div>
          <script>
            window.onload = () => window.print();
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const getFacultyName = (email: string) => {
    const faculty = facultyUsers.find((f) => f.email === email);
    return faculty ? `${faculty.firstName} ${faculty.lastName}` : "Not Assigned";
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const renderPaginationItems = () => {
    const items = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        items.push(
          <PaginationItem key={i}>
            <PaginationLink
              onClick={(e) => {
                e.preventDefault();
                handlePageChange(i);
              }}
              isActive={currentPage === i}
            >
              {i}
            </PaginationLink>
          </PaginationItem>
        );
      }
    } else {
      let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
      let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

      if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }

      if (startPage > 1) {
        items.push(
          <PaginationItem key={1}>
            <PaginationLink
              onClick={(e) => {
                e.preventDefault();
                handlePageChange(1);
              }}
            >
              1
            </PaginationLink>
          </PaginationItem>
        );
        if (startPage > 2) {
          items.push(
            <PaginationItem key="ellipsis1">
              <PaginationEllipsis />
            </PaginationItem>
          );
        }
      }

      for (let i = startPage; i <= endPage; i++) {
        items.push(
          <PaginationItem key={i}>
            <PaginationLink
              onClick={(e) => {
                e.preventDefault();
                handlePageChange(i);
              }}
              isActive={currentPage === i}
            >
              {i}
            </PaginationLink>
          </PaginationItem>
        );
      }

      if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
          items.push(
            <PaginationItem key="ellipsis2">
              <PaginationEllipsis />
            </PaginationItem>
          );
        }
        items.push(
          <PaginationItem key={totalPages}>
            <PaginationLink
              onClick={(e) => {
                e.preventDefault();
                handlePageChange(totalPages);
              }}
            >
              {totalPages}
            </PaginationLink>
          </PaginationItem>
        );
      }
    }

    return items;
  };

  if (loading || usersLoading || labsLoading || roomsLoading) {
    return (
      <div className="space-y-6 min-h-full p-6">
        {/* Header Skeleton */}
        <SkeletonHeader />

        {/* Filter Card Skeleton */}
        <SkeletonFilterCard />

        {/* Inventory Table Skeleton */}
        <Card className="border-border bg-card">
          <CardHeader>
            <div className="h-6 w-40 bg-muted rounded animate-pulse"></div>
            <div className="h-4 w-32 bg-muted rounded animate-pulse"></div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-50">
                    {[...Array(12)].map((_, i) => (
                      <TableHead key={i}>
                        <div className="h-4 w-20 bg-muted rounded animate-pulse"></div>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...Array(5)].map((_, i) => (
                    <SkeletonTableRow key={i} />
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 min-h-full p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Inventory Management</h1>
          <p className="text-muted-foreground">Monitor and manage laboratory inventory items</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[800px] bg-background border border-border max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-foreground">Add New Item</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Fill in the details for the new inventory item.
              </DialogDescription>
            </DialogHeader>
            {error && <p className="text-destructive text-sm mb-4">{error}</p>}
            {success && <p className="text-green-600 text-sm mb-4">{success}</p>}
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium text-foreground">
                    Item Name *
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    value={newItem.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    placeholder="Enter item name"
                    className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cost" className="text-sm font-medium text-foreground">
                    Cost (₱) *
                  </Label>
                  <Input
                    id="cost"
                    name="cost"
                    type="number"
                    value={newItem.cost}
                    onChange={(e) => handleInputChange("cost", e.target.value)}
                    placeholder="Enter cost"
                    step="0.01"
                    min="0"
                    className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="yearPurchased" className="text-sm font-medium text-foreground">
                    Purchase Date
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full justify-start text-left font-normal border-border hover:bg-muted transition-colors",
                          !newItem.yearPurchased && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {newItem.yearPurchased ? safeFormat(newItem.yearPurchased as string) : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        captionLayout="dropdown"
                        fromYear={2000}
                        toYear={new Date().getFullYear() + 1}
                        selected={newItem.yearPurchased ? parseLocalDate(newItem.yearPurchased as string) : undefined}
                        onSelect={(date) => {
                          if (!date) {
                            handleInputChange("yearPurchased", "");
                            return;
                          }
                          const year = date.getFullYear();
                          const month = String(date.getMonth() + 1).padStart(2, "0");
                          const day = String(date.getDate()).padStart(2, "0");
                          handleInputChange("yearPurchased", `${year}-${month}-${day}`);
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="condition" className="text-sm font-medium text-foreground">
                    Condition
                  </Label>
                  <Select value={newItem.condition} onValueChange={(value) => handleInputChange("condition", value)}>
                    <SelectTrigger className="border-border focus:ring-ring hover:bg-muted focus:ring-blue-500 transition-colors">
                      <SelectValue placeholder="Select condition" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Good">Good</SelectItem>
                      <SelectItem value="Needs Repair">Needs Repair</SelectItem>
                      <SelectItem value="Out of Stock">Out of Stock</SelectItem>
                      <SelectItem value="Under Maintenance">Under Maintenance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maintenanceNeeds" className="text-sm font-medium text-foreground">
                    Maintenance Needed
                  </Label>
                  <Select value={newItem.maintenanceNeeds} onValueChange={(value) => handleInputChange("maintenanceNeeds", value)}>
                    <SelectTrigger className="border-border focus:ring-ring hover:bg-muted focus:ring-blue-500 transition-colors">
                      <SelectValue placeholder="Select maintenance needs" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="No">No</SelectItem>
                      <SelectItem value="Yes">Yes</SelectItem>
                      <SelectItem value="Scheduled">Scheduled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="calibration" className="text-sm font-medium text-foreground">
                    Calibration Needed
                  </Label>
                  <Select value={newItem.calibration} onValueChange={(value) => handleInputChange("calibration", value)}>
                    <SelectTrigger className="border-border focus:ring-ring hover:bg-muted focus:ring-blue-500 transition-colors">
                      <SelectValue placeholder="Select calibration needs" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="No">No</SelectItem>
                      <SelectItem value="Yes">Yes</SelectItem>
                      <SelectItem value="Due Soon">Due Soon</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category" className="text-sm font-medium text-foreground">
                    Category
                  </Label>
                  <Select value={newItem.category} onValueChange={(value) => handleInputChange("category", value)}>
                    <SelectTrigger className="border-border focus:ring-ring hover:bg-muted focus:ring-blue-500 transition-colors">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Equipment">Equipment</SelectItem>
                      <SelectItem value="Consumable">Consumable</SelectItem>
                      <SelectItem value="Materials">Materials</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="roomAssigned" className="text-sm font-medium text-foreground">
                    Room Assigned
                  </Label>
                  <Select value={newItem.roomAssigned || "none"} onValueChange={(value) => handleInputChange("roomAssigned", value)}>
                    <SelectTrigger className="border-border focus:ring-ring hover:bg-muted focus:ring-blue-500 transition-colors">
                      <SelectValue placeholder="Select a room" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {roomOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-medium text-foreground">
                  Description
                </Label>
                <Textarea
                  id="description"
                  name="description"
                  value={newItem.description || ""}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  placeholder="Enter item description"
                  className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500 min-h-[80px] transition-colors"
                  rows={3}
                />
              </div>

              {/* Specifications */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-foreground">Specifications</Label>
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-4">
                    <Input
                      placeholder="Specification name"
                      value={newSpecification.name}
                      onChange={(e) => setNewSpecification(prev => ({ ...prev, name: e.target.value }))}
                      className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-4">
                    <Input
                      placeholder="Value"
                      value={newSpecification.value}
                      onChange={(e) => setNewSpecification(prev => ({ ...prev, value: e.target.value }))}
                      className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-3">
                    <Input
                      placeholder="Unit (optional)"
                      value={newSpecification.unit}
                      onChange={(e) => setNewSpecification(prev => ({ ...prev, unit: e.target.value }))}
                      className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-1">
                    <Button
                      type="button"
                      onClick={addSpecification}
                      disabled={!newSpecification.name || !newSpecification.value}
                      className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                {/* Specifications List */}
                {newItem.specifications && newItem.specifications.length > 0 && (
                  <div className="space-y-2 mt-2">
                    {newItem.specifications.map((spec, index) => (
                      <div key={index} className="flex items-center gap-2 p-2 border border-border rounded-md">
                        <div className="flex-1 grid grid-cols-12 gap-2">
                          <div className="col-span-4">
                            <span className="text-sm font-medium text-foreground">{spec.name}</span>
                          </div>
                          <div className="col-span-4">
                            <span className="text-sm text-foreground">{spec.value}</span>
                          </div>
                          <div className="col-span-3">
                            <span className="text-sm text-muted-foreground">{spec.unit || "-"}</span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeSpecification(index)}
                          className="text-destructive hover:text-destructive hover:bg-red-50"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="image" className="text-sm font-medium text-foreground">
                    Item Image (JPEG/PNG, max 5MB)
                  </Label>
                  <Input
                    id="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                  />
                  {newItem.image === "uploading..." ? (
                    <div className="mt-2 h-20 w-20 flex items-center justify-center bg-gray-100 rounded-md">
                      <p className="text-sm text-muted-foreground">Uploading...</p>
                    </div>
                  ) : newItem.image && (newItem.image.startsWith("https://") || newItem.image.startsWith("data:image/")) ? (
                    <img
                      src={newItem.image}
                      alt="Preview"
                      className="mt-2 h-20 w-20 object-cover rounded-md border hover:border-ring transition-colors"
                    />
                  ) : newItem.image ? (
                    <p className="text-destructive text-sm">Invalid image format</p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="calibrator" className="text-sm font-medium text-foreground">
                    Assigned Calibrator (Faculty Only)
                  </Label>
                  <Select value={newItem.calibrator || "none"} onValueChange={(value) => handleInputChange("calibrator", value)}>
                    <SelectTrigger className="border-border focus:ring-ring hover:bg-muted focus:ring-blue-500 transition-colors">
                      <SelectValue placeholder="Select a faculty member" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {usersLoading ? (
                        <SelectItem value="loading" disabled>
                          Loading faculty...
                        </SelectItem>
                      ) : (
                        facultyUsers.map((faculty) => (
                          <SelectItem key={faculty._id} value={faculty.email}>
                            {`${faculty.firstName} ${faculty.lastName} (${faculty.email})`}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={addItem}
                  disabled={!newItem.name?.trim() || newItem.cost === undefined || newItem.cost < 0 || newItem.image === "uploading..."}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Item
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg text-foreground flex items-center gap-2">
            <Filter className="h-5 w-5 text-blue-600" />
            Filters & Search
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Quickly find inventory items using search and filters
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by item ID, name, or description..."
                className="pl-10 pr-4 py-2 border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500 h-11"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Filter Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-2">
                <Label htmlFor="category-filter" className="text-sm font-medium text-foreground flex items-center gap-1">
                  <span>Category</span>
                </Label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger 
                    id="category-filter"
                    className="w-full border-border hover:bg-muted focus:ring-blue-500 transition-colors h-10"
                  >
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="Equipment">Equipment</SelectItem>
                    <SelectItem value="Consumable">Consumable</SelectItem>
                    <SelectItem value="Materials">Materials</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="condition-filter" className="text-sm font-medium text-foreground flex items-center gap-1">
                  <span>Condition</span>
                </Label>
                <Select value={conditionFilter} onValueChange={setConditionFilter}>
                  <SelectTrigger 
                    id="condition-filter"
                    className="w-full border-border hover:bg-muted focus:ring-blue-500 transition-colors h-10"
                  >
                    <SelectValue placeholder="All Conditions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Conditions</SelectItem>
                    <SelectItem value="Good">Good</SelectItem>
                    <SelectItem value="Needs Repair">Needs Repair</SelectItem>
                    <SelectItem value="Out of Stock">Out of Stock</SelectItem>
                    <SelectItem value="Under Maintenance">Under Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maintenance-filter" className="text-sm font-medium text-foreground flex items-center gap-1">
                  <span>Maintenance</span>
                </Label>
                <Select value={maintenanceFilter} onValueChange={setMaintenanceFilter}>
                  <SelectTrigger 
                    id="maintenance-filter"
                    className="w-full border-border hover:bg-muted focus:ring-blue-500 transition-colors h-10"
                  >
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="Yes">Needed</SelectItem>
                    <SelectItem value="No">Not Needed</SelectItem>
                    <SelectItem value="Scheduled">Scheduled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="calibration-filter" className="text-sm font-medium text-foreground flex items-center gap-1">
                  <span>Calibration</span>
                </Label>
                <Select value={calibrationFilter} onValueChange={setCalibrationFilter}>
                  <SelectTrigger 
                    id="calibration-filter"
                    className="w-full border-border hover:bg-muted focus:ring-blue-500 transition-colors h-10"
                  >
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="Yes">Needed</SelectItem>
                    <SelectItem value="No">Not Needed</SelectItem>
                    <SelectItem value="Due Soon">Due Soon</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Active Filters & Clear Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-foreground">Active filters:</span>
                {searchTerm && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    Search: "{searchTerm}"
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => setSearchTerm("")}
                    />
                  </Badge>
                )}
                {categoryFilter !== "all" && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    Category: {categoryFilter}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => setCategoryFilter("all")}
                    />
                  </Badge>
                )}
                {conditionFilter !== "all" && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    Condition: {conditionFilter}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => setConditionFilter("all")}
                    />
                  </Badge>
                )}
                {maintenanceFilter !== "all" && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    Maintenance: {maintenanceFilter}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => setMaintenanceFilter("all")}
                    />
                  </Badge>
                )}
                {calibrationFilter !== "all" && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    Calibration: {calibrationFilter}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => setCalibrationFilter("all")}
                    />
                  </Badge>
                )}
                {(searchTerm || categoryFilter !== "all" || conditionFilter !== "all" || maintenanceFilter !== "all" || calibrationFilter !== "all") ? null : (
                  <span className="text-sm text-muted-foreground">No active filters</span>
                )}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setCategoryFilter("all");
                  setConditionFilter("all");
                  setMaintenanceFilter("all");
                  setCalibrationFilter("all");
                }}
                className="flex items-center gap-2 h-9"
                disabled={!searchTerm && categoryFilter === "all" && conditionFilter === "all" && maintenanceFilter === "all" && calibrationFilter === "all"}
              >
                <Trash2 className="h-4 w-4" />
                Clear All
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 bg-red-100 border border-red-300 text-red-700 rounded-md">
          {error}
          <button onClick={() => setError(null)} className="float-right font-bold">×</button>
        </div>
      )}
      {success && (
        <div className="p-3 bg-green-100 border border-green-300 text-green-700 rounded-md">
          {success}
          <button onClick={() => setSuccess(null)} className="float-right font-bold">×</button>
        </div>
      )}

      {/* Inventory Table */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-foreground">Inventory Items</CardTitle>
          <CardDescription className="text-muted-foreground">
            {filteredInventory.length} item(s) found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-blue-50">
                  <TableHead className="text-foreground font-medium">ID</TableHead>
                  <TableHead className="text-foreground font-medium">Name</TableHead>
                  <TableHead className="text-foreground font-medium">Description</TableHead>
                  <TableHead className="text-foreground font-medium">Cost</TableHead>
                  <TableHead className="text-foreground font-medium">Purchase Date</TableHead>
                  <TableHead className="text-foreground font-medium">Condition</TableHead>
                  <TableHead className="text-foreground font-medium">Maintenance</TableHead>
                  <TableHead className="text-foreground font-medium">Calibration</TableHead>
                  <TableHead className="text-foreground font-medium">Category</TableHead>
                  <TableHead className="text-foreground font-medium">Room</TableHead>
                  <TableHead className="text-foreground font-medium">Calibrator</TableHead>
                  <TableHead className="text-right text-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={12} className="text-center py-8 text-muted-foreground">
                      No items found matching your criteria
                    </TableCell>
                  </TableRow>
                ) : (
                  currentItems.map((item: InventoryItem, index) => (
                    <TableRow
                      key={item._id}
                      className={index % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-blue-50/50 hover:bg-blue-100/50 transition-colors"}
                    >
                      <TableCell className="py-3 text-foreground font-mono">{item.itemId}</TableCell>
                      <TableCell className="py-3 text-foreground font-medium">{item.name}</TableCell>
                      <TableCell className="py-3 text-foreground max-w-xs truncate" title={item.description}>
                        {item.description || "No description"}
                      </TableCell>
                      <TableCell className="py-3 text-foreground">₱{item.cost.toFixed(2)}</TableCell>
                      <TableCell className="py-3 text-foreground">{safeFormat(item.yearPurchased)}</TableCell>
                      <TableCell className="py-3">{getConditionBadge(item.condition)}</TableCell>
                      <TableCell className="py-3">{getMaintenanceBadge(item.maintenanceNeeds)}</TableCell>
                      <TableCell className="py-3">{getCalibrationBadge(item.calibration)}</TableCell>
                      <TableCell className="py-3 text-foreground">{item.category}</TableCell>
                      <TableCell className="py-3 text-foreground">{item.roomAssigned || "Not Assigned"}</TableCell>
                      <TableCell className="py-3 text-foreground">{getFacultyName(item.calibrator)}</TableCell>
                      <TableCell className="py-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0 text-foreground hover:bg-blue-100">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => openEditDialog(item)}>
                              <Edit className="h-4 w-4 mr-2 text-yellow-600" />
                              Edit Item
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => viewHistory(item)}>
                              <History className="h-4 w-4 mr-2 text-indigo-600" />
                              View History
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => viewQRCode(item)}>
                              <QrCode className="h-4 w-4 mr-2 text-blue-600" />
                              View QR Code
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => viewImage(item)}
                              disabled={!item.image || (!item.image.startsWith("https://") && !item.image.startsWith("data:image/"))}
                            >
                              <Image className="h-4 w-4 mr-2 text-purple-600" />
                              View Image
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => deleteItem(item._id)}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete Item
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-2 py-4">
              <div className="flex-1 text-sm text-muted-foreground">
                Page {currentPage} of {totalPages}
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={(e) => {
                        e.preventDefault();
                        if (currentPage > 1) handlePageChange(currentPage - 1);
                      }}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                  {renderPaginationItems()}
                  <PaginationItem>
                    <PaginationNext 
                      onClick={(e) => {
                        e.preventDefault();
                        if (currentPage < totalPages) handlePageChange(currentPage + 1);
                      }}
                      className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[800px] bg-background border border-border max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-foreground">Edit Item</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Update the details for the inventory item.
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-destructive text-sm mb-4">{error}</p>}
          {success && <p className="text-green-600 text-sm mb-4">{success}</p>}
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name" className="text-sm font-medium text-foreground">
                  Item Name *
                </Label>
                <Input
                  id="edit-name"
                  name="name"
                  value={editItem.name || ""}
                  onChange={(e) => handleEditInputChange("name", e.target.value)}
                  placeholder="Enter item name"
                  className="border-border focus-visible:ring-blue-500"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-cost" className="text-sm font-medium text-foreground">
                  Cost (₱) *
                </Label>
                <Input
                  id="edit-cost"
                  name="cost"
                  type="number"
                  value={editItem.cost || 0}
                  onChange={(e) => handleEditInputChange("cost", e.target.value)}
                  placeholder="Enter cost"
                  step="0.01"
                  min="0"
                  className="border-border focus-visible:ring-blue-500"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-yearPurchased" className="text-sm font-medium text-foreground">
                  Purchase Date
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal border-border",
                        !editItem.yearPurchased && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {editItem.yearPurchased ? safeFormat(editItem.yearPurchased as string) : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      captionLayout="dropdown"
                      fromYear={2000}
                      toYear={new Date().getFullYear() + 1}
                      selected={editItem.yearPurchased ? parseLocalDate(editItem.yearPurchased as string) : undefined}
                      onSelect={(date) => {
                        if (!date) {
                          handleEditInputChange("yearPurchased", "");
                          return;
                        }
                        const year = date.getFullYear();
                        const month = String(date.getMonth() + 1).padStart(2, "0");
                        const day = String(date.getDate()).padStart(2, "0");
                        handleEditInputChange("yearPurchased", `${year}-${month}-${day}`);
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-condition" className="text-sm font-medium text-foreground">
                  Condition
                </Label>
                <Select value={editItem.condition || "Good"} onValueChange={(value) => handleEditInputChange("condition", value)}>
                  <SelectTrigger className="border-border focus:ring-blue-500">
                    <SelectValue placeholder="Select condition" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Good">Good</SelectItem>
                    <SelectItem value="Needs Repair">Needs Repair</SelectItem>
                    <SelectItem value="Out of Stock">Out of Stock</SelectItem>
                    <SelectItem value="Under Maintenance">Under Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-maintenanceNeeds" className="text-sm font-medium text-foreground">
                  Maintenance Needed
                </Label>
                <Select value={editItem.maintenanceNeeds || "No"} onValueChange={(value) => handleEditInputChange("maintenanceNeeds", value)}>
                  <SelectTrigger className="border-border focus:ring-blue-500">
                    <SelectValue placeholder="Select maintenance needs" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="No">No</SelectItem>
                    <SelectItem value="Yes">Yes</SelectItem>
                    <SelectItem value="Scheduled">Scheduled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-calibration" className="text-sm font-medium text-foreground">
                  Calibration Needed
                </Label>
                <Select value={editItem.calibration || "No"} onValueChange={(value) => handleEditInputChange("calibration", value)}>
                  <SelectTrigger className="border-border focus:ring-blue-500">
                    <SelectValue placeholder="Select calibration needs" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="No">No</SelectItem>
                    <SelectItem value="Yes">Yes</SelectItem>
                    <SelectItem value="Due Soon">Due Soon</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-category" className="text-sm font-medium text-foreground">
                  Category
                </Label>
                <Select value={editItem.category || "Equipment"} onValueChange={(value) => handleEditInputChange("category", value)}>
                  <SelectTrigger className="border-border focus:ring-blue-500">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Equipment">Equipment</SelectItem>
                    <SelectItem value="Consumable">Consumable</SelectItem>
                    <SelectItem value="Materials">Materials</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-roomAssigned" className="text-sm font-medium text-foreground">
                  Room Assigned
                </Label>
                <Select value={editItem.roomAssigned || "none"} onValueChange={(value) => handleEditInputChange("roomAssigned", value)}>
                  <SelectTrigger className="border-border focus:ring-blue-500">
                    <SelectValue placeholder="Select a room" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {roomOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="edit-description" className="text-sm font-medium text-foreground">
                Description
              </Label>
              <Textarea
                id="edit-description"
                name="description"
                value={editItem.description || ""}
                onChange={(e) => handleEditInputChange("description", e.target.value)}
                placeholder="Enter item description"
                className="border-border focus-visible:ring-blue-500 min-h-[80px]"
                rows={3}
              />
            </div>

            {/* Specifications */}
            <div className="space-y-3">
              <Label className="text-sm font-medium text-foreground">Specifications</Label>
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-4">
                  <Input
                    placeholder="Specification name"
                    value={editSpecification.name}
                    onChange={(e) => setEditSpecification(prev => ({ ...prev, name: e.target.value }))}
                    className="border-border focus-visible:ring-blue-500"
                  />
                </div>
                <div className="col-span-4">
                  <Input
                    placeholder="Value"
                    value={editSpecification.value}
                    onChange={(e) => setEditSpecification(prev => ({ ...prev, value: e.target.value }))}
                    className="border-border focus-visible:ring-blue-500"
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    placeholder="Unit (optional)"
                    value={editSpecification.unit}
                    onChange={(e) => setEditSpecification(prev => ({ ...prev, unit: e.target.value }))}
                    className="border-border focus-visible:ring-blue-500"
                  />
                </div>
                <div className="col-span-1">
                  <Button
                    type="button"
                    onClick={addEditSpecification}
                    disabled={!editSpecification.name || !editSpecification.value}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {/* Specifications List */}
              {editItem.specifications && editItem.specifications.length > 0 && (
                <div className="space-y-2 mt-2">
                  {editItem.specifications.map((spec, index) => (
                    <div key={index} className="flex items-center gap-2 p-2 border border-border rounded-md">
                      <div className="flex-1 grid grid-cols-12 gap-2">
                        <div className="col-span-4">
                          <span className="text-sm font-medium text-foreground">{spec.name}</span>
                        </div>
                        <div className="col-span-4">
                          <span className="text-sm text-foreground">{spec.value}</span>
                        </div>
                        <div className="col-span-3">
                          <span className="text-sm text-muted-foreground">{spec.unit || "-"}</span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeEditSpecification(index)}
                        className="text-destructive hover:text-destructive hover:bg-red-50"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-image" className="text-sm font-medium text-foreground">
                  Item Image (JPEG/PNG, max 5MB)
                </Label>
                <Input
                  id="edit-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleEditImageUpload}
                  className="border-border focus-visible:ring-blue-500"
                />
                {editItem.image === "uploading..." ? (
                  <div className="mt-2 h-20 w-20 flex items-center justify-center bg-gray-100 rounded-md">
                    <p className="text-sm text-muted-foreground">Uploading...</p>
                  </div>
                ) : editItem.image && (editItem.image.startsWith("https://") || editItem.image.startsWith("data:image/")) ? (
                  <img
                    src={editItem.image}
                    alt="Preview"
                    className="mt-2 h-20 w-20 object-cover rounded-md"
                  />
                ) : editItem.image ? (
                  <p className="text-destructive text-sm">Invalid image format</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-calibrator" className="text-sm font-medium text-foreground">
                  Assigned Calibrator (Faculty Only)
                </Label>
                <Select value={editItem.calibrator || "none"} onValueChange={(value) => handleEditInputChange("calibrator", value)}>
                  <SelectTrigger className="border-border focus:ring-blue-500">
                    <SelectValue placeholder="Select a faculty member" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {usersLoading ? (
                      <SelectItem value="loading" disabled>
                        Loading faculty...
                      </SelectItem>
                    ) : (
                      facultyUsers.map((faculty) => (
                        <SelectItem key={faculty._id} value={faculty.email}>
                          {`${faculty.firstName} ${faculty.lastName} (${faculty.email})`}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" className="border-border text-foreground hover:bg-gray-100">
                  Cancel
                </Button>
              </DialogClose>
              <Button
                className="bg-yellow-600 hover:bg-yellow-700 text-white"
                onClick={editItemFunc}
                disabled={!editItem.name?.trim() || editItem.cost === undefined || editItem.cost < 0 || editItem.image === "uploading..."}
              >
                <Edit className="mr-2 h-4 w-4" />
                Update Item
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
        <DialogContent className="sm:max-w-[800px] bg-background border border-border max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              History for {selectedItem?.name}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Maintenance and calibration history
            </DialogDescription>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-3">Maintenance History</h3>
                {selectedItem.maintenanceHistory.length > 0 ? (
                  <div className="space-y-2">
                    {selectedItem.maintenanceHistory.map((history, index) => (
                      <div key={index} className="border border-border rounded-md p-3 bg-card">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-foreground">{history.action}</p>
                            <p className="text-sm text-muted-foreground">By: {getFacultyName(history.performedBy)}</p>
                            {history.notes && <p className="text-sm text-muted-foreground mt-1">Notes: {history.notes}</p>}
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {new Date(history.date).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No maintenance history recorded</p>
                )}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-3">Calibration History</h3>
                {selectedItem.calibrationHistory.length > 0 ? (
                  <div className="space-y-2">
                    {selectedItem.calibrationHistory.map((history, index) => (
                      <div key={index} className="border border-border rounded-md p-3 bg-card">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-foreground">Calibration</p>
                            <p className="text-sm text-muted-foreground">By: {getFacultyName(history.performedBy)}</p>
                            <p className="text-sm text-muted-foreground">Calibrator: {getFacultyName(history.calibrator)}</p>
                            {history.notes && <p className="text-sm text-muted-foreground mt-1">Notes: {history.notes}</p>}
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {new Date(history.date).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No calibration history recorded</p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant="outline"
                className="border-border text-foreground hover:bg-gray-100"
              >
                Close
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* QR Code Dialog */}
      <Dialog open={qrDialogOpen} onOpenChange={setQRDialogOpen}>
        <DialogContent className="sm:max-w-[500px] bg-background border border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              QR Code for {selectedQRItem?.name}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Scan to borrow or view item details
            </DialogDescription>
          </DialogHeader>
          {selectedQRItem && (
            <div className="space-y-4 text-center">
              {selectedQRItem.image && (selectedQRItem.image.startsWith("https://") || selectedQRItem.image.startsWith("data:image/")) ? (
                <img
                  src={selectedQRItem.image}
                  alt={selectedQRItem.name}
                  className="mx-auto h-32 w-32 object-cover rounded-md"
                />
              ) : selectedQRItem.image ? (
                <p className="text-destructive text-sm">Invalid image format</p>
              ) : (
                <p className="text-muted-foreground">No image uploaded</p>
              )}
              <div className="bg-card p-4 inline-block rounded-md border border-border">
                <QRCodeCanvas id="qrCode" value={selectedQRItem.itemId} size={200} />
              </div>
              <div>
                <p className="font-medium text-foreground">Item ID: {selectedQRItem.itemId}</p>
                <p className="text-sm text-muted-foreground">Name: {selectedQRItem.name}</p>
                <p className="text-sm text-muted-foreground">Category: {selectedQRItem.category}</p>
                <p className="text-sm text-muted-foreground">Purchase Date: {safeFormat(selectedQRItem.yearPurchased)}</p>
              </div>
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white"
                onClick={printQRCode}
              >
                Print QR Code
              </Button>
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant="outline"
                className="border-border text-foreground hover:bg-gray-100"
              >
                Close
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Dialog */}
      <Dialog open={imageDialogOpen} onOpenChange={setImageDialogOpen}>
        <DialogContent className="sm:max-w-[500px] bg-background border border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              Image for {selectedImageItem?.name}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              View the uploaded image for this item
            </DialogDescription>
          </DialogHeader>
          {selectedImageItem && (
            <div className="space-y-4 text-center">
              {selectedImageItem.image && (selectedImageItem.image.startsWith("https://") || selectedImageItem.image.startsWith("data:image/")) ? (
                <img
                  src={selectedImageItem.image}
                  alt={selectedImageItem.name}
                  className="mx-auto max-h-96 w-auto object-contain rounded-md"
                />
              ) : selectedImageItem.image ? (
                <p className="text-destructive text-sm">Invalid image format</p>
              ) : (
                <p className="text-muted-foreground">No image uploaded for this item</p>
              )}
              <div>
                <p className="font-medium text-foreground">Item ID: {selectedImageItem.itemId}</p>
                <p className="text-sm text-muted-foreground">Name: {selectedImageItem.name}</p>
                <p className="text-sm text-muted-foreground">Category: {selectedImageItem.category}</p>
                <p className="text-sm text-muted-foreground">Purchase Date: {safeFormat(selectedImageItem.yearPurchased)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant="outline"
                className="border-border text-foreground hover:bg-gray-100"
              >
                Close
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <footer className="bg-muted border-t border-border py-4 px-6 mt-auto">
        <div className="container mx-auto flex flex-col md:flex-row justify-between items-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Fisheries Lab Management System. All rights reserved.
          </p>
          <div className="flex items-center space-x-4 mt-2 md:mt-0">
            <span className="text-sm text-muted-foreground">Admin Dashboard v1.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

InventoryPage.pageTitle = "Fisheries Lab Inventory";
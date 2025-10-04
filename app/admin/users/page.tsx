"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useAuthStore } from "@/lib/stores";
import { useEffect, useState } from "react";
import { Search, Filter, MoreVertical, UserPlus, UserCheck, UserX, Calendar, Clock, Eye, Edit, Trash2, Upload, User } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { useRouter } from "next/navigation";

interface User {
  _id: string;
  schoolID: string;
  email: string;
  firstName: string;
  lastName: string;
  schoolYear: string;
  section: string;
  profileImage?: string;
  role: "admin" | "student" | "faculty";
  status: "active" | "inactive" | "suspended";
  lastLogin: string | null;
  createdAt: string;
  loginCount: number;
}

// Skeleton Components
const SkeletonCard = () => (
  <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
    <CardHeader className="pb-2">
      <div className="h-4 w-24 bg-muted rounded animate-pulse"></div>
      <div className="h-3 w-32 bg-muted rounded animate-pulse mt-1"></div>
    </CardHeader>
    <CardContent>
      <div className="h-8 w-16 bg-muted rounded animate-pulse"></div>
    </CardContent>
  </Card>
);

const SkeletonTableRow = () => (
  <TableRow>
    <TableCell>
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 bg-muted rounded-full animate-pulse"></div>
        <div className="space-y-2">
          <div className="h-4 w-32 bg-muted rounded animate-pulse"></div>
          <div className="h-3 w-40 bg-muted rounded animate-pulse"></div>
        </div>
      </div>
    </TableCell>
    <TableCell><div className="h-4 w-20 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-20 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell>
      <div className="flex items-center gap-1">
        <div className="h-3 w-3 bg-muted rounded animate-pulse"></div>
        <div className="h-3 w-24 bg-muted rounded animate-pulse"></div>
      </div>
    </TableCell>
    <TableCell>
      <div className="flex items-center gap-1">
        <div className="h-3 w-3 bg-muted rounded animate-pulse"></div>
        <div className="h-3 w-20 bg-muted rounded animate-pulse"></div>
      </div>
    </TableCell>
    <TableCell><div className="h-4 w-8 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell className="text-right">
      <div className="h-8 w-8 bg-muted rounded animate-pulse ml-auto"></div>
    </TableCell>
  </TableRow>
);

const SkeletonFilterCard = () => (
  <Card className="border-border bg-card">
    <CardHeader>
      <div className="h-6 w-32 bg-muted rounded animate-pulse"></div>
    </CardHeader>
    <CardContent>
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <div className="absolute left-2.5 top-2.5 h-4 w-4 bg-muted rounded animate-pulse"></div>
          <div className="h-10 w-full bg-muted rounded animate-pulse pl-10"></div>
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-32 bg-muted rounded animate-pulse"></div>
          <div className="h-10 w-32 bg-muted rounded animate-pulse"></div>
          <div className="h-10 w-24 bg-muted rounded animate-pulse"></div>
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

export default function AdminUsersPage() {
  const { user, clearAuth, isLoading } = useAuthStore();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [isAddUserDialogOpen, setIsAddUserDialogOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newUser, setNewUser] = useState({
    schoolID: "",
    firstName: "",
    lastName: "",
    email: "",
    role: "student" as "admin" | "student" | "faculty",
    schoolYear: "",
    section: "",
    password: "",
    confirmPassword: "",
    profileImage: "",
  });
  const [editUser, setEditUser] = useState<User | null>(null);
  const [viewUser, setViewUser] = useState<User | null>(null);

  const limit = 5;
  const totalPages = Math.ceil(filteredUsers.length / limit);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * limit, currentPage * limit);
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  // Auth check
  useEffect(() => {
    if (isLoading) return;

    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/check", {
          credentials: "include",
        });
        if (!response.ok) {
          clearAuth();
          router.replace("/");
          return;
        }
        const data = await response.json();
        if (!data.user || data.user.role !== "admin") {
          clearAuth();
          router.replace(data.user ? "/user/userdashboard" : "/");
        }
      } catch (error) {
        console.error("Auth check failed:", error);
        clearAuth();
        router.replace("/");
      }
    };

    if (!user || user.role !== "admin") {
      checkAuth();
    }
  }, [user, isLoading, router, clearAuth]);

  // Fetch users from API
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/users", { 
        cache: "no-store",
        headers: {
          'Content-Type': 'application/json',
        }
      });
      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (parseErr) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        throw new Error(errorData.error || "Failed to fetch users");
      }
      const data = await response.json();
      
      console.log("📊 Fetched users data:", data.map((u: any) => ({
        id: u._id,
        name: `${u.firstName} ${u.lastName}`,
        hasProfileImage: !!u.profileImage,
        profileImageLength: u.profileImage?.length,
        profileImageStartsWith: u.profileImage?.substring(0, 50)
      })));
      
      const validatedData: User[] = data.map((u: any) => ({
        _id: u._id || "",
        schoolID: u.schoolID || "",
        email: u.email || "",
        firstName: u.firstName || "",
        lastName: u.lastName || "",
        schoolYear: u.schoolYear || "",
        section: u.section || "",
        profileImage: u.profileImage || "",
        role: (["admin", "student", "faculty"].includes(u.role) ? u.role : "student") as "admin" | "student" | "faculty",
        status: (["active", "inactive", "suspended"].includes(u.status) ? u.status : "inactive") as "active" | "inactive" | "suspended",
        lastLogin: u.lastLogin || null,
        createdAt: u.createdAt || new Date().toISOString(),
        loginCount: u.loginCount || 0,
      }));
      
      setUsers(validatedData);
      setFilteredUsers(validatedData);
    } catch (error) {
      console.error("Error fetching users:", error);
      setError("Failed to fetch users. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchUsers();
  }, []);

  // Filters
  useEffect(() => {
    let result = users;
    if (searchTerm) {
      result = result.filter(
        (u) =>
          `${u.firstName} ${u.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
          u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (u.schoolID || "").toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== "all") {
      result = result.filter((u) => u.status === statusFilter);
    }
    if (roleFilter !== "all") {
      result = result.filter((u) => u.role === roleFilter);
    }
    setFilteredUsers(result);
    setCurrentPage(1);
  }, [searchTerm, statusFilter, roleFilter, users]);

  // Formatters
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Badges
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Active</Badge>;
      case "inactive":
        return <Badge className="bg-gray-500 text-white hover:bg-gray-600">Inactive</Badge>;
      case "suspended":
        return <Badge className="bg-red-600 text-white hover:bg-red-700">Suspended</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return <Badge className="bg-blue-600 text-white hover:bg-blue-700">Admin</Badge>;
      case "student":
        return <Badge className="bg-indigo-600 text-white hover:bg-indigo-700">Student</Badge>;
      case "faculty":
        return <Badge className="bg-purple-600 text-white hover:bg-purple-700">Faculty</Badge>;
      default:
        return <Badge variant="outline">{role}</Badge>;
    }
  };

  // Simple base64 image upload
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>): Promise<string> => {
    return new Promise((resolve, reject) => {
      const file = event.target.files?.[0];
      if (!file) {
        reject(new Error("No file selected"));
        return;
      }

      // Validate file type and size
      const validTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!validTypes.includes(file.type)) {
        reject(new Error("Only JPEG, PNG, or WEBP images are allowed"));
        return;
      }
      
      if (file.size > 2 * 1024 * 1024) { // 2MB limit
        reject(new Error("Image size must be less than 2MB"));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        if (result.startsWith("data:image/")) {
          console.log("✅ Image converted to base64, size:", Math.round(result.length / 1024), "KB");
          resolve(result);
        } else {
          reject(new Error("Failed to process image"));
        }
      };
      reader.onerror = () => {
        reject(new Error("Failed to read image"));
      };
      reader.readAsDataURL(file);
    });
  };

  // Profile image upload for new user
  const handleProfileImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setError(null);
      setNewUser(prev => ({ ...prev, profileImage: "uploading..." }));

      const imageData = await handleImageUpload(event);
      setNewUser(prev => ({ ...prev, profileImage: imageData }));
      console.log("✅ New user profile image set");
    } catch (error: any) {
      console.error("❌ Image upload error:", error);
      setError(error.message || "Failed to upload profile image");
      setNewUser(prev => ({ ...prev, profileImage: "" }));
    }
  };

  // Profile image upload for edit user
  const handleEditProfileImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setError(null);
      if (editUser) {
        setEditUser({ ...editUser, profileImage: "uploading..." });
      }

      const imageData = await handleImageUpload(event);
      if (editUser) {
        setEditUser(prev => ({ ...prev!, profileImage: imageData }));
        console.log("✅ Edit user profile image updated");
      }
    } catch (error: any) {
      console.error("❌ Image upload error:", error);
      setError(error.message || "Failed to upload profile image");
      if (editUser) {
        setEditUser({ ...editUser, profileImage: editUser.profileImage || "" });
      }
    }
  };

  // Change user status (PATCH)
  const handleStatusChange = async () => {
    if (!selectedUserId || !newStatus) return;
    try {
      const response = await fetch(`/api/users/${selectedUserId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (parseErr) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        throw new Error(errorData.error || "Failed to update user status");
      }

      const updatedUser = await response.json();
      
      // Update local state
      setUsers((prev) => prev.map((u) => u._id === selectedUserId ? { ...u, status: newStatus as any } : u));
      setFilteredUsers((prev) => prev.map((u) => u._id === selectedUserId ? { ...u, status: newStatus as any } : u));
      
      setIsStatusDialogOpen(false);
      setSelectedUserId(null);
      setNewStatus(null);
      setError(null);
    } catch (error: any) {
      console.error("Error updating user status:", error);
      setError(error.message || "Failed to update user status. Please try again.");
    }
  };

  // Add new user
  const handleAddUser = async () => {
    if (!newUser.schoolID) {
      setError("School ID is required");
      return;
    }
    if (newUser.password !== newUser.confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (newUser.password.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }
    if (newUser.role === "student") {
      const yearNum = Number(newUser.schoolYear);
      if (isNaN(yearNum) || yearNum < 1 || yearNum > 5) {
        setError("School Year must be a number between 1 and 5");
        return;
      }
    }

    try {
      console.log("🔄 Adding user with profile image:", {
        hasProfileImage: !!newUser.profileImage,
        profileImageLength: newUser.profileImage?.length,
        profileImage: newUser.profileImage === "uploading..." ? "" : newUser.profileImage
      });

      const userData: any = {
        schoolID: newUser.schoolID,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        role: newUser.role,
        password: newUser.password,
        profileImage: newUser.profileImage === "uploading..." ? "" : newUser.profileImage,
      };

      // Only add student-specific fields if role is student
      if (newUser.role === "student") {
        userData.schoolYear = newUser.schoolYear;
        userData.section = newUser.section;
      }

      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData),
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (parseErr) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        throw new Error(errorData.error || "Failed to add user");
      }

      const addedUser = await response.json();
      console.log("✅ User added successfully:", addedUser);
      
      // Refresh user list
      await fetchUsers();
      
      // Reset form
      setNewUser({
        schoolID: "",
        firstName: "",
        lastName: "",
        email: "",
        role: "student",
        schoolYear: "",
        section: "",
        password: "",
        confirmPassword: "",
        profileImage: "",
      });
      setIsAddUserDialogOpen(false);
      setError(null);
    } catch (error: any) {
      console.error("Error adding user:", error);
      setError(error.message || "Failed to add user. Please try again.");
    }
  };

  // Edit user
  const handleEditUser = async () => {
    if (!editUser) return;
    if (!editUser.schoolID) {
      setError("School ID is required");
      return;
    }
    if (editUser.role === "student") {
      const yearNum = Number(editUser.schoolYear);
      if (isNaN(yearNum) || yearNum < 1 || yearNum > 5) {
        setError("School Year must be a number between 1 and 5");
        return;
      }
    }

    try {
      const updateData: any = {
        schoolID: editUser.schoolID,
        firstName: editUser.firstName,
        lastName: editUser.lastName,
        email: editUser.email,
        role: editUser.role,
        profileImage: editUser.profileImage === "uploading..." ? "" : editUser.profileImage,
      };

      // Only include student-specific fields if role is student
      if (editUser.role === "student") {
        updateData.schoolYear = editUser.schoolYear;
        updateData.section = editUser.section;
      } else {
        updateData.schoolYear = "";
        updateData.section = "";
      }

      const response = await fetch("/api/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: editUser._id,
          updates: updateData,
        }),
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (parseErr) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        throw new Error(errorData.error || "Failed to update user");
      }

      const updatedUser = await response.json();
      console.log("✅ User updated successfully:", updatedUser);
      
      // Update local state
      setUsers((prev) => prev.map((u) => u._id === editUser._id ? { ...u, ...updateData } : u));
      setFilteredUsers((prev) => prev.map((u) => u._id === editUser._id ? { ...u, ...updateData } : u));
      
      setIsEditDialogOpen(false);
      setEditUser(null);
      setError(null);
    } catch (error: any) {
      console.error("Error updating user:", error);
      setError(error.message || "Failed to update user. Please try again.");
    }
  };

  // Delete user
  const handleDeleteUser = async () => {
    if (!selectedUserId) return;
    try {
      const response = await fetch(`/api/users/${selectedUserId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (parseErr) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        throw new Error(errorData.error || "Failed to delete user");
      }

      console.log("✅ User deleted successfully:", selectedUserId);
      
      // Refresh user list
      await fetchUsers();
      
      setIsDeleteDialogOpen(false);
      setSelectedUserId(null);
      setError(null);
    } catch (error: any) {
      console.error("Error deleting user:", error);
      setError(error.message || "Failed to delete user. Please try again.");
    }
  };

  // Improved image display component
  const UserAvatar = ({ user, size = "md" }: { user: User; size?: "sm" | "md" | "lg" }) => {
    const sizeClasses = {
      sm: "h-8 w-8",
      md: "h-10 w-10",
      lg: "h-24 w-24"
    };

    // Check if profileImage is a valid base64 image
    const isValidBase64Image = user.profileImage && 
      user.profileImage.startsWith("data:image/") && 
      user.profileImage.length > 100;

    if (isValidBase64Image) {
      return (
        <img
          src={user.profileImage}
          alt={`${user.firstName} ${user.lastName}`}
          className={`${sizeClasses[size]} rounded-full object-cover border`}
          onError={(e) => {
            console.error("❌ Image failed to load:", user._id);
            // If image fails to load, it will naturally not show and the fallback will be visible
          }}
          onLoad={() => console.log("✅ Image loaded successfully for user:", user._id)}
        />
      );
    }

    // Fallback avatar
    return (
      <div className={`${sizeClasses[size]} rounded-full bg-gray-200 flex items-center justify-center`}>
        <User className={`${size === "lg" ? "h-8 w-8" : "h-5 w-5"} text-gray-500`} />
      </div>
    );
  };

  // Loader
  if (loading) {
    return (
      <div className="space-y-6 min-h-full p-6">
        {/* Header Skeleton */}
        <SkeletonHeader />

        {/* Stats Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>

        {/* Filter Card Skeleton */}
        <SkeletonFilterCard />

        {/* Users Table Skeleton */}
        <Card className="border-border bg-card">
          <CardHeader>
            <div className="h-6 w-32 bg-muted rounded animate-pulse"></div>
            <div className="h-4 w-40 bg-muted rounded animate-pulse"></div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="bg-blue-50">
                  {[...Array(8)].map((_, i) => (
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
          <h1 className="text-3xl font-bold text-foreground">User Management</h1>
          <p className="text-muted-foreground">Monitor and manage user accounts and activity</p>
        </div>

        {/* Add User Dialog */}
        <Dialog open={isAddUserDialogOpen} onOpenChange={setIsAddUserDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
              <UserPlus className="mr-2 h-4 w-4" />
              Add User
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[700px] bg-background border border-border max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-foreground">Add New User</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Create a new user account with the required details.
              </DialogDescription>
            </DialogHeader>
            {error && <p className="text-destructive text-sm mb-4">{error}</p>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
              <div className="space-y-4">
                {/* Profile Image Upload */}
                <div className="space-y-2">
                  <Label htmlFor="profileImage" className="text-sm font-medium text-foreground">
                    Profile Image (Optional)
                  </Label>
                  <Input
                    id="profileImage"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleProfileImageUpload}
                    className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                  />
                  {newUser.profileImage === "uploading..." ? (
                    <div className="mt-2 h-20 w-20 flex items-center justify-center bg-gray-100 rounded-md">
                      <p className="text-sm text-muted-foreground">Uploading...</p>
                    </div>
                  ) : newUser.profileImage && newUser.profileImage.startsWith("data:image/") ? (
                    <div className="mt-2">
                      <img
                        src={newUser.profileImage}
                        alt="Profile Preview"
                        className="h-20 w-20 object-cover rounded-md border hover:border-ring transition-colors"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Image ready ({Math.round(newUser.profileImage.length / 1024)} KB)
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="schoolID" className="text-sm font-medium text-foreground">
                    School ID *
                  </Label>
                  <Input
                    id="schoolID"
                    placeholder="e.g., XXXXXXXXX"
                    value={newUser.schoolID}
                    onChange={(e) => setNewUser({ ...newUser, schoolID: e.target.value })}
                    className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="firstName" className="text-sm font-medium text-foreground">
                    First Name *
                  </Label>
                  <Input
                    id="firstName"
                    placeholder="Enter first name"
                    value={newUser.firstName}
                    onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })}
                    className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="lastName" className="text-sm font-medium text-foreground">
                    Last Name *
                  </Label>
                  <Input
                    id="lastName"
                    placeholder="Enter last name"
                    value={newUser.lastName}
                    onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })}
                    className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email" className="text-sm font-medium text-foreground">
                    Email Address *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter email address"
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="role" className="text-sm font-medium text-foreground">
                    Role *
                  </Label>
                  <select
                    id="role"
                    value={newUser.role}
                    onChange={(e) => setNewUser({ 
                      ...newUser, 
                      role: e.target.value as "admin" | "student" | "faculty",
                      schoolYear: e.target.value !== "student" ? "" : newUser.schoolYear,
                      section: e.target.value !== "student" ? "" : newUser.section
                    })}
                    className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 hover:bg-muted transition-colors"
                  >
                    <option value="student">Student</option>
                    <option value="admin">Admin</option>
                    <option value="faculty">Faculty</option>
                  </select>
                </div>
              </div>
              <div className="space-y-4">
                {newUser.role === "student" && (
                  <>
                    <div className="grid gap-2">
                      <Label htmlFor="schoolYear" className="text-sm font-medium text-foreground">
                        School Year *
                      </Label>
                      <Input
                        id="schoolYear"
                        type="number"
                        placeholder="Enter year (1-5)"
                        value={newUser.schoolYear}
                        onChange={(e) => setNewUser({ ...newUser, schoolYear: e.target.value })}
                        className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                        min="1"
                        max="5"
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="section" className="text-sm font-medium text-foreground">
                        Section *
                      </Label>
                      <Input
                        id="section"
                        placeholder="Enter section"
                        value={newUser.section}
                        onChange={(e) => setNewUser({ ...newUser, section: e.target.value })}
                        className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                        required
                      />
                    </div>
                  </>
                )}
                <div className="grid gap-2">
                  <Label htmlFor="password" className="text-sm font-medium text-foreground">
                    Password *
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter password (min 8 characters)"
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="confirmPassword" className="text-sm font-medium text-foreground">
                    Confirm Password *
                  </Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm password"
                    value={newUser.confirmPassword}
                    onChange={(e) => setNewUser({ ...newUser, confirmPassword: e.target.value })}
                    className="border-border focus-visible:ring-ring hover:border-ring focus-visible:ring-blue-500"
                    required
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button
                onClick={handleAddUser}
                disabled={
                  !newUser.schoolID ||
                  !newUser.firstName ||
                  !newUser.lastName ||
                  !newUser.email ||
                  (newUser.role === "student" && (!newUser.schoolYear || !newUser.section)) ||
                  !newUser.password ||
                  !newUser.confirmPassword ||
                  newUser.profileImage === "uploading..."
                }
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <UserPlus className="mr-2 h-4 w-4" />
                Add User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground">Total Users</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">All registered users</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-600">{users.length}</p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground">Active Users</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">Currently active</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">
              {users.filter((u) => u.status === "active").length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground">Recent Logins</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">Last 24 hours</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-indigo-600">
              {users.filter(
                (u) => u.lastLogin && new Date(u.lastLogin) > new Date(Date.now() - 24 * 60 * 60 * 1000)
              ).length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground">New Users</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">Last 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-purple-600">
              {users.filter(
                (u) => new Date(u.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
              ).length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-lg text-foreground">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search users by name, email, or School ID..."
                className="pl-8 border-border focus-visible:ring-blue-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="flex gap-2 border-border text-foreground hover:bg-gray-100"
                  >
                    <Filter className="h-4 w-4" />
                    Status: {statusFilter === "all" ? "All" : statusFilter}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => setStatusFilter("all")}>
                    All Statuses
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("active")}>
                    Active
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("inactive")}>
                    Inactive
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("suspended")}>
                    Suspended
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="flex gap-2 border-border text-foreground hover:bg-gray-100"
                  >
                    <Filter className="h-4 w-4" />
                    Role: {roleFilter === "all" ? "All" : roleFilter}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => setRoleFilter("all")}>
                    All Roles
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setRoleFilter("admin")}>
                    Admin
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setRoleFilter("student")}>
                    Student
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setRoleFilter("faculty")}>
                    Faculty
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                  setRoleFilter("all");
                }}
                className="border-border text-foreground hover:bg-gray-100"
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-foreground">User Accounts</CardTitle>
          <CardDescription className="text-muted-foreground">
            {filteredUsers.length} user(s) found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-blue-50">
                <TableHead className="text-foreground">User</TableHead>
                <TableHead className="text-foreground">School ID</TableHead>
                <TableHead className="text-foreground">Role</TableHead>
                <TableHead className="text-foreground">Status</TableHead>
                <TableHead className="text-foreground">Last Login</TableHead>
                <TableHead className="text-foreground">Account Created</TableHead>
                <TableHead className="text-foreground">Logins</TableHead>
                <TableHead className="text-right text-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No users found matching your criteria
                  </TableCell>
                </TableRow>
              ) : (
                paginatedUsers.map((user, index) => (
                  <TableRow 
                    key={user._id} 
                    className={index % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-blue-50/50 hover:bg-blue-100/50 transition-colors"}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <UserAvatar user={user} size="md" />
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">{`${user.firstName} ${user.lastName}`}</span>
                          <span className="text-sm text-muted-foreground">{user.email}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-foreground">
                      {user.schoolID ? user.schoolID : <Badge variant="destructive" className="text-xs">School ID Missing - Edit Now</Badge>}
                    </TableCell>
                    <TableCell>{getRoleBadge(user.role)}</TableCell>
                    <TableCell>{getStatusBadge(user.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-foreground">
                        <Clock className="h-3 w-3" />
                        {user.lastLogin ? formatDateTime(user.lastLogin) : "Never"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-foreground">
                        <Calendar className="h-3 w-3" />
                        {formatDate(user.createdAt)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-foreground">{user.loginCount}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            className="h-8 w-8 p-0 text-foreground hover:bg-blue-100"
                          >
                            <span className="sr-only">Open menu</span>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => {
                              setViewUser(user);
                              setIsViewDialogOpen(true);
                            }}
                          >
                            <Eye className="h-4 w-4 mr-2 text-blue-600" />
                            View
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditUser(user);
                              setIsEditDialogOpen(true);
                            }}
                          >
                            <Edit className="h-4 w-4 mr-2 text-yellow-600" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => navigator.clipboard.writeText(user.email)}
                          >
                            Copy email
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => navigator.clipboard.writeText(user.schoolID || "N/A")}
                          >
                            Copy School ID
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedUserId(user._id);
                              setNewStatus("active");
                              setIsStatusDialogOpen(true);
                            }}
                            disabled={user.status === "active"}
                          >
                            <UserCheck className="h-4 w-4 mr-2 text-green-600" />
                            Set Active
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedUserId(user._id);
                              setNewStatus("inactive");
                              setIsStatusDialogOpen(true);
                            }}
                            disabled={user.status === "inactive"}
                          >
                            <UserX className="h-4 w-4 mr-2 text-gray-500" />
                            Set Inactive
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedUserId(user._id);
                              setNewStatus("suspended");
                              setIsStatusDialogOpen(true);
                            }}
                            disabled={user.status === "suspended"}
                            className="text-red-600"
                          >
                            <UserX className="h-4 w-4 mr-2" />
                            Suspend User
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedUserId(user._id);
                              setIsDeleteDialogOpen(true);
                            }}
                            className="text-red-600"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-2 py-4">
              <div className="flex-1 text-sm text-muted-foreground">
                Page {currentPage} of {totalPages}
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => currentPage > 1 && setCurrentPage(currentPage - 1)}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                  {pages.map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        onClick={() => setCurrentPage(page)}
                        isActive={currentPage === page}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => currentPage < totalPages && setCurrentPage(currentPage + 1)}
                      className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View User Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[600px] bg-background border border-border max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-foreground">User Details</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              View details for {viewUser ? `${viewUser.firstName} ${viewUser.lastName}` : "user"}.
            </DialogDescription>
          </DialogHeader>
          {viewUser && (
            <div className="space-y-6 py-4">
              {/* Profile Section */}
              <div className="flex flex-col items-center space-y-2">
                <UserAvatar user={viewUser} size="lg" />
                <h3 className="text-xl font-semibold text-foreground">{`${viewUser.firstName} ${viewUser.lastName}`}</h3>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <Label className="text-sm font-medium text-foreground">School ID</Label>
                    <p className="text-foreground mt-1">{viewUser.schoolID || "N/A"}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-foreground">Email</Label>
                    <p className="text-foreground mt-1 break-all">{viewUser.email}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-foreground">Last Login</Label>
                    <p className="text-foreground mt-1">{viewUser.lastLogin ? formatDateTime(viewUser.lastLogin) : "Never"}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-foreground">Account Created</Label>
                    <p className="text-foreground mt-1">{formatDate(viewUser.createdAt)}</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <Label className="text-sm font-medium text-foreground">Role</Label>
                    <p className="text-foreground mt-1">{getRoleBadge(viewUser.role)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-foreground">Status</Label>
                    <p className="text-foreground mt-1">{getStatusBadge(viewUser.status)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-foreground">Login Count</Label>
                    <p className="text-foreground mt-1 font-medium">{viewUser.loginCount}</p>
                  </div>
                  {viewUser.role === "student" && (
                    <>
                      <div>
                        <Label className="text-sm font-medium text-foreground">School Year</Label>
                        <p className="text-foreground mt-1">{viewUser.schoolYear || "N/A"}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-foreground">Section</Label>
                        <p className="text-foreground mt-1">{viewUser.section || "N/A"}</p>
                      </div>
                    </>
                  )}
                </div>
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

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[700px] bg-background border border-border max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-foreground">Edit User</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Update user details.
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-destructive text-sm mb-4">{error}</p>}
          {editUser && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
              <div className="space-y-4">
                {/* Profile Image Upload */}
                <div className="space-y-2">
                  <Label htmlFor="edit-profileImage" className="text-sm font-medium text-foreground">
                    Profile Image (Optional)
                  </Label>
                  <Input
                    id="edit-profileImage"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleEditProfileImageUpload}
                    className="border-border focus-visible:ring-blue-500"
                  />
                  {editUser.profileImage === "uploading..." ? (
                    <div className="mt-2 h-20 w-20 flex items-center justify-center bg-gray-100 rounded-md">
                      <p className="text-sm text-muted-foreground">Uploading...</p>
                    </div>
                  ) : editUser.profileImage && editUser.profileImage.startsWith("data:image/") ? (
                    <div className="mt-2">
                      <img
                        src={editUser.profileImage}
                        alt="Profile Preview"
                        className="h-20 w-20 object-cover rounded-md border"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Image ready ({Math.round(editUser.profileImage.length / 1024)} KB)
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="edit-schoolID" className="text-sm font-medium text-foreground">
                    School ID *
                  </Label>
                  <Input
                    id="edit-schoolID"
                    placeholder="e.g., XXXXXXXXX"
                    value={editUser.schoolID}
                    onChange={(e) => setEditUser({ ...editUser, schoolID: e.target.value })}
                    className="border-border focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-firstName" className="text-sm font-medium text-foreground">
                    First Name *
                  </Label>
                  <Input
                    id="edit-firstName"
                    placeholder="Enter first name"
                    value={editUser.firstName}
                    onChange={(e) => setEditUser({ ...editUser, firstName: e.target.value })}
                    className="border-border focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-lastName" className="text-sm font-medium text-foreground">
                    Last Name *
                  </Label>
                  <Input
                    id="edit-lastName"
                    placeholder="Enter last name"
                    value={editUser.lastName}
                    onChange={(e) => setEditUser({ ...editUser, lastName: e.target.value })}
                    className="border-border focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-email" className="text-sm font-medium text-foreground">
                    Email Address *
                  </Label>
                  <Input
                    id="edit-email"
                    type="email"
                    placeholder="Enter email address"
                    value={editUser.email}
                    onChange={(e) => setEditUser({ ...editUser, email: e.target.value })}
                    className="border-border focus-visible:ring-blue-500"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-role" className="text-sm font-medium text-foreground">
                    Role *
                  </Label>
                  <select
                    id="edit-role"
                    value={editUser.role}
                    onChange={(e) => setEditUser({ 
                      ...editUser, 
                      role: e.target.value as "admin" | "student" | "faculty",
                      schoolYear: e.target.value !== "student" ? "" : editUser.schoolYear,
                      section: e.target.value !== "student" ? "" : editUser.section
                    })}
                    className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <option value="student">Student</option>
                    <option value="admin">Admin</option>
                    <option value="faculty">Faculty</option>
                  </select>
                </div>
              </div>
              <div className="space-y-4">
                {editUser.role === "student" && (
                  <>
                    <div className="grid gap-2">
                      <Label htmlFor="edit-schoolYear" className="text-sm font-medium text-foreground">
                        School Year *
                      </Label>
                      <Input
                        id="edit-schoolYear"
                        type="number"
                        placeholder="Enter year (1-5)"
                        value={editUser.schoolYear}
                        onChange={(e) => setEditUser({ ...editUser, schoolYear: e.target.value })}
                        className="border-border focus-visible:ring-blue-500"
                        min="1"
                        max="5"
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="edit-section" className="text-sm font-medium text-foreground">
                        Section *
                      </Label>
                      <Input
                        id="edit-section"
                        placeholder="Enter section"
                        value={editUser.section}
                        onChange={(e) => setEditUser({ ...editUser, section: e.target.value })}
                        className="border-border focus-visible:ring-blue-500"
                        required
                      />
                    </div>
                  </>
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
                Cancel
              </Button>
            </DialogClose>
            <Button
              onClick={handleEditUser}
              disabled={
                !editUser?.schoolID ||
                !editUser?.firstName ||
                !editUser?.lastName ||
                !editUser?.email ||
                (editUser?.role === "student" && (!editUser?.schoolYear || !editUser?.section)) ||
                editUser?.profileImage === "uploading..."
              }
              className="bg-yellow-600 hover:bg-yellow-700 text-white"
            >
              <Edit className="mr-2 h-4 w-4" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status Change Confirmation Dialog */}
      <Dialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <DialogContent className="sm:max-w-[500px] bg-background border border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {newStatus === "active"
                ? "Activate User"
                : newStatus === "inactive"
                ? "Deactivate User"
                : "Suspend User"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Are you sure you want to set this user's status to {newStatus}?
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant="outline"
                className="border-border text-foreground hover:bg-gray-100"
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              onClick={handleStatusChange}
              className={
                newStatus === "active"
                  ? "bg-green-600 hover:bg-green-700 text-white"
                  : newStatus === "inactive"
                  ? "bg-gray-500 hover:bg-gray-600 text-white"
                  : "bg-red-600 hover:bg-red-700 text-white"
              }
            >
              <UserCheck className="mr-2 h-4 w-4" />
              Confirm {newStatus === "active" ? "Activate" : newStatus === "inactive" ? "Deactivate" : "Suspend"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[500px] bg-background border border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Delete User</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Are you sure you want to delete this user? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant="outline"
                className="border-border text-foreground hover:bg-gray-100"
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              onClick={handleDeleteUser}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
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
            <span className="text-sm text-muted-foreground">Admin Dashboard v1.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

AdminUsersPage.pageTitle = "User Management";
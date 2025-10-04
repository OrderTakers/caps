"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/stores";
import { useEffect, useState } from "react";
import { Search, Filter, MoreVertical, UserCheck, UserX, Calendar, Users, Activity, Clock, Package } from "lucide-react";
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
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface User {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  schoolYear: string;
  section: string;
  role: string;
  status: string;
  lastLogin?: string | null;
  loginCount: number;
  schoolID: string;
}

interface InventoryItem {
  _id: string;
  itemId: string;
  name: string;
  condition: string;
  category: string;
  cost: number;
  yearPurchased: string;
  maintenanceNeeds: string;
  calibration: string;
  roomAssigned: string;
  calibrator: string;
}

interface Borrowing {
  _id: string;
  item: {
    _id: string;
    name: string;
    itemId: string;
  };
  borrower: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  status: "pending" | "approved" | "declined" | "returned";
  dateBorrowed: string;
  dateReturned?: string;
  remarks?: string;
}

// Skeleton Components
const SkeletonCard = () => (
  <Card className="border-border bg-card">
    <CardHeader className="pb-3">
      <div className="h-4 w-32 bg-muted rounded animate-pulse"></div>
      <div className="h-3 w-48 bg-muted rounded animate-pulse mt-2"></div>
    </CardHeader>
    <CardContent>
      <div className="h-8 w-20 bg-muted rounded animate-pulse"></div>
      <div className="h-3 w-24 bg-muted rounded animate-pulse mt-2"></div>
    </CardContent>
  </Card>
);

const SkeletonTableRow = () => (
  <TableRow>
    <TableCell>
      <div className="flex items-center space-x-4">
        <div className="h-10 w-10 bg-muted rounded-full animate-pulse"></div>
        <div className="space-y-2">
          <div className="h-4 w-32 bg-muted rounded animate-pulse"></div>
          <div className="h-3 w-24 bg-muted rounded animate-pulse"></div>
        </div>
      </div>
    </TableCell>
    <TableCell><div className="h-4 w-20 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-20 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-24 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell className="text-right"><div className="h-8 w-8 bg-muted rounded animate-pulse ml-auto"></div></TableCell>
  </TableRow>
);

const SkeletonUserRow = () => (
  <TableRow>
    <TableCell>
      <div className="space-y-2">
        <div className="h-4 w-32 bg-muted rounded animate-pulse"></div>
        <div className="h-3 w-40 bg-muted rounded animate-pulse"></div>
      </div>
    </TableCell>
    <TableCell><div className="h-4 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell>
      <div className="space-y-1">
        <div className="h-3 w-12 bg-muted rounded animate-pulse"></div>
        <div className="h-3 w-20 bg-muted rounded animate-pulse"></div>
      </div>
    </TableCell>
    <TableCell><div className="h-6 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-20 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-20 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell className="text-right"><div className="h-8 w-8 bg-muted rounded animate-pulse ml-auto"></div></TableCell>
  </TableRow>
);

const SkeletonInventoryRow = () => (
  <TableRow>
    <TableCell><div className="h-4 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-32 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-20 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-12 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-4 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-12 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-12 bg-muted rounded animate-pulse"></div></TableCell>
  </TableRow>
);

const SkeletonBorrowingRow = () => (
  <TableRow>
    <TableCell>
      <div className="space-y-1">
        <div className="h-4 w-24 bg-muted rounded animate-pulse"></div>
        <div className="h-3 w-16 bg-muted rounded animate-pulse"></div>
      </div>
    </TableCell>
    <TableCell>
      <div className="space-y-1">
        <div className="h-4 w-28 bg-muted rounded animate-pulse"></div>
        <div className="h-3 w-20 bg-muted rounded animate-pulse"></div>
      </div>
    </TableCell>
    <TableCell><div className="h-4 w-20 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell><div className="h-6 w-16 bg-muted rounded animate-pulse"></div></TableCell>
    <TableCell className="text-right">
      <div className="flex justify-end gap-2">
        <div className="h-8 w-16 bg-muted rounded animate-pulse"></div>
        <div className="h-8 w-16 bg-muted rounded animate-pulse"></div>
      </div>
    </TableCell>
  </TableRow>
);

const SkeletonRecentUser = () => (
  <div className="flex items-center justify-between">
    <div className="flex items-center space-x-4">
      <div className="h-8 w-8 bg-muted rounded-full animate-pulse"></div>
      <div className="space-y-1">
        <div className="h-4 w-24 bg-muted rounded animate-pulse"></div>
        <div className="h-3 w-32 bg-muted rounded animate-pulse"></div>
      </div>
    </div>
    <div className="h-6 w-16 bg-muted rounded animate-pulse"></div>
  </div>
);

const SkeletonRecentRequest = () => (
  <div className="flex items-center justify-between">
    <div className="space-y-1">
      <div className="h-4 w-28 bg-muted rounded animate-pulse"></div>
      <div className="h-3 w-20 bg-muted rounded animate-pulse"></div>
    </div>
    <div className="h-6 w-16 bg-muted rounded animate-pulse"></div>
  </div>
);

export default function AdminDashboard({ pageTitle = "Fisheries Lab Dashboard" }: { pageTitle?: string }) {
  const { user, clearAuth, isLoading } = useAuthStore();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [borrowings, setBorrowings] = useState<Borrowing[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [filteredInventory, setFilteredInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [inventoryFilter, setInventoryFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState("overview");
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  // Fetch all data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch users
        const userResponse = await fetch("/api/users", { cache: "no-store" });
        if (!userResponse.ok) throw new Error("Failed to fetch users");
        const userData = await userResponse.json();
        setUsers(userData);
        setFilteredUsers(userData);

        // Fetch inventory
        const inventoryResponse = await fetch("/api/inventory", { cache: "no-store" });
        if (inventoryResponse.ok) {
          const inventoryData = await inventoryResponse.json();
          setInventory(inventoryData);
          setFilteredInventory(inventoryData);
        }

        // Fetch borrowings
        const borrowingResponse = await fetch("/api/borrowings", { cache: "no-store" });
        if (borrowingResponse.ok) {
          const borrowingData = await borrowingResponse.json();
          setBorrowings(borrowingData);
        }

      } catch (error) {
        console.error("Error fetching data:", error);
        setError("Failed to fetch data. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // User filters
  useEffect(() => {
    let result = users;
    if (searchTerm) {
      result = result.filter(
        (u) =>
          `${u.firstName} ${u.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
          u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          u.schoolID.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== "all") {
      result = result.filter((u) => u.status === statusFilter);
    }
    setFilteredUsers(result);
  }, [searchTerm, statusFilter, users]);

  // Inventory filters
  useEffect(() => {
    let result = inventory;
    if (inventoryFilter !== "all") {
      result = result.filter((item) => item.condition === inventoryFilter);
    }
    setFilteredInventory(result);
  }, [inventoryFilter, inventory]);

  // Status badges
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-500 hover:bg-green-600">Active</Badge>;
      case "inactive":
        return <Badge variant="secondary">Inactive</Badge>;
      case "suspended":
        return <Badge variant="destructive">Suspended</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Role badges
  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return <Badge className="bg-blue-500 hover:bg-blue-600">Admin</Badge>;
      case "faculty":
        return <Badge className="bg-purple-500 hover:bg-purple-600">Faculty</Badge>;
      case "student":
        return <Badge variant="outline">Student</Badge>;
      default:
        return <Badge variant="outline">{role}</Badge>;
    }
  };

  // Condition badges
  const getConditionBadge = (condition: string) => {
    switch (condition) {
      case "Good":
        return <Badge className="bg-green-500 hover:bg-green-600">Good</Badge>;
      case "Needs Repair":
        return <Badge variant="destructive">Needs Repair</Badge>;
      case "Out of Stock":
        return <Badge variant="secondary">Out of Stock</Badge>;
      default:
        return <Badge variant="outline">{condition}</Badge>;
    }
  };

  // Borrowing status badges
  const getBorrowingStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-green-500 hover:bg-green-600">Approved</Badge>;
      case "pending":
        return <Badge className="bg-yellow-500 hover:bg-yellow-600">Pending</Badge>;
      case "declined":
        return <Badge variant="destructive">Declined</Badge>;
      case "returned":
        return <Badge variant="secondary">Returned</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Change user status
  const handleStatusChange = async () => {
    if (!selectedUserId || !newStatus) return;
    try {
      const response = await fetch(`/api/users/${selectedUserId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) throw new Error("Failed to update user status");
      
      const updatedUser = await response.json();
      setUsers((prev) => prev.map((u) => (u._id === selectedUserId ? updatedUser : u)));
      setIsStatusDialogOpen(false);
      setSelectedUserId(null);
      setNewStatus(null);
      setError(null);
    } catch (error) {
      console.error("Error updating user status:", error);
      setError("Failed to update user status. Please try again.");
    }
  };

  // Handle borrowing status update
  const handleBorrowingStatusUpdate = async (borrowingId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/borrowings/${borrowingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      
      if (!response.ok) throw new Error("Failed to update borrowing status");
      
      const updatedBorrowing = await response.json();
      setBorrowings((prev) => prev.map((b) => (b._id === borrowingId ? updatedBorrowing : b)));
    } catch (error) {
      console.error("Error updating borrowing status:", error);
      setError("Failed to update borrowing status. Please try again.");
    }
  };

  // Analytics data
  const analyticsData = {
    totalUsers: users.length,
    activeUsers: users.filter(u => u.status === "active").length,
    pendingRequests: borrowings.filter(b => b.status === "pending").length,
    totalInventory: inventory.length,
    needsRepair: inventory.filter(item => item.condition === "Needs Repair").length,
    activeBorrowings: borrowings.filter(b => b.status === "approved").length,
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="flex-1 space-y-6 p-6">
          {/* Header Skeleton */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-2">
              <div className="h-8 w-64 bg-muted rounded animate-pulse"></div>
              <div className="h-4 w-48 bg-muted rounded animate-pulse"></div>
            </div>
            <div className="h-6 w-32 bg-muted rounded animate-pulse"></div>
          </div>

          {/* Tabs Skeleton */}
          <div className="w-full lg:max-w-md">
            <div className="h-10 bg-muted rounded-lg animate-pulse"></div>
          </div>

          {/* Overview Tab Skeleton */}
          <div className="space-y-6">
            {/* Analytics Cards Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>

            {/* Recent Activity Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <div className="h-6 w-32 bg-muted rounded animate-pulse"></div>
                  <div className="h-4 w-48 bg-muted rounded animate-pulse"></div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <SkeletonRecentUser key={i} />
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="h-6 w-32 bg-muted rounded animate-pulse"></div>
                  <div className="h-4 w-48 bg-muted rounded animate-pulse"></div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <SkeletonRecentRequest key={i} />
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="flex-1 space-y-6 p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">{pageTitle}</h1>
            <p className="text-muted-foreground">Complete overview and management system</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-sm">
              Admin: {user?.firstName} {user?.lastName}
            </Badge>
          </div>
        </div>

        {/* Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:max-w-md">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="requests">Requests</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Analytics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsData.totalUsers}</div>
                  <p className="text-xs text-muted-foreground">
                    {analyticsData.activeUsers} active users
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsData.pendingRequests}</div>
                  <p className="text-xs text-muted-foreground">
                    Awaiting approval
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Inventory Items</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsData.totalInventory}</div>
                  <p className="text-xs text-muted-foreground">
                    {analyticsData.needsRepair} need repair
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Borrowings</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsData.activeBorrowings}</div>
                  <p className="text-xs text-muted-foreground">
                    Currently borrowed
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Users</CardTitle>
                  <CardDescription>Recently registered users</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {users.slice(0, 5).map((user) => (
                      <div key={user._id} className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0 w-8 h-8 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-sm font-medium">
                            {user.firstName[0]}{user.lastName[0]}
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {user.firstName} {user.lastName}
                            </p>
                            <p className="text-sm text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                        {getStatusBadge(user.status)}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Pending Requests</CardTitle>
                  <CardDescription>Requests awaiting approval</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {borrowings.filter(b => b.status === "pending").slice(0, 5).map((borrowing) => (
                      <div key={borrowing._id} className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">{borrowing.item.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {borrowing.borrower.firstName} {borrowing.borrower.lastName}
                          </p>
                        </div>
                        <Badge variant="outline">{borrowing.dateBorrowed.split('T')[0]}</Badge>
                      </div>
                    ))}
                    {borrowings.filter(b => b.status === "pending").length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No pending requests
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Manage all system users and their permissions</CardDescription>
              </CardHeader>
              <CardContent>
                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search users by name, email, or school ID..."
                      className="pl-8"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Users Table */}
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>School ID</TableHead>
                        <TableHead>Year & Section</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last Login</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUsers.map((user) => (
                        <TableRow key={user._id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{user.firstName} {user.lastName}</p>
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>{user.schoolID}</TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="text-sm">{user.schoolYear}</span>
                              <span className="text-xs text-muted-foreground">{user.section}</span>
                            </div>
                          </TableCell>
                          <TableCell>{getRoleBadge(user.role)}</TableCell>
                          <TableCell>{getStatusBadge(user.status)}</TableCell>
                          <TableCell>
                            {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem
                                  onClick={() => navigator.clipboard.writeText(user.email)}
                                >
                                  Copy email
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
                                  <UserCheck className="h-4 w-4 mr-2" />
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
                                  <UserX className="h-4 w-4 mr-2" />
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
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredUsers.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                            No users found matching your criteria
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Inventory Tab */}
          <TabsContent value="inventory" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Inventory Management</CardTitle>
                <CardDescription>Manage laboratory equipment and materials</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-6">
                  <Select value={inventoryFilter} onValueChange={setInventoryFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Filter by condition" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Conditions</SelectItem>
                      <SelectItem value="Good">Good</SelectItem>
                      <SelectItem value="Needs Repair">Needs Repair</SelectItem>
                      <SelectItem value="Out of Stock">Out of Stock</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item ID</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Condition</TableHead>
                        <TableHead>Cost</TableHead>
                        <TableHead>Room</TableHead>
                        <TableHead>Maintenance</TableHead>
                        <TableHead>Calibration</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredInventory.map((item) => (
                        <TableRow key={item._id}>
                          <TableCell className="font-mono text-sm">{item.itemId}</TableCell>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{item.category}</Badge>
                          </TableCell>
                          <TableCell>{getConditionBadge(item.condition)}</TableCell>
                          <TableCell>₱{item.cost.toLocaleString()}</TableCell>
                          <TableCell>{item.roomAssigned || 'N/A'}</TableCell>
                          <TableCell>
                            <Badge variant={item.maintenanceNeeds === "Yes" ? "destructive" : "outline"}>
                              {item.maintenanceNeeds}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={item.calibration === "Yes" ? "default" : "outline"}>
                              {item.calibration}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredInventory.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                            No inventory items found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Requests Tab */}
          <TabsContent value="requests" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Borrowing Requests</CardTitle>
                <CardDescription>Manage equipment borrowing requests</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item</TableHead>
                        <TableHead>Borrower</TableHead>
                        <TableHead>Date Borrowed</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {borrowings.map((borrowing) => (
                        <TableRow key={borrowing._id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{borrowing.item.name}</p>
                              <p className="text-sm text-muted-foreground">ID: {borrowing.item.itemId}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">
                                {borrowing.borrower.firstName} {borrowing.borrower.lastName}
                              </p>
                              <p className="text-sm text-muted-foreground">{borrowing.borrower.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            {new Date(borrowing.dateBorrowed).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            {getBorrowingStatusBadge(borrowing.status)}
                          </TableCell>
                          <TableCell className="text-right">
                            {borrowing.status === "pending" && (
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleBorrowingStatusUpdate(borrowing._id, "approved")}
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleBorrowingStatusUpdate(borrowing._id, "declined")}
                                >
                                  Decline
                                </Button>
                              </div>
                            )}
                            {borrowing.status === "approved" && (
                              <Button
                                size="sm"
                                onClick={() => handleBorrowingStatusUpdate(borrowing._id, "returned")}
                              >
                                Mark Returned
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                      {borrowings.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                            No borrowing requests found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Status Change Dialog */}
        <Dialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {newStatus === "active" ? "Activate User" : newStatus === "inactive" ? "Deactivate User" : "Suspend User"}
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to set this user's status to {newStatus}?
              </DialogDescription>
            </DialogHeader>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button
                onClick={handleStatusChange}
                className={
                  newStatus === "active"
                    ? "bg-green-600 hover:bg-green-700"
                    : newStatus === "inactive"
                    ? "bg-gray-600 hover:bg-gray-700"
                    : "bg-red-600 hover:bg-red-700"
                }
              >
                <UserCheck className="mr-2 h-4 w-4" />
                Confirm {newStatus === "active" ? "Activation" : newStatus === "inactive" ? "Deactivation" : "Suspension"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Footer */}
      <footer className="border-t bg-background py-6 px-6">
        <div className="container mx-auto flex flex-col md:flex-row justify-between items-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Fisheries Lab Management System. All rights reserved.
          </p>
          <div className="flex items-center space-x-4 mt-2 md:mt-0">
            <span className="text-sm text-muted-foreground">Admin Dashboard v2.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
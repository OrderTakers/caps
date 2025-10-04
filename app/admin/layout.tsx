"use client";

import {
  LayoutDashboard,
  Users,
  FileText,
  Package,
  LogOut,
  ChevronDown,
  Menu,
  ClipboardList,
  ShoppingCart,
  Undo2,
  Calendar,
  Wrench,
  Clock,
  ChevronRight,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/stores";
import { useEffect, useState } from "react";
import { logout } from "@/action/logout";
import { useRouter, usePathname } from "next/navigation";
import { isValidElement } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import Image from "next/image";

interface RootLayoutProps {
  children: React.ReactNode;
  pageTitle?: string;
}

interface BreadcrumbItem {
  label: string;
  href: string;
  active?: boolean;
}

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  priority: string;
  actionUrl?: string;
  createdAt: string;
}

function generateBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const pathSegments = pathname.split('/').filter(segment => segment);
  const breadcrumbs: BreadcrumbItem[] = [];
  
  let currentPath = '';
  
  if (pathSegments[0] === 'admin') {
    breadcrumbs.push({ 
      label: 'Dashboard', 
      href: '/admin/dashboard',
      active: pathSegments.length === 1 && pathSegments[0] === 'admin'
    });
    currentPath = '/admin';
  }
  
  for (let i = 1; i < pathSegments.length; i++) {
    currentPath += `/${pathSegments[i]}`;
    const label = pathSegments[i]
      .replace(/-/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase())
      .replace('Schedule', 'Schedules');
    
    breadcrumbs.push({
      label,
      href: currentPath,
      active: i === pathSegments.length - 1
    });
  }
  
  return breadcrumbs;
}

export default function RootLayout({ children, pageTitle }: RootLayoutProps) {
  const { user, clearAuth, isLoading } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<string>("");
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(true);
  
  const breadcrumbs = generateBreadcrumbs(pathname);

  // Fetch notifications
  const fetchNotifications = async () => {
    // Use _id instead of id since that's what MongoDB uses
    if (!user?._id) return;
    
    try {
      const response = await fetch(`/api/notifications?userId=${user._id}&limit=5`);
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      } else {
        console.error("Failed to fetch notifications:", response.status);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setIsLoadingNotifications(false);
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      const response = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId })
      });

      if (!response.ok) {
        throw new Error('Failed to mark notification as read');
      }
      
      // Update local state
      setNotifications(prev => 
        prev.map(notif => 
          notif._id === notificationId ? { ...notif, isRead: true } : notif
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    if (!user?._id) return;
    
    try {
      const response = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllAsRead: true, userId: user._id })
      });

      if (!response.ok) {
        throw new Error('Failed to mark all notifications as read');
      }
      
      // Update local state
      setNotifications(prev => prev.map(notif => ({ ...notif, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
    }
  };

  // Real-time clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timeString = now.toLocaleTimeString("en-US", {
        hour12: true,
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
      });
      setCurrentTime(timeString);
    };

    updateTime();
    const intervalId = setInterval(updateTime, 1000);

    return () => clearInterval(intervalId);
  }, []);

  // Fetch notifications on component mount and set up polling
  useEffect(() => {
    if (user?._id) {
      fetchNotifications();
      
      // Set up polling for real-time updates (every 30 seconds)
      const intervalId = setInterval(fetchNotifications, 30000);
      
      return () => clearInterval(intervalId);
    }
  }, [user?._id]);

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

  const handleLogout = async () => {
    try {
      await logout();
      clearAuth();
      router.replace("/");
    } catch (error) {
      console.error("Logout failed:", error);
      setError("Failed to log out. Please try again.");
    }
  };

  const getPageTitle = () => {
    if (pageTitle) return pageTitle;
    if (isValidElement(children)) {
      const childProps = children.props as { pageTitle?: string };
      if (childProps?.pageTitle) return childProps.pageTitle;
    }
    return "Fisheries Lab";
  };

  const isActive = (path: string) => pathname === path;
  const isInventoryActive =
    pathname.startsWith("/admin/inventory") ||
    pathname.startsWith("/admin/borrowings") ||
    pathname.startsWith("/admin/returning");
  const isScheduleActive = pathname.startsWith("/admin/schedule");
  const isMaintenanceActive = pathname.startsWith("/admin/maintenance-calibration");

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hour ago`;
    return date.toLocaleDateString();
  };

  const handleNotificationClick = (notification: Notification) => {
    markAsRead(notification._id);
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    }
  };

  return (
    <div className="flex h-screen bg-background text-white">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-16"
        } bg-green-600 text-white shadow-lg transition-all duration-300 border-r border-border flex flex-col`}
      >
        <div className="p-4 flex justify-between items-center">
          {sidebarOpen && (
            <div className="flex items-center space-x-2">
              <Image
                src="/images/logo-white.png"
                alt="Department Logo"
                width={40}
                height={40}
                className="rounded-md"
              />
              <span className="text-xl font-semibold text-white">
                Fisheries Lab
              </span>
            </div>
          )}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-green-500 hover:text-white rounded-md"
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>{sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <Separator className="bg-green-500" />

        <nav className="flex-1 px-3 py-4 space-y-1">
          {/* Dashboard */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className={`w-full justify-start rounded-md transition-colors ${
                    sidebarOpen ? "px-3" : "px-2"
                  } text-white hover:bg-green-500 hover:text-white ${
                    isActive("/admin/dashboard") ? "bg-green-400" : "bg-transparent"
                  }`}
                  onClick={() => router.push("/admin/dashboard")}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {sidebarOpen && <span className="ml-2">Dashboard</span>}
                </Button>
              </TooltipTrigger>
              {!sidebarOpen && (
                <TooltipContent side="right">
                  <p>Dashboard</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>

          {/* Users */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className={`w-full justify-start rounded-md transition-colors ${
                    sidebarOpen ? "px-3" : "px-2"
                  } text-white hover:bg-green-500 hover:text-white ${
                    isActive("/admin/users") ? "bg-green-400" : "bg-transparent"
                  }`}
                  onClick={() => router.push("/admin/users")}
                >
                  <Users className="h-4 w-4" />
                  {sidebarOpen && <span className="ml-2">Users</span>}
                </Button>
              </TooltipTrigger>
              {!sidebarOpen && (
                <TooltipContent side="right">
                  <p>Users</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>

          {/* Reports */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className={`w-full justify-start rounded-md transition-colors ${
                    sidebarOpen ? "px-3" : "px-2"
                  } text-white hover:bg-green-500 hover:text-white ${
                    isActive("/admin/reports") ? "bg-green-400" : "bg-transparent"
                  }`}
                  onClick={() => router.push("/admin/reports")}
                >
                  <FileText className="h-4 w-4" />
                  {sidebarOpen && <span className="ml-2">Reports</span>}
                </Button>
              </TooltipTrigger>
              {!sidebarOpen && (
                <TooltipContent side="right">
                  <p>Reports</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>

          {/* Inventory Collapsible */}
          <Collapsible
            open={inventoryOpen}
            onOpenChange={setInventoryOpen}
            className="space-y-1"
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <CollapsibleTrigger asChild>
                    <Button
                      className={`w-full justify-between rounded-md transition-colors ${
                        sidebarOpen ? "px-3" : "px-2"
                      } text-white hover:bg-green-500 hover:text-white ${
                        isInventoryActive ? "bg-green-400" : "bg-transparent"
                      }`}
                    >
                      <div className="flex items-center">
                        <Package className="h-4 w-4" />
                        {sidebarOpen && <span className="ml-2">Inventory</span>}
                      </div>
                      {sidebarOpen && (
                        <ChevronDown
                          className={`h-4 w-4 transform transition-transform ${
                            inventoryOpen ? "rotate-180" : ""
                          }`}
                        />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                </TooltipTrigger>
                {!sidebarOpen && (
                  <TooltipContent side="right">
                    <p>Inventory</p>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>

            <CollapsibleContent className="overflow-hidden data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up">
              <div className="ml-6 mt-1 space-y-1 border-l border-green-600 pl-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        className={`w-full justify-start rounded-md text-sm transition-colors px-3 text-white hover:bg-green-500 hover:text-white ${
                          isActive("/admin/inventory") ? "bg-green-400" : "bg-transparent"
                        }`}
                        onClick={() => router.push("/admin/inventory")}
                      >
                        <ClipboardList className="h-3.5 w-3.5" />
                        {sidebarOpen && <span className="ml-2">Main Inventory</span>}
                      </Button>
                    </TooltipTrigger>
                    {!sidebarOpen && (
                      <TooltipContent side="right">
                        <p>Main Inventory</p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        className={`w-full justify-start rounded-md text-sm transition-colors px-3 text-white hover:bg-green-500 hover:text-white ${
                          isActive("/admin/borrowings") ? "bg-green-400" : "bg-transparent"
                        }`}
                        onClick={() => router.push("/admin/borrowings")}
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        {sidebarOpen && <span className="ml-2">Borrowing</span>}
                      </Button>
                    </TooltipTrigger>
                    {!sidebarOpen && (
                      <TooltipContent side="right">
                        <p>Borrowing</p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        className={`w-full justify-start rounded-md text-sm transition-colors px-3 text-white hover:bg-green-500 hover:text-white ${
                          isActive("/admin/returning") ? "bg-green-400" : "bg-transparent"
                        }`}
                        onClick={() => router.push("/admin/returning")}
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        {sidebarOpen && <span className="ml-2">Returning</span>}
                      </Button>
                    </TooltipTrigger>
                    {!sidebarOpen && (
                      <TooltipContent side="right">
                        <p>Returning</p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Maintenance & Calibration */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className={`w-full justify-start rounded-md transition-colors ${
                    sidebarOpen ? "px-3" : "px-2"
                  } text-white hover:bg-green-500 hover:text-white ${
                    isMaintenanceActive ? "bg-green-400" : "bg-transparent"
                  }`}
                  onClick={() => router.push("/admin/maintenance-calibration")}
                >
                  <Wrench className="h-4 w-4" />
                  {sidebarOpen && <span className="ml-2">Maintenance & Calibration</span>}
                </Button>
              </TooltipTrigger>
              {!sidebarOpen && (
                <TooltipContent side="right">
                  <p>Maintenance & Calibration</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>

          {/* Schedule Collapsible */}
          <Collapsible
            open={scheduleOpen}
            onOpenChange={setScheduleOpen}
            className="space-y-1"
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <CollapsibleTrigger asChild>
                    <Button
                      className={`w-full justify-between rounded-md transition-colors ${
                        sidebarOpen ? "px-3" : "px-2"
                      } text-white hover:bg-green-500 hover:text-white ${
                        isScheduleActive ? "bg-green-400" : "bg-transparent"
                      }`}
                    >
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4" />
                        {sidebarOpen && <span className="ml-2">Schedule</span>}
                      </div>
                      {sidebarOpen && (
                        <ChevronDown
                          className={`h-4 w-4 transform transition-transform ${
                            scheduleOpen ? "rotate-180" : ""
                          }`}
                        />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                </TooltipTrigger>
                {!sidebarOpen && (
                  <TooltipContent side="right">
                    <p>Schedule</p>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>

            <CollapsibleContent className="overflow-hidden data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up">
              <div className="ml-6 mt-1 space-y-1 border-l border-green-600 pl-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        className={`w-full justify-start rounded-md text-sm transition-colors px-3 text-white hover:bg-green-500 hover:text-white ${
                          isActive("/admin/schedule/create") ? "bg-green-400" : "bg-transparent"
                        }`}
                        onClick={() => router.push("/admin/create")}
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        {sidebarOpen && <span className="ml-2">Create Schedule</span>}
                      </Button>
                    </TooltipTrigger>
                    {!sidebarOpen && (
                      <TooltipContent side="right">
                        <p>Create Schedule</p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        className={`w-full justify-start rounded-md text-sm transition-colors px-3 text-white hover:bg-green-500 hover:text-white ${
                          isActive("/admin/schedule/view") ? "bg-green-400" : "bg-transparent"
                        }`}
                        onClick={() => router.push("/admin/view")}
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        {sidebarOpen && <span className="ml-2">View Schedule</span>}
                      </Button>
                    </TooltipTrigger>
                    {!sidebarOpen && (
                      <TooltipContent side="right">
                        <p>View Schedule</p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Disposal Tracking */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className={`w-full justify-start rounded-md transition-colors ${
                    sidebarOpen ? "px-3" : "px-2"
                  } text-white hover:bg-green-500 hover:text-white ${
                    isActive("/admin/disposal") ? "bg-green-400" : "bg-transparent"
                  }`}
                  onClick={() => router.push("/admin/disposal")}
                >
                  <Package className="h-4 w-4" />
                  {sidebarOpen && <span className="ml-2">Disposal Tracking</span>}
                </Button>
              </TooltipTrigger>
              {!sidebarOpen && (
                <TooltipContent side="right">
                  <p>Disposal Tracking</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        </nav>

        <div className="p-4 mt-auto">
          <Separator className="bg-green-500 mb-4" />
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-start rounded-md transition-colors text-white hover:bg-green-500 hover:text-white"
                  onClick={handleLogout}
                >
                  <LogOut className="h-4 w-4" />
                  {sidebarOpen && <span className="ml-2">Logout</span>}
                </Button>
              </TooltipTrigger>
              {!sidebarOpen && (
                <TooltipContent side="right">
                  <p>Logout</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-background text-foreground">
        {/* Header */}
        <header className="bg-card shadow-sm p-4 border-b border-border text-foreground">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center">
            <div className="flex items-center space-x-1 text-sm text-muted-foreground flex-1">
              {breadcrumbs.length > 0 ? (
                breadcrumbs.map((breadcrumb, index) => (
                  <div key={index} className="flex items-center">
                    {!breadcrumb.active ? (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-auto py-1 px-2 text-muted-foreground hover:text-foreground hover:bg-transparent -m-1"
                          onClick={() => router.push(breadcrumb.href)}
                        >
                          {breadcrumb.label}
                        </Button>
                        {index < breadcrumbs.length - 1 && (
                          <ChevronRight className="h-3 w-3 mx-1 text-muted-foreground" />
                        )}
                      </>
                    ) : (
                      <span className="text-foreground font-medium">
                        {breadcrumb.label}
                      </span>
                    )}
                  </div>
                ))
              ) : (
                <span className="text-foreground font-medium">
                  {getPageTitle()}
                </span>
              )}
            </div>
            
            <div className="flex items-center justify-center flex-1">
              <div className="flex items-center">
                <Clock className="h-4 w-4 mr-2" />
                <span className="text-sm font-medium">{currentTime}</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4 flex-1 justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative text-foreground hover:text-foreground">
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <div className="absolute -top-1 -right-1 h-2 w-2 bg-red-500 rounded-full"></div>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-80" align="end">
                  <div className="flex items-center justify-between p-2 border-b">
                    <h3 className="font-medium">Notifications</h3>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-muted-foreground">
                        {unreadCount} unread
                      </span>
                      {unreadCount > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={markAllAsRead}
                        >
                          Mark all read
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="py-2 max-h-64 overflow-y-auto">
                    {isLoadingNotifications ? (
                      <div className="p-4 text-center text-muted-foreground">
                        Loading notifications...
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="p-4 text-center text-muted-foreground">
                        No notifications
                      </div>
                    ) : (
                      notifications.map((notification) => (
                        <DropdownMenuItem 
                          key={notification._id} 
                          className={`flex flex-col items-start p-2 w-full cursor-pointer ${
                            !notification.isRead ? 'bg-blue-50 dark:bg-blue-950' : ''
                          }`}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="flex items-start justify-between w-full">
                            <div className="flex-1">
                              <p className="text-sm font-medium">{notification.title}</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {notification.message}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {formatTime(notification.createdAt)}
                              </p>
                            </div>
                            {!notification.isRead && (
                              <div className="h-2 w-2 bg-blue-500 rounded-full mt-1 ml-2 flex-shrink-0"></div>
                            )}
                          </div>
                        </DropdownMenuItem>
                      ))
                    )}
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    className="w-full text-center justify-center"
                    onClick={() => router.push('/admin/notifications')}
                  >
                    View all notifications
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              {error && <p className="text-destructive text-sm">{error}</p>}
            </div>
          </div>
        </header>

        <main className="p-6 overflow-auto bg-card">{children}</main>
      </div>
    </div>
  );
}
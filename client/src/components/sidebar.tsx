import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { 
  LayoutDashboard, 
  MessageCircle, 
  BookOpen, 
  History, 
  BarChart3, 
  CreditCard, 
  Settings, 
  LogOut,
  ChevronDown,
  Users,
  FileText,
  Crown,
  Bell,
  Activity,
  Shield,
  Building2,
  ClipboardList,
  Headphones,
  Menu,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";

const regularNavigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Chat Widget", href: "/chat-widget", icon: MessageCircle },
  { name: "Chat Support", href: "/chat-support", icon: Headphones },
  { name: "Knowledge Base", href: "/knowledge-base", icon: BookOpen },
  { name: "Chat History", href: "/chat-history", icon: History },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Business", href: "/businesses", icon: Building2 },
  { name: "Order Requests", href: "/order-requests", icon: ClipboardList },
  { name: "Billing", href: "/billing", icon: CreditCard },
  { name: "Settings", href: "/settings", icon: Settings },
];

const superAdminNavigation = [
  { name: "Dashboard", href: "/super-admin/dashboard", icon: LayoutDashboard },
  { name: "Users", href: "/admin/users", icon: Users },
  { name: "Plan Requests", href: "/admin/plan-requests", icon: FileText },
  { name: "Settings", href: "/super-admin/settings", icon: Settings },
  { name: "System Logs", href: "/super-admin/system-logs", icon: Activity },
  { name: "Notifications", href: "/super-admin/notifications", icon: Bell },
];

interface SidebarProps {
  isOpen?: boolean;
  onToggle?: () => void;
}

export default function Sidebar({ isOpen = true, onToggle }: SidebarProps = {}) {
  const [location] = useLocation();
  const { user } = useAuth();
  
  // Fetch user's businesses to check industries
  const { data: businesses = [] } = useQuery({
    queryKey: ["/api/businesses"],
    retry: false,
    enabled: !!user && user.role !== 'super_admin',
  });
  
  // Check if user has any SMM panel businesses
  const hasSmmBusiness = businesses.some((business: any) => business.industry === 'smm_panel');
  
  // Filter navigation based on business industry
  const filteredRegularNavigation = regularNavigation.filter(item => {
    if (item.name === 'Order Requests') {
      return hasSmmBusiness;
    }
    return true;
  });
  
  const navigation = user?.role === 'super_admin' ? superAdminNavigation : filteredRegularNavigation;
  const title = user?.role === 'super_admin' ? 'Super Admin' : 'ChatBot Pro';
  const IconComponent = user?.role === 'super_admin' ? Crown : MessageCircle;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onToggle}
        />
      )}
      
      <aside className={cn(
        "w-64 bg-card border-r border-border shadow-sm flex flex-col h-screen transition-transform duration-200 ease-in-out",
        "fixed lg:relative z-50 lg:z-auto",
        isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
      {/* Logo */}
      <div className="p-6">
        <div className="flex items-center space-x-3">
          <div className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center",
            user?.role === 'super_admin' ? "bg-yellow-500" : "bg-primary"
          )}>
            <IconComponent className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold text-foreground">{title}</h1>
        </div>
      </div>
      
      {/* Navigation */}
      <nav className="flex-1 px-6 pb-6 overflow-y-auto">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <li key={item.name}>
                <Link href={item.href} data-testid={`link-${item.name.toLowerCase().replace(" ", "-")}`}>
                  <div className={cn(
                    "flex items-center space-x-3 px-3 py-2 rounded-md transition-colors cursor-pointer",
                    isActive 
                      ? "bg-primary text-primary-foreground" 
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}>
                    <item.icon className="w-5 h-5" />
                    <span>{item.name}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User Profile */}
      <div className="px-6 py-4 border-t border-border">
        <div className="flex items-center space-x-3">
          <Avatar className="w-10 h-10">
            <AvatarImage src={user?.profileImageUrl} />
            <AvatarFallback className="bg-primary text-primary-foreground">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate" data-testid="text-user-name">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-muted-foreground truncate" data-testid="text-user-email">
              {user?.email}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.location.href = "/api/logout"}
            className="text-muted-foreground hover:text-foreground"
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
      </aside>
    </>
  );
}

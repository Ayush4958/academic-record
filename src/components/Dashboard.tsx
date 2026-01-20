import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { StudentDashboard } from "./StudentDashboard";
import { InstitutionDashboard } from "./InstitutionDashboard";
import { AdminDashboard } from "./AdminDashboard";
import { NotificationCenter } from "./NotificationCenter";

interface DashboardProps {
  user: any;
}

export function Dashboard({ user }: DashboardProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const notifications = useQuery(api.notifications.getUserNotifications, { unreadOnly: true });

  const renderDashboard = () => {
    switch (user.profile?.role) {
      case "student":
        return <StudentDashboard user={user} activeTab={activeTab} setActiveTab={setActiveTab} />;
      case "institution":
        return <InstitutionDashboard user={user} activeTab={activeTab} setActiveTab={setActiveTab} />;
      case "admin":
        return <AdminDashboard user={user} activeTab={activeTab} setActiveTab={setActiveTab} />;
      default:
        return <div>Unknown role</div>;
    }
  };

  return (
    <div className="flex gap-6">
      <div className="flex-1">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user.email}
          </h1>
          <p className="text-gray-600 mt-1">
            Role: {user.profile?.role} | Status: {user.profile?.verificationStatus}
          </p>
        </div>

        {user.profile?.verificationStatus === "pending" && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  Account Verification Pending
                </h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>Your account is pending verification. Some features may be limited until verification is complete.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {renderDashboard()}
      </div>

      <div className="w-80">
        <NotificationCenter notifications={notifications || []} />
      </div>
    </div>
  );
}

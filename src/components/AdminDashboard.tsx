import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface AdminDashboardProps {
  user: any;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function AdminDashboard({ user, activeTab, setActiveTab }: AdminDashboardProps) {
  const pendingUsers = useQuery(api.users.getUsersByRole, { role: "institution" });
  const auditLogs = useQuery(api.audit.getAuditLogs, { limit: 50 });
  const updateVerificationStatus = useMutation(api.users.updateVerificationStatus);

  const tabs = [
    { id: "overview", name: "Overview", icon: "📊" },
    { id: "users", name: "User Management", icon: "👥" },
    { id: "institutions", name: "Institutions", icon: "🏛️" },
    { id: "audit", name: "Audit Logs", icon: "📋" },
  ];

  const handleVerifyUser = async (userId: string, status: "verified" | "rejected") => {
    try {
      await updateVerificationStatus({ targetUserId: userId as any, status });
      toast.success(`User ${status} successfully`);
    } catch (error) {
      toast.error("Failed to update verification status");
    }
  };

  return (
    <div>
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <span className="text-blue-600 font-semibold">👥</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Verifications</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {pendingUsers?.filter(u => u.profile?.verificationStatus === "pending").length || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <span className="text-green-600 font-semibold">✅</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Verified Users</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {pendingUsers?.filter(u => u.profile?.verificationStatus === "verified").length || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  <span className="text-purple-600 font-semibold">📋</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Recent Activities</p>
                <p className="text-2xl font-semibold text-gray-900">{auditLogs?.length || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                  <span className="text-red-600 font-semibold">🚨</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">System Status</p>
                <p className="text-2xl font-semibold text-green-600">Healthy</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "users" && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-6">User Verification</h2>
          
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {pendingUsers?.map((user) => (
                <li key={user._id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-gray-700">
                            {user.email?.[0]?.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{user.email}</div>
                        <div className="text-sm text-gray-500">
                          {user.profile?.institutionName} • {user.profile?.role}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        user.profile?.verificationStatus === "verified"
                          ? "bg-green-100 text-green-800"
                          : user.profile?.verificationStatus === "rejected"
                          ? "bg-red-100 text-red-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}>
                        {user.profile?.verificationStatus}
                      </span>
                      {user.profile?.verificationStatus === "pending" && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleVerifyUser(user._id!, "verified")}
                            className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                          >
                            Verify
                          </button>
                          <button
                            onClick={() => handleVerifyUser(user._id!, "rejected")}
                            className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {activeTab === "audit" && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Audit Logs</h2>
          
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {auditLogs?.map((log) => (
                <li key={log._id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {log.action.replace(/_/g, " ").toUpperCase()}
                      </div>
                      <div className="text-sm text-gray-500">
                        {log.details.description}
                      </div>
                      <div className="text-xs text-gray-400">
                        {log.user?.email} • {new Date(log.timestamp).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500">
                      {log.resourceType}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

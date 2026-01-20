import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { CreateRecordModal } from "./CreateRecordModal";
import { RecordCard } from "./RecordCard";

interface InstitutionDashboardProps {
  user: any;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function InstitutionDashboard({ user, activeTab, setActiveTab }: InstitutionDashboardProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Get records from this institution
  const institutionRecords = useQuery(api.records.searchRecords, {
    searchTerm: searchTerm || "a", // Simple search to get all records
    institutionId: user.profile?.institutionId,
  });

  const tabs = [
    { id: "overview", name: "Overview", icon: "📊" },
    { id: "records", name: "Issued Records", icon: "📄" },
    { id: "students", name: "Students", icon: "👥" },
    { id: "verification", name: "Verification Requests", icon: "✅" },
  ];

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
        <div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-blue-600 font-semibold">📄</span>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Records Issued</p>
                  <p className="text-2xl font-semibold text-gray-900">{institutionRecords?.length || 0}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <span className="text-green-600 font-semibold">👥</span>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active Students</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {new Set(institutionRecords?.map(r => r.studentUserId)).size || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                    <span className="text-purple-600 font-semibold">✅</span>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Verification Status</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {user.profile?.verificationStatus === "verified" ? "Verified" : "Pending"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Quick Actions</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => setShowCreateModal(true)}
                className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
              >
                <div className="text-center">
                  <span className="text-2xl mb-2 block">➕</span>
                  <span className="text-sm font-medium text-gray-900">Issue New Record</span>
                  <p className="text-xs text-gray-500 mt-1">Create academic records for students</p>
                </div>
              </button>
              
              <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors">
                <div className="text-center">
                  <span className="text-2xl mb-2 block">🔍</span>
                  <span className="text-sm font-medium text-gray-900">Verify Records</span>
                  <p className="text-xs text-gray-500 mt-1">Verify authenticity of records</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "records" && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Issued Records</h2>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              Issue New Record
            </button>
          </div>

          <div className="mb-4">
            <input
              type="text"
              placeholder="Search records..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {institutionRecords && institutionRecords.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {institutionRecords.map((record) => (
                <RecordCard
                  key={record._id}
                  record={record}
                  showActions={false}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-4xl">📄</span>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Records Issued</h3>
              <p className="text-gray-600 mb-4">
                Start by issuing academic records for your students.
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
              >
                Issue First Record
              </button>
            </div>
          )}
        </div>
      )}

      {showCreateModal && (
        <CreateRecordModal
          institutionId={user.profile?.institutionId}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
}

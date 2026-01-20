import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { RecordCard } from "./RecordCard";
import { ShareRecordModal } from "./ShareRecordModal";

interface StudentDashboardProps {
  user: any;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function StudentDashboard({ user, activeTab, setActiveTab }: StudentDashboardProps) {
  const records = useQuery(api.records.getStudentRecords, {});
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [showShareModal, setShowShareModal] = useState(false);

  const tabs = [
    { id: "overview", name: "Overview", icon: "📊" },
    { id: "records", name: "My Records", icon: "📄" },
    { id: "shared", name: "Shared Records", icon: "🔗" },
    { id: "requests", name: "Verification Requests", icon: "✅" },
  ];

  const handleShareRecord = (record: any) => {
    setSelectedRecord(record);
    setShowShareModal(true);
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <span className="text-blue-600 font-semibold">📄</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Records</p>
                <p className="text-2xl font-semibold text-gray-900">{records?.length || 0}</p>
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
                <p className="text-sm font-medium text-gray-600">Verified Records</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {records?.filter(r => r.verificationStatus === "verified").length || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  <span className="text-purple-600 font-semibold">🔗</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Shared Records</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {records?.filter(r => r.isPublic).length || 0}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "records" && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">My Academic Records</h2>
          </div>

          {records && records.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {records.map((record) => (
                <RecordCard
                  key={record._id}
                  record={record}
                  onShare={() => handleShareRecord(record)}
                  showActions={true}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-4xl">📄</span>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Records Yet</h3>
              <p className="text-gray-600">
                Your academic records will appear here once institutions add them to your profile.
              </p>
            </div>
          )}
        </div>
      )}

      {showShareModal && selectedRecord && (
        <ShareRecordModal
          record={selectedRecord}
          onClose={() => {
            setShowShareModal(false);
            setSelectedRecord(null);
          }}
        />
      )}
    </div>
  );
}

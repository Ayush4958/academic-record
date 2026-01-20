interface RecordCardProps {
  record: any;
  onShare?: () => void;
  showActions?: boolean;
}

export function RecordCard({ record, onShare, showActions = false }: RecordCardProps) {
  const getRecordTypeIcon = (type: string) => {
    switch (type) {
      case "transcript": return "📜";
      case "diploma": return "🎓";
      case "certificate": return "🏆";
      case "grade_report": return "📊";
      case "course_completion": return "✅";
      default: return "📄";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "verified": return "bg-green-100 text-green-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      case "rejected": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center">
          <span className="text-2xl mr-3">{getRecordTypeIcon(record.recordType)}</span>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{record.title}</h3>
            <p className="text-sm text-gray-600">{record.institution?.name}</p>
          </div>
        </div>
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(record.verificationStatus)}`}>
          {record.verificationStatus}
        </span>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Program:</span>
          <span className="font-medium">{record.academicDetails.program}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Level:</span>
          <span className="font-medium">{record.academicDetails.level}</span>
        </div>
        {record.academicDetails.gpa && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">GPA:</span>
            <span className="font-medium">{record.academicDetails.gpa}</span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Issue Date:</span>
          <span className="font-medium">{new Date(record.issueDate).toLocaleDateString()}</span>
        </div>
      </div>

      <p className="text-sm text-gray-600 mb-4">{record.description}</p>

      {showActions && (
        <div className="flex space-x-2">
          <button
            onClick={onShare}
            className="flex-1 bg-blue-600 text-white py-2 px-3 rounded text-sm hover:bg-blue-700"
          >
            Share
          </button>
          <button className="flex-1 bg-gray-100 text-gray-700 py-2 px-3 rounded text-sm hover:bg-gray-200">
            Verify
          </button>
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Hash: {record.recordHash.substring(0, 16)}...</span>
          <span className="flex items-center">
            <span className="w-2 h-2 bg-green-400 rounded-full mr-1"></span>
            Verified
          </span>
        </div>
      </div>
    </div>
  );
}

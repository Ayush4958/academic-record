import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface ShareRecordModalProps {
  record: any;
  onClose: () => void;
}

export function ShareRecordModal({ record, onClose }: ShareRecordModalProps) {
  const [shareType, setShareType] = useState<"public_link" | "specific_user">("public_link");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [expirationDays, setExpirationDays] = useState("30");
  const [accessLevel, setAccessLevel] = useState<"view" | "verify">("view");
  const [isLoading, setIsLoading] = useState(false);

  const shareRecord = useMutation(api.records.shareRecord);

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const expiresAt = expirationDays 
        ? Date.now() + (parseInt(expirationDays) * 24 * 60 * 60 * 1000)
        : undefined;

      const result = await shareRecord({
        recordId: record._id,
        shareType,
        accessLevel,
        expiresAt,
      });

      if (shareType === "public_link" && result.accessCode) {
        const shareUrl = `${window.location.origin}/verify/${result.accessCode}`;
        navigator.clipboard.writeText(shareUrl);
        toast.success("Share link copied to clipboard!");
      } else {
        toast.success("Record shared successfully!");
      }

      onClose();
    } catch (error) {
      toast.error("Failed to share record: " + (error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-900">Share Record</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <span className="sr-only">Close</span>
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-medium text-gray-900">{record.title}</h3>
          <p className="text-sm text-gray-600">{record.institution?.name}</p>
        </div>

        <form onSubmit={handleShare} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Share Method
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="public_link"
                  checked={shareType === "public_link"}
                  onChange={(e) => setShareType(e.target.value as any)}
                  className="mr-2"
                />
                <span className="text-sm">Public Link</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="specific_user"
                  checked={shareType === "specific_user"}
                  onChange={(e) => setShareType(e.target.value as any)}
                  className="mr-2"
                />
                <span className="text-sm">Specific User</span>
              </label>
            </div>
          </div>

          {shareType === "specific_user" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Recipient Email
              </label>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Access Level
            </label>
            <select
              value={accessLevel}
              onChange={(e) => setAccessLevel(e.target.value as any)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="view">View Only</option>
              <option value="verify">View & Verify</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Expiration (Days)
            </label>
            <select
              value={expirationDays}
              onChange={(e) => setExpirationDays(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="7">7 Days</option>
              <option value="30">30 Days</option>
              <option value="90">90 Days</option>
              <option value="">Never</option>
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {isLoading ? "Sharing..." : "Share Record"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import React from "react";
import Modal from "../../../../components/common/Modal";
import DailyReportCard from "../../../../components/common/DailyReportCard";

export default function OrderDailyReportsModal({
  reportsModalOpen,
  setReportsModalOpen,
  dailyReports = [],
  setPreviewImage,
}) {
  if (!reportsModalOpen) return null;

  return (
    <Modal
      isOpen={reportsModalOpen}
      onClose={() => setReportsModalOpen(false)}
      title={`Nhật Ký & Báo Cáo Tiến Độ Thi Công (${dailyReports.length})`}
      size="lg"
    >
      <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
        {dailyReports.length === 0 ? (
          <p className="text-xs text-slate-400 py-10 text-center font-medium">
            Chưa có báo cáo nhật ký thi công nào.
          </p>
        ) : (
          dailyReports.map((report, index) => (
            <DailyReportCard
              key={report.id || index}
              report={report}
              index={index}
              totalReports={dailyReports.length}
              onPreviewImage={setPreviewImage}
            />
          ))
        )}

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={() => setReportsModalOpen(false)}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </Modal>
  );
}

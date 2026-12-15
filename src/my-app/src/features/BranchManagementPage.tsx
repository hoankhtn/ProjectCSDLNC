"use client";

import { useCallback, useMemo, useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import { BranchDrawer } from "../components/branch/BranchDrawer";
import { BranchFormModal } from "../components/branch/BranchFormModal";
import { BranchTable } from "../components/branch/BranchTable";
import { BranchToolbar } from "../components/branch/BranchToolbar";
import { ConfirmDeleteModal } from "../components/branch/ConfirmDeleteModal";
import { StatCards } from "../components/branch/StatCards";
import { Header } from "../components/layout/Header";
import { Sidebar } from "../components/layout/Sidebar";
import { Toast } from "../components/ui/Toast";
import { useBranches } from "../hooks/useBranches";
import { useDebounce } from "../hooks/useDebounce";
import type { Branch, BranchInput, BranchStatus, ServiceKey } from "../types/branch";
import { nextBranchCode } from "../utils/nextBranchCode";
import { removeDiacritics } from "../utils/removeDiacritics";

interface ToastMessage {
  text: string;
  type: "success" | "error";
}

export default function BranchManagementPage() {
  const { branches, loading, error, create, update, setStatus, remove } = useBranches();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<BranchStatus | "all">("all");
  const [serviceFilter, setServiceFilter] = useState<ServiceKey | "all">("all");
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Branch | null>(null);
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);
  const debouncedQuery = useDebounce(query, 250);
  const selectedBranch = branches.find((branch) => branch.code === selectedCode) ?? null;

  const filteredBranches = useMemo(() => {
    const needle = removeDiacritics(debouncedQuery.trim());
    return branches.filter((branch) => {
      const matchesSearch = !needle || [branch.code, branch.name, branch.address]
        .some((value) => removeDiacritics(value).includes(needle));
      const matchesStatus = statusFilter === "all" || branch.status === statusFilter;
      const matchesService = serviceFilter === "all" || branch.services.includes(serviceFilter);
      return matchesSearch && matchesStatus && matchesService;
    });
  }, [branches, debouncedQuery, statusFilter, serviceFilter]);

  const showToast = (text: string, type: ToastMessage["type"] = "success") => setToastMessage({ text, type });
  const dismissToast = useCallback(() => setToastMessage(null), []);

  const openCreate = () => setFormMode("create");

  const saveBranch = async (input: BranchInput) => {
    if (formMode === "edit" && selectedBranch) {
      await update(selectedBranch.code, input);
      showToast(`Đã cập nhật chi nhánh ${selectedBranch.code}`);
    } else {
      const created = await create(input);
      showToast(`Đã thêm chi nhánh ${created.code}`);
    }
    setFormMode(null);
  };

  const saveStatus = async (status: BranchStatus) => {
    if (!selectedBranch) return;
    try {
      await setStatus(selectedBranch.code, status);
      showToast(status === "active" ? `${selectedBranch.code} đã được kích hoạt` : `${selectedBranch.code} đã tạm ngừng`);
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : "Không thể cập nhật trạng thái.", "error");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const removedCode = deleteTarget.code;
    try {
      await remove(removedCode);
      if (selectedCode === removedCode) setSelectedCode(null);
      setDeleteTarget(null);
      showToast(`Đã xóa chi nhánh ${removedCode}`);
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : "Không thể xóa chi nhánh.", "error");
    }
  };

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setServiceFilter("all");
  };

  return (
    <div className="app-shell">
      <Header />
      <div className="workspace">
        <Sidebar onAdd={openCreate} />
        <main className="main-content" id="branches">
          <div className="page-content">
            <section className="hero-banner">
              <div className="hero-text">
                <span className="eyebrow"><Sparkles size={14} />FITLIFE HUB · QUẢN TRỊ</span>
                <h1>Quản lý chi nhánh</h1>
                <p>Quản lý địa điểm, giờ hoạt động và dịch vụ của các cơ sở FitLife Hub.</p>
              </div>
              <button type="button" className="button button-primary hero-add" onClick={openCreate}><Plus size={18} />Thêm chi nhánh</button>
              <span className="hero-accent" aria-hidden="true" />
            </section>

            <StatCards branches={branches} />

            <section className="list-panel" aria-label="Danh sách chi nhánh">
              <div className="list-heading">
                <div><h2>Danh sách chi nhánh</h2><p>Theo dõi và quản lý các cơ sở FitLife Hub</p></div>
                <span className="branch-total">{branches.length} cơ sở</span>
              </div>
              <BranchToolbar search={query} onSearch={setQuery} status={statusFilter} onStatus={setStatusFilter}
                service={serviceFilter} onService={setServiceFilter} />
              {error ? <div className="load-error" role="alert"><strong>Không tải được dữ liệu</strong><span>{error}</span><button className="text-button" type="button" onClick={() => window.location.reload()}>Tải lại trang</button></div> : (
                <BranchTable branches={filteredBranches} loading={loading} selectedCode={selectedCode}
                  onSelect={(branch) => setSelectedCode(branch.code)} onDelete={setDeleteTarget} onReset={resetFilters} />
              )}
              {!loading && !error && filteredBranches.length > 0 && (
                <div className="table-summary">Đang hiển thị <strong>{filteredBranches.length}</strong> trên <strong>{branches.length}</strong> chi nhánh</div>
              )}
            </section>
          </div>
        </main>
      </div>

      {selectedBranch && !deleteTarget && (
        <BranchDrawer branch={selectedBranch} onClose={() => setSelectedCode(null)} onEdit={() => setFormMode("edit")} onStatusChange={saveStatus} />
      )}
      {formMode && (
        <BranchFormModal key={`${formMode}-${selectedBranch?.code ?? "new"}`} branches={branches}
          initial={formMode === "edit" && selectedBranch ? {
            code: selectedBranch.code, name: selectedBranch.name, address: selectedBranch.address, phone: selectedBranch.phone,
            openTime: selectedBranch.openTime, closeTime: selectedBranch.closeTime, services: selectedBranch.services,
          } : {
            code: nextBranchCode(branches), name: "", address: "", phone: "", openTime: "06:00", closeTime: "22:00", services: ["Gym"],
          }}
          editingCode={formMode === "edit" ? selectedBranch?.code : undefined}
          onClose={() => setFormMode(null)} onSubmit={saveBranch} />
      )}
      {deleteTarget && <ConfirmDeleteModal branch={deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => void confirmDelete()} />}
      {toastMessage && <Toast message={toastMessage.text} type={toastMessage.type} onClose={dismissToast} />}
    </div>
  );
}

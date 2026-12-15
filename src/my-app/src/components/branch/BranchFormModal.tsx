"use client";

import { useRef, useState } from "react";
import { Check, Circle, Clock3 } from "lucide-react";
import type { FormEvent } from "react";
import type { Branch, BranchInput, ServiceKey } from "../../types/branch";
import { SERVICE_KEYS } from "../../types/branch";
import { validateBranch, type BranchErrors, type BranchField } from "../../utils/validateBranch";
import { BranchApiError } from "../../services/branchService";
import { Modal } from "../ui/Modal";

interface BranchFormModalProps {
  branches: Branch[];
  initial?: BranchInput;
  editingCode?: string;
  onClose: () => void;
  onSubmit: (input: BranchInput) => Promise<void>;
}

const emptyInput = (code: string): BranchInput => ({
  code,
  name: "",
  address: "",
  phone: "",
  openTime: "06:00",
  closeTime: "22:00",
  services: ["Gym"],
});

export function BranchFormModal({ branches, initial, editingCode, onClose, onSubmit }: BranchFormModalProps) {
  const [values, setValues] = useState<BranchInput>(() => initial ?? emptyInput("CN08"));
  const [errors, setErrors] = useState<BranchErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const inputRefs = useRef<Partial<Record<BranchField, HTMLElement | null>>>({});
  const isEditing = Boolean(editingCode);
  const title = isEditing ? "Sửa thông tin chi nhánh" : "Thêm chi nhánh mới";

  const setField = <K extends BranchField>(field: K, value: BranchInput[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const toggleService = (service: ServiceKey) => {
    const services = values.services.includes(service)
      ? values.services.filter((item) => item !== service)
      : [...values.services, service];
    setField("services", services);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateBranch(values, branches, editingCode);
    setErrors(nextErrors);
    setFormError("");
    const firstError = Object.keys(nextErrors)[0] as BranchField | undefined;
    if (firstError) {
      inputRefs.current[firstError]?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (reason) {
      if (reason instanceof BranchApiError && reason.fieldErrors) {
        setErrors(reason.fieldErrors);
        const firstField = Object.keys(reason.fieldErrors)[0] as BranchField | undefined;
        if (firstField) inputRefs.current[firstField]?.focus();
      } else {
        setFormError(reason instanceof Error ? reason.message : "Không thể lưu thông tin chi nhánh.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const error = (field: BranchField) => errors[field] && <span className="field-error" id={`${field}-error`}>{errors[field]}</span>;
  const describedBy = (field: BranchField) => errors[field] ? `${field}-error` : undefined;

  return (
    <Modal title={title} subtitle="Các trường có dấu * là bắt buộc." onClose={onClose}>
      <form className="branch-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <label className="form-field">
            <span>Mã chi nhánh <b>*</b></span>
            <input ref={(element) => { inputRefs.current.code = element; }} className="mono-input" value={values.code}
              onChange={(event) => setField("code", event.target.value.toUpperCase())} placeholder="CN08" disabled={isEditing}
              aria-invalid={Boolean(errors.code)} aria-describedby={describedBy("code")} />
            {error("code")}
          </label>
          <label className="form-field">
            <span>Số điện thoại</span>
            <input ref={(element) => { inputRefs.current.phone = element; }} value={values.phone}
              onChange={(event) => setField("phone", event.target.value)} placeholder="02838221000" inputMode="numeric"
              aria-invalid={Boolean(errors.phone)} aria-describedby={describedBy("phone")} />
            {error("phone")}
          </label>
          <label className="form-field form-full">
            <span>Tên chi nhánh <b>*</b></span>
            <input ref={(element) => { inputRefs.current.name = element; }} value={values.name}
              onChange={(event) => setField("name", event.target.value)} placeholder="FitLife Quận 10"
              aria-invalid={Boolean(errors.name)} aria-describedby={describedBy("name")} />
            {error("name")}
          </label>
          <label className="form-field form-full">
            <span>Địa chỉ <b>*</b></span>
            <input ref={(element) => { inputRefs.current.address = element; }} value={values.address}
              onChange={(event) => setField("address", event.target.value)} placeholder="Số nhà, đường, phường, quận..."
              aria-invalid={Boolean(errors.address)} aria-describedby={describedBy("address")} />
            {error("address")}
          </label>
          <label className="form-field">
            <span>Giờ mở cửa</span>
            <span className="time-input"><Clock3 size={16} /><input type="time" value={values.openTime} onChange={(event) => setField("openTime", event.target.value)} /></span>
          </label>
          <label className="form-field">
            <span>Giờ đóng cửa</span>
            <span className="time-input"><Clock3 size={16} /><input ref={(element) => { inputRefs.current.closeTime = element; }} type="time" value={values.closeTime}
              onChange={(event) => setField("closeTime", event.target.value)} aria-invalid={Boolean(errors.closeTime)} aria-describedby={describedBy("closeTime")} /></span>
            {error("closeTime")}
          </label>
          <fieldset className="form-field form-full service-fieldset">
            <legend>Dịch vụ và tiện ích <b>*</b></legend>
            <div className="service-options">
              {SERVICE_KEYS.map((service, index) => {
                const checked = values.services.includes(service);
                return (
                  <button key={service} ref={index === 0 ? (element) => { inputRefs.current.services = element; } : undefined}
                    className={`service-option ${checked ? "service-option-selected" : ""}`} type="button" aria-pressed={checked}
                    onClick={() => toggleService(service)}>
                    <span className="service-check">{checked ? <Check size={12} /> : <Circle size={12} />}</span>{service}
                  </button>
                );
              })}
            </div>
            {error("services")}
          </fieldset>
        </div>
        {formError && <p className="form-submit-error" role="alert">{formError}</p>}
        <footer className="modal-footer">
          <button type="button" className="button button-outline" onClick={onClose}>Hủy</button>
          <button type="submit" className="button button-primary" disabled={submitting}>
            {submitting ? "Đang lưu..." : isEditing ? "Lưu thay đổi" : "Thêm chi nhánh"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}

"use client";

import { useUI } from "@/context/UIContext";

export default function AppModal() {
  const { modal, closeModal } = useUI();

  if (!modal.isOpen) return null;

  return (
    <>
      <div className="backdrop open" onClick={closeModal} />
      <div className="modal open" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div className="modal-header">
          <h3 id="modalTitle" style={{ fontWeight: 800, fontSize: "1.05rem" }}>{modal.title}</h3>
          <button type="button" onClick={closeModal} style={{ color: "#f4d3b8", fontSize: "1.3rem" }} aria-label="إغلاق">✕</button>
        </div>
        <div className="modal-body">{modal.content}</div>
      </div>
    </>
  );
}

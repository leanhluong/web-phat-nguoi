"use client";

import React, { useState } from "react";
import { savedPlates } from "@/lib/mock-data";

export function PlateManager() {
  const [items, setItems] = useState(savedPlates);

  return (
    <div className="grid two">
      <form
        className="form-panel form-grid"
        onSubmit={(event) => {
          event.preventDefault();
          setItems((current) => [
            ...current,
            {
              id: `plate_${current.length + 1}`,
              plateNumber: "61C-97531",
              nickname: "Xe mới mock",
              status: "Đang theo dõi"
            }
          ]);
        }}
      >
        <h2>Thêm biển số theo dõi</h2>
        <div className="field">
          <label htmlFor="plateNumber">Biển số</label>
          <input id="plateNumber" placeholder="61C-97531" />
        </div>
        <div className="field">
          <label htmlFor="nickname">Tên gợi nhớ</label>
          <input id="nickname" placeholder="Xe gia đình" />
        </div>
        <button className="button" type="submit">
          Thêm mock
        </button>
      </form>
      <div className="table-shell">
        <table className="table">
          <thead>
            <tr>
              <th>Biển số</th>
              <th>Tên</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.plateNumber}</td>
                <td>{item.nickname}</td>
                <td>{item.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

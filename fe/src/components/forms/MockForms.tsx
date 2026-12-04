"use client";

import React, { useState } from "react";

type FormKind = "notification" | "contact" | "insurance" | "maintenance";

const successText: Record<FormKind, string> = {
  notification: "Đã tạo đăng ký mock. Email xác nhận mẫu đã sẵn sàng hiển thị.",
  contact: "Đã ghi nhận liên hệ mock. Team sẽ phản hồi trong bản backend thật.",
  insurance: "Đã gửi lead bảo hiểm mock. Tracking affiliate được mô phỏng thành công.",
  maintenance: "Đã giữ lịch mock. Đối tác garage sẽ nhận lead trong bản tích hợp thật."
};

type MockFormProps = {
  kind: FormKind;
  defaultPlate?: string;
};

export function MockForm({ kind, defaultPlate = "" }: MockFormProps) {
  const [submitted, setSubmitted] = useState(false);

  return (
    <form
      className="form-panel form-grid"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      {submitted ? <div className="success-note">{successText[kind]}</div> : null}
      <div className="field">
        <label htmlFor={`${kind}-plate`}>Biển số xe</label>
        <input id={`${kind}-plate`} name="plate" defaultValue={defaultPlate} placeholder="51A-12345" />
      </div>
      <div className="field">
        <label htmlFor={`${kind}-name`}>Họ và tên</label>
        <input id={`${kind}-name`} name="name" placeholder="Nguyễn Văn A" />
      </div>
      <div className="field">
        <label htmlFor={`${kind}-email`}>Email</label>
        <input id={`${kind}-email`} name="email" type="email" placeholder="ban@example.com" />
      </div>
      <div className="field">
        <label htmlFor={`${kind}-phone`}>Số điện thoại</label>
        <input id={`${kind}-phone`} name="phone" placeholder="0901234567" />
      </div>
      {kind === "notification" ? (
        <div className="field">
          <label htmlFor="frequency">Tần suất</label>
          <select id="frequency" name="frequency" defaultValue="instant">
            <option value="instant">Ngay khi có vi phạm mới</option>
            <option value="daily">Hàng ngày</option>
            <option value="weekly">Hàng tuần</option>
          </select>
        </div>
      ) : null}
      {kind === "maintenance" ? (
        <div className="field">
          <label htmlFor="service">Dịch vụ</label>
          <select id="service" name="service" defaultValue="dang-kiem">
            <option value="dang-kiem">Đăng kiểm</option>
            <option value="bao-duong">Bảo dưỡng định kỳ</option>
            <option value="kiem-tra-phat">Kiểm tra trước khi mua xe cũ</option>
          </select>
        </div>
      ) : null}
      <button className="button" type="submit">
        Gửi thông tin mock
      </button>
    </form>
  );
}
